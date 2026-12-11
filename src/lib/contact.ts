/* Shared by the contact sheet (mailto fallback) and the server endpoint.
   No secrets and no Node-only APIs — this file is also bundled in the browser. */

export const TOPICS = ['start', 'purpose', 'question', 'talk'] as const;
export type Topic = (typeof TOPICS)[number];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHARS = /^[+\d][\d\s()/.+-]{5,}$/;

export type ContactFields = {
  topic: string;
  name: string;
  contact: string;
  phone: string;
  message: string;
  areas: string[];
  website: string;
  started: number;
};

export type MailDraft = {
  topic: Topic;
  subject: string;
  text: string;
  replyTo?: string;
};

export type ContactDecision =
  | { ok: true; mail: MailDraft }
  | { ok: false; code: 'drop' }
  | { ok: false; code: 'validation'; message: string; field?: string };

const oneLine = (value: string, max: number) =>
  value.replace(/[\0\r\n\t]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, max);

const plain = (value: string, max: number) =>
  value.replace(/\0/g, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim().slice(0, max);

export const isEmail = (value: string) => EMAIL.test(value) && value.length <= 200;

const isPhone = (value: string) => {
  const digits = value.replace(/\D/g, '');
  return digits.length >= 6 && digits.length <= 20 && PHONE_CHARS.test(value);
};

export function composeMail(input: {
  topic: Topic;
  name: string;
  contact: string;
  phone: string;
  message: string;
  areas: string[];
}): MailDraft {
  const name = oneLine(input.name, 120);
  const contact = oneLine(input.contact, 200);
  const phone = oneLine(input.phone, 40);
  const message = plain(input.message, 4000);
  const areas = input.areas.map((area) => oneLine(area, 40)).filter(Boolean);
  const footer = [name && `Name: ${name}`, input.topic !== 'talk' && contact && `Kontakt: ${contact}`].filter(
    (line): line is string => Boolean(line),
  );

  let subject: string;
  let text: string;
  if (input.topic === 'talk') {
    subject = `Rückruf-Wunsch${name ? ` – ${name}` : ''}`;
    text = `bitte ruf mich zurück unter ${phone}.`;
  } else if (input.topic === 'purpose') {
    subject = 'Purpose Accelerator – Projektvorschlag';
    text = message;
  } else if (input.topic === 'question') {
    subject = 'Frage über dcentral.at';
    text = message;
  } else {
    subject = `Projektanfrage${areas.length ? `: ${areas.join(', ')}` : ''}`;
    text = message;
    if (areas.length) footer.unshift(`Bereich: ${areas.join(', ')}`);
  }

  const body = ['Hallo Lukas,', '', text, '', ...footer, '', '— Formular auf www.dcentral.at']
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return {
    topic: input.topic,
    subject: oneLine(subject, 150),
    text: body,
    ...(isEmail(contact) ? { replyTo: contact } : {}),
  };
}

export function decideContact(raw: unknown, allowedAreas: readonly string[], now = Date.now()): ContactDecision {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, code: 'validation', message: 'Die Anfrage ist unvollständig.' };
  }
  const body = raw as Record<string, unknown>;
  const website = typeof body.website === 'string' ? body.website.trim() : '';
  if (website) return { ok: false, code: 'drop' };

  const started = typeof body.started === 'number' ? body.started : Number(body.started);
  if (!Number.isFinite(started)) {
    return { ok: false, code: 'validation', message: 'Bitte lade die Seite neu und sende das Formular noch einmal.', field: 'message' };
  }
  // `started` is set when the sheet opens. A few hundred milliseconds is a bot;
  // a clock a little ahead of the server is normal and must not swallow the mail.
  const elapsed = now - started;
  if (elapsed >= 0 && elapsed < 400) {
    return { ok: false, code: 'validation', message: 'Bitte schick die Nachricht noch einmal.', field: 'message' };
  }
  if (elapsed < -5 * 60 * 1000 || elapsed > 7 * 24 * 60 * 60 * 1000) return { ok: false, code: 'drop' };

  const topic = typeof body.topic === 'string' ? body.topic : '';
  if (!TOPICS.includes(topic as Topic)) {
    return { ok: false, code: 'validation', message: 'Bitte wähle, worum es geht.', field: 'message' };
  }

  const name = typeof body.name === 'string' ? body.name : '';
  const contact = typeof body.contact === 'string' ? body.contact : '';
  const phone = typeof body.phone === 'string' ? body.phone : '';
  const message = typeof body.message === 'string' ? body.message : '';
  const areas = Array.isArray(body.areas)
    ? [...new Set(body.areas.filter((area): area is string => typeof area === 'string' && allowedAreas.includes(area)))].slice(0, 4)
    : [];

  if (oneLine(name, 200).length > 120) {
    return { ok: false, code: 'validation', message: 'Der Name ist zu lang.', field: 'name' };
  }

  if (topic === 'talk') {
    const number = oneLine(phone, 40);
    if (!number) return { ok: false, code: 'validation', message: 'Unter welcher Nummer erreichen wir dich?', field: 'phone' };
    if (!isPhone(number)) {
      return { ok: false, code: 'validation', message: 'Diese Telefonnummer können wir so nicht anrufen.', field: 'phone' };
    }
  } else {
    const text = plain(message, 5000);
    if (!text) return { ok: false, code: 'validation', message: 'Bitte schreib kurz, worum es geht.', field: 'message' };
    if (text.length > 4000) return { ok: false, code: 'validation', message: 'Die Nachricht ist zu lang. Fass sie bitte kürzer.', field: 'message' };
    const reach = oneLine(contact, 200);
    if (!reach) return { ok: false, code: 'validation', message: 'Wie erreichen wir dich? E-Mail oder Telefon.', field: 'contact' };
    if (reach.includes('@')) {
      if (!isEmail(reach)) return { ok: false, code: 'validation', message: 'Die E-Mail-Adresse sieht nicht vollständig aus.', field: 'contact' };
    } else if (!isPhone(reach)) {
      return { ok: false, code: 'validation', message: 'Bitte eine E-Mail-Adresse oder Telefonnummer angeben.', field: 'contact' };
    }
  }

  return {
    ok: true,
    mail: composeMail({
      topic: topic as Topic,
      name,
      contact,
      phone,
      message,
      areas,
    }),
  };
}

const hits = new Map<string, number[]>();

/** At most `limit` accepted attempts per IP in `windowMs`. Drops stale entries. */
export function allowSend(ip: string, now = Date.now(), limit = 5, windowMs = 10 * 60 * 1000) {
  const key = ip.slice(0, 80) || 'unknown';
  const recent = (hits.get(key) ?? []).filter((at) => now - at < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    const oldest = hits.keys().next().value;
    if (oldest) hits.delete(oldest);
  }
  return true;
}
