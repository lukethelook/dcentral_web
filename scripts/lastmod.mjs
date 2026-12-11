/**
 * Write src/data/lastmod.json from a full git history.
 *
 *   npm run lastmod
 *
 * Run this after content changes, in a clone that is not shallow, and commit the
 * JSON. The site build only reads that file. Hostinger and Vercel clone with
 * --depth 1, where `git log` dates every file with the deploy commit — so this
 * script refuses to run there and does not touch the checked-in dates.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pageSourceFiles } from '../src/lib/lastmod.mjs';

const root = process.cwd();

function git(args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

const shallow = git(['rev-parse', '--is-shallow-repository']);
if (shallow === 'true') {
  console.error('lastmod: repository is shallow (git rev-parse --is-shallow-repository).');
  console.error('lastmod: refusing to rewrite src/data/lastmod.json. Clone the full history, then run npm run lastmod.');
  process.exit(1);
}

function gitDay(file) {
  try {
    const out = git(['log', '-1', '--format=%cI', '--', file]);
    return /^\d{4}-\d{2}-\d{2}/.test(out) ? out.slice(0, 10) : '';
  } catch {
    return '';
  }
}

const table = {};
for (const [pathname, files] of pageSourceFiles(root)) {
  const days = files.map(gitDay).filter(Boolean).sort();
  const day = days.at(-1);
  if (day) table[pathname] = day;
}

const ordered = Object.fromEntries(Object.entries(table).sort(([a], [b]) => a.localeCompare(b, 'en')));
const dest = join(root, 'src/data/lastmod.json');
mkdirSync(join(root, 'src/data'), { recursive: true });
writeFileSync(dest, `${JSON.stringify(ordered, null, 2)}\n`);
const days = new Set(Object.values(ordered));
console.log(`lastmod: ${Object.keys(ordered).length} pages, ${days.size} distinct dates → src/data/lastmod.json`);
