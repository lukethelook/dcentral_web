/** Document title with the brand, kept at or under 60 characters. */
export function withBrand(specific: string, brand = 'dcentral'): string {
  const clean = specific.replace(/\s+/g, ' ').trim();
  const full = `${clean} · ${brand}`;
  if (full.length <= 60) return full;
  if (clean.length <= 60) return clean;
  const cut = clean.slice(0, 60).replace(/\s+\S*$/, '').trim();
  return cut.length >= 24 ? cut : clean.slice(0, 60).trim();
}

/** Meta description. Longer copy is cut on a word boundary, shorter copy stays. */
export function metaDescription(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= 160) return clean;
  const cut = clean.slice(0, 157).replace(/\s+\S*$/, '').trim();
  return cut.length >= 120 ? cut : clean.slice(0, 157).trim();
}
