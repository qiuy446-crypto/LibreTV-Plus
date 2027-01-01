export type Film = {
  id: string;
  title: string;
  cover: string;
  area: string;
  year: string;
  lang: string;
  kind: string;
  genre: string;
  time: string;
  score: number;
};
export const aliases: Record<string, string> = {
  大陆: '中国大陆',
  中国: '中国大陆',
  内地: '中国大陆',
  中国内地: '中国大陆',
  国产: '中国大陆',
  香港: '中国香港',
  台湾: '中国台湾',
  澳门: '中国澳门',
  南韩: '韩国',
  USA: '美国',
  UK: '英国',
};
export function regions(area = '') {
  const parts = area
    .replace(/中国\s+(大陆|香港|台湾|澳门)/g, '中国$1')
    .split(/[\\=＝\s,，、/|;；&+·]+/)
    .filter((v) => /\p{L}/u.test(v) && !/(语|普通话|未知|暂无|null)$/.test(v))
    .map((v) => (Object.hasOwn(aliases, v) ? aliases[v] : v));
  return parts.length ? [...new Set(parts)] : ['未标注'];
}
export function normalize(row: Record<string, unknown>): Film | null {
  const read = (k: string) =>
    String(row['vod_' + k] ?? '')
      .trim()
      .slice(0, 512);
  const title = read('name'),
    kind = String(row.type_name ?? '').slice(0, 64);
  if (!title || /伦理|成人|情色|写真|福利|三级|色情|解说|预告|资讯|体育/.test(kind)) return null;
  const year = read('year').match(/^(?:18|19|20)\d{2}(?!\d)/)?.[0] || '';
  const score = Number(read('douban_score'));
  return {
    id: JSON.stringify([title, year]),
    title,
    kind,
    year,
    cover: /^https?:\/\//.test(read('pic')) ? read('pic') : '',
    area: read('area'),
    lang: read('lang'),
    genre: read('class'),
    time: read('time'),
    score: score > 0 && score <= 10 ? score : 0,
  };
}
export function mergeFilm(map: Map<string, Film>, film: Film) {
  const old = map.get(film.id);
  if (!old) {
    map.set(film.id, film);
    return;
  }
  for (const key of ['area', 'lang', 'genre'] as const)
    old[key] = Array.from(new Set([old[key], film[key]].flatMap((x) => x.split(' / ')).filter(Boolean))).join(
      ' / ',
    );
  if (film.time > old.time) old.time = film.time;
  old.score ||= film.score;
  old.cover ||= film.cover;
}
