import { guardRequest } from '@/lib/api-guard';
import { getEnvSources } from '@/lib/env-sources';
import { fetchUpstreamJson } from '@/lib/fetch-utils';
import { normalize, mergeFilm, type Film } from '@/lib/catalog';

export const runtime = 'nodejs';
type Cache = { items: Map<string, Film>; expires: number; loading: boolean };
let cache: Cache | undefined;
async function collect(url: string, state: Cache) {
  let failures = 0;
  for (let page = 1; page <= 12 && failures < 2; page++) {
    try {
      const endpoint = new URL(url);
      endpoint.searchParams.set('ac', 'detail');
      endpoint.searchParams.set('pg', String(page));
      const data = await fetchUpstreamJson<{ list?: Record<string, unknown>[]; pagecount?: number }>(
        endpoint.href,
        { timeoutMs: 6500, retries: 0, cache: 'no-store' },
      );
      if (!Array.isArray(data.list) || !data.list.length) break;
      for (const row of data.list.slice(0, 50)) {
        const film = normalize(row);
        if (film) mergeFilm(state.items, film);
      }
      failures = 0;
      if (data.pagecount && page >= data.pagecount) break;
    } catch {
      failures++;
    }
    await new Promise((resolve) => setTimeout(resolve, 450));
  }
}
export async function GET(req: Request) {
  const denied = guardRequest(req);
  if (denied) return denied;
  if (!cache || cache.expires < Date.now()) {
    const sources = getEnvSources()
      .filter((x) => !x.isAdult)
      .slice(0, 6);
    const next: Cache = { items: new Map(), expires: Date.now() + 1800000, loading: true };
    cache = next;
    void Promise.allSettled(sources.map((s) => collect(s.url, next))).then(() => {
      next.loading = false;
      if (!next.items.size) next.expires = Date.now() + 60000;
    });
  }
  return Response.json(
    { items: Array.from(cache.items.values()), loading: cache.loading },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
