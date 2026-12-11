export type Profile = { label?: string | null; href?: string | null };

/** Footer links and schema.org sameAs. Only labelled https URLs are public. */
export function publicProfiles(list: readonly Profile[] | null | undefined) {
  const seen = new Set<string>();
  const out: { label: string; href: string }[] = [];
  for (const item of list ?? []) {
    const label = (item?.label ?? '').trim();
    const href = (item?.href ?? '').trim();
    if (!label || !href) continue;
    let url: URL;
    try {
      url = new URL(href);
    } catch {
      continue;
    }
    if (url.protocol !== 'https:') continue;
    if (seen.has(url.href)) continue;
    seen.add(url.href);
    out.push({ label, href: url.href });
  }
  return out;
}
