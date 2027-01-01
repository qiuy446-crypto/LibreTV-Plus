import { readFile } from 'node:fs/promises';
import { guardRequest } from '@/lib/api-guard';
export async function GET(req: Request) {
  const denied = guardRequest(req);
  if (denied) return denied;
  const file = process.env.LIBRETV_ALBUMS_FILE;
  if (!file) return Response.json({});
  try {
    const data = JSON.parse(await readFile(file, 'utf8'));
    return Response.json(data);
  } catch {
    return Response.json({}, { status: 503 });
  }
}
