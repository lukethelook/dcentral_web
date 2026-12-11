import { execFileSync } from 'node:child_process';
import { statSync } from 'node:fs';
import { join } from 'node:path';

function gitDay(root, file) {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cI', '--', file], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return /^\d{4}-\d{2}-\d{2}/.test(out) ? out.slice(0, 10) : '';
  } catch {
    return '';
  }
}

function mtimeDay(path) {
  try {
    return new Date(statSync(path).mtimeMs).toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

function newest(root, paths) {
  const days = paths.map((file) => gitDay(root, file) || mtimeDay(join(root, file))).filter(Boolean).sort();
  return days.at(-1) || new Date().toISOString().slice(0, 10);
}

/** Sitemap lastmod from the content file that owns the URL, as YYYY-MM-DD. */
export function lastmodFor(pageUrl, root = process.cwd()) {
  const path = new URL(pageUrl, 'https://www.dcentral.at').pathname;
  if (path === '/') {
    return newest(root, ['src/pages/index.astro', 'src/content/site/hero.json', 'src/content/site/seo.json']);
  }
  const caseId = /^\/arbeiten\/([^/]+)\/$/.exec(path);
  if (caseId) return newest(root, [`src/content/cases/${caseId[1]}.json`]);
  if (path === '/arbeiten/') return newest(root, ['src/pages/arbeiten/index.astro', 'src/content/site/work.json']);
  if (path === '/kontakt/') return newest(root, ['src/pages/kontakt.astro', 'src/content/site/contact.json']);
  if (/^\/(fotografie|film-aerial|web|ki)\/$/.test(path)) {
    return newest(root, ['src/content/site/leistungen.json']);
  }
  if (path === '/impressum/') return newest(root, ['src/content/site/impressum.json']);
  if (path === '/datenschutz/') return newest(root, ['src/content/site/datenschutz.json']);
  if (path === '/bildnachweis/') return newest(root, ['src/pages/bildnachweis.astro']);
  return newest(root, ['src/content/site/seo.json']);
}
