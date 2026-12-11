/** llms.txt from content that already lives in the repo. No extra claims. */

export interface LlmsService {
  title: string;
  slug: string;
  description: string;
  items?: string[];
}

export interface LlmsCase {
  id: string;
  title: string;
  client: string;
  year: number;
  summary: string;
  body?: string;
  disciplines: string[];
  hidden?: boolean;
  study?: boolean;
}

export interface LlmsFilm {
  title: string;
  client: string;
  year?: number | null;
  duration?: string | null;
  category?: string | null;
  caseId?: string | null;
}

export interface LlmsInput {
  origin: string;
  name: string;
  legalName: string;
  street: string;
  postalCode: string;
  city: string;
  email: string;
  phone: string;
  areaServed: string[];
  services: LlmsService[];
  cases: LlmsCase[];
  films: LlmsFilm[];
}

const link = (origin: string, path: string) => new URL(path, origin).href;

function listed(input: LlmsInput) {
  return input.cases.filter((entry) => !entry.hidden && !entry.study);
}

function who(input: LlmsInput) {
  return [
    `${input.name} ist das Studio von ${input.legalName}, ${input.street}, ${input.postalCode} ${input.city}.`,
    `Kontakt: ${input.email}, ${input.phone}.`,
    `Einsatzgebiet: ${input.areaServed.join(', ')}.`,
  ].join(' ');
}

export function llmsTxt(input: LlmsInput): string {
  const services = input.services
    .map((service) => `- [${service.title}](${link(input.origin, `/${service.slug}/`)}): ${service.description}`)
    .join('\n');
  const cases = listed(input)
    .map((entry) => `- [${entry.client}: ${entry.title}](${link(input.origin, `/arbeiten/${entry.id}/`)}): ${entry.summary}`)
    .join('\n');
  return [
    '# dcentral',
    '',
    `> Fotografie, Film und Aerial, Webdesign und KI aus ${input.city}. Ein Ansprechpartner, ein Netzwerk für Betriebe im Salzkammergut.`,
    '',
    who(input),
    '',
    '## Leistungen',
    '',
    services,
    '',
    '## Arbeiten',
    '',
    cases,
    '',
    '## Seiten',
    '',
    `- [Startseite](${link(input.origin, '/')})`,
    `- [Arbeiten](${link(input.origin, '/arbeiten/')})`,
    `- [Kontakt](${link(input.origin, '/kontakt/')})`,
    '',
  ].join('\n');
}

export function llmsFullTxt(input: LlmsInput): string {
  const services = input.services
    .map((service) => {
      const items = service.items?.length ? `\n\n${service.items.map((item) => `- ${item}`).join('\n')}` : '';
      return `## ${service.title}\n\n${link(input.origin, `/${service.slug}/`)}\n\n${service.description}${items}`;
    })
    .join('\n\n');
  const cases = listed(input)
    .map((entry) => {
      const facts = [entry.client, String(entry.year), entry.disciplines.join(', ')].filter(Boolean).join(' · ');
      const body = entry.body?.trim() ? `\n\n${entry.body.trim()}` : '';
      return `## ${entry.client}: ${entry.title}\n\n${link(input.origin, `/arbeiten/${entry.id}/`)}\n\n${facts}\n\n${entry.summary}${body}`;
    })
    .join('\n\n');
  const films = input.films
    .map((film) => {
      const where = film.caseId ? link(input.origin, `/arbeiten/${film.caseId}/`) : link(input.origin, '/#film');
      const bits = [film.client, film.category, film.year ? String(film.year) : '', film.duration].filter(Boolean).join(' · ');
      return `- ${film.title} (${bits}): ${where}`;
    })
    .join('\n');
  return [
    '# dcentral',
    '',
    who(input),
    '',
    services,
    '',
    cases,
    '',
    '## Filme',
    '',
    films || '- Keine öffentlichen Filme hinterlegt.',
    '',
    `Kontaktseite: ${link(input.origin, '/kontakt/')}`,
    '',
  ].join('\n');
}
