import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Sitemap lastmod comes only from src/data/lastmod.json.
 * That file is written by `npm run lastmod` from a full git history.
 * Shallow clones (Hostinger, Vercel, `git clone --depth 1`) must not ask git:
 * `git log` there reports the deploy commit for every file.
 * A page without an entry gets no lastmod. Never fall back to mtime or the build date.
 */

/** Page path → source files whose newest commit is that page's lastmod. */
export function pageSourceFiles(root = process.cwd()) {
  const pages = new Map();
  const add = (pathname, files) => pages.set(pathname, files);
  add('/', ['src/pages/index.astro', 'src/content/site/hero.json', 'src/content/site/seo.json']);
  add('/arbeiten/', ['src/pages/arbeiten/index.astro', 'src/content/site/work.json']);
  add('/kontakt/', ['src/pages/kontakt.astro', 'src/content/site/contact.json']);
  add('/fotografie/', ['src/content/site/leistungen.json', 'src/pages/[disziplin].astro']);
  add('/film-aerial/', ['src/content/site/leistungen.json', 'src/pages/[disziplin].astro']);
  add('/web/', ['src/content/site/leistungen.json', 'src/pages/[disziplin].astro']);
  add('/ki/', ['src/content/site/leistungen.json', 'src/pages/[disziplin].astro']);
  add('/impressum/', ['src/content/site/impressum.json']);
  add('/datenschutz/', ['src/content/site/datenschutz.json']);
  add('/bildnachweis/', ['src/pages/bildnachweis.astro']);
  const casesDir = join(root, 'src/content/cases');
  for (const file of readdirSync(casesDir)) {
    if (!file.endsWith('.json')) continue;
    const id = file.slice(0, -'.json'.length);
    add(`/arbeiten/${id}/`, [`src/content/cases/${file}`]);
  }
  return pages;
}

function readTable(root) {
  try {
    const raw = JSON.parse(readFileSync(join(root, 'src/data/lastmod.json'), 'utf8'));
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

/** YYYY-MM-DD from the checked-in table, or undefined when the page has no entry. */
export function lastmodFor(pageUrl, root = process.cwd()) {
  const pathname = new URL(pageUrl, 'https://www.dcentral.at').pathname;
  const day = readTable(root)[pathname];
  return typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : undefined;
}
