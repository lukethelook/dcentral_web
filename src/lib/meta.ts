/** Document title: keyword first, brand last, at or under 60 characters. */
export function withBrand(specific: string, brand = 'dcentral'): string {
  const clean = specific.replace(/\s+/g, ' ').trim();
  const suffix = ` · ${brand}`;
  if (!clean) return brand;
  if (`${clean}${suffix}`.length <= 60) return `${clean}${suffix}`;
  const room = Math.max(1, 60 - suffix.length);
  const cut = clean.slice(0, room).replace(/\s+\S*$/, '').trim();
  const head = cut.length >= 12 ? cut : clean.slice(0, room).trim();
  return `${head}${suffix}`;
}

/** Meta description. Longer copy is cut on a word boundary, shorter copy stays. */
export function metaDescription(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= 160) return clean;
  const cut = clean.slice(0, 157).replace(/\s+\S*$/, '').trim();
  return cut.length >= 120 ? cut : clean.slice(0, 157).trim();
}
