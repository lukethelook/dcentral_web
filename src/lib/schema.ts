/** JSON-LD builders. Only fields that exist in the content are emitted. */

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbLd(origin: string, items: Crumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: new URL(item.path, origin).href,
    })),
  };
}

export interface CreativeWorkInput {
  origin: string;
  path: string;
  title: string;
  description: string;
  client?: string;
  year?: number;
  disciplines?: string[];
  image?: string | null;
}

/** A case study. CreativeWork is not a Google rich-result type, so extra fields stay factual. */
export function creativeWorkLd(input: CreativeWorkInput) {
  const url = new URL(input.path, input.origin).href;
  const keywords = (input.disciplines ?? []).filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: input.title,
    description: input.description,
    url,
    creator: { '@id': `${input.origin}/#business` },
    ...(input.image ? { image: new URL(input.image, input.origin).href } : {}),
    ...(typeof input.year === 'number' ? { copyrightYear: input.year } : {}),
    ...(keywords.length ? { keywords: keywords.join(', ') } : {}),
    ...(input.client ? { about: { '@type': 'Thing', name: input.client } } : {}),
  };
}

export interface VideoInput {
  name: string;
  description: string;
  thumbnailUrl: string;
  /** ISO 8601 date (YYYY-MM-DD or fuller). A year alone is not a publication date. */
  uploadDate?: string | null;
  contentUrl?: string | null;
  embedUrl?: string | null;
  duration?: string | null;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})?)?$/;

/** Google Video rich results require name, thumbnailUrl and uploadDate. Incomplete objects are omitted. */
export function videoObjectLd(input: VideoInput) {
  const uploadDate = (input.uploadDate ?? '').trim();
  const thumbnailUrl = (input.thumbnailUrl ?? '').trim();
  const name = input.name.replace(/\s+/g, ' ').trim();
  const description = input.description.replace(/\s+/g, ' ').trim();
  if (!name || !description || !thumbnailUrl || !ISO_DATE.test(uploadDate)) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name,
    description,
    thumbnailUrl,
    uploadDate,
    ...(input.contentUrl ? { contentUrl: input.contentUrl } : {}),
    ...(input.embedUrl ? { embedUrl: input.embedUrl } : {}),
    ...(input.duration ? { duration: input.duration } : {}),
  };
}

/** "3:07" / "0:30" → ISO 8601 duration. Anything else is left out. */
export function isoDuration(value?: string | null): string | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec((value ?? '').trim());
  if (!match) return null;
  const minutes = Number(match[1]);
  const seconds = Number(match[2]);
  if (seconds > 59) return null;
  if (minutes === 0) return `PT${seconds}S`;
  if (seconds === 0) return `PT${minutes}M`;
  return `PT${minutes}M${seconds}S`;
}
