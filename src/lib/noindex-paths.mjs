import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Case studies marked as demos stay reachable, but out of the sitemap. */
export function noindexPathnames(root = process.cwd()) {
  const dir = join(root, 'src/content/cases');
  const paths = [];
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.json')) continue;
    const id = file.slice(0, -'.json'.length);
    const data = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    if (data.status === 'study' || id === 'quantiflux') paths.push(`/arbeiten/${id}/`);
  }
  return paths;
}
