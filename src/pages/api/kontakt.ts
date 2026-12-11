import type { APIRoute } from 'astro';
import leistungen from '../../content/site/leistungen.json';
import { allowSend, decideContact } from '../../lib/contact';
import { sendMail } from '../../lib/mail';

export const prerender = false;

const AREAS = (leistungen.services as { key: string }[]).map((service) => service.key);
const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });

function sameOrigin(request: Request, page: URL) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  let originHost = '';
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  const offered = [request.headers.get('x-forwarded-host'), request.headers.get('host'), page.host]
    .filter((value): value is string => Boolean(value))
    .flatMap((value) => value.split(',').map((part) => part.trim().toLowerCase()));
  return offered.includes(originHost.toLowerCase());
}

function clientIp(request: Request) {
  const forwarded = request.headers.get('x-forwarded-for');
  return (forwarded ? forwarded.split(',')[0] : request.headers.get('x-real-ip') || 'unknown').trim();
}

export const POST: APIRoute = async ({ request, url }) => {
  if (!sameOrigin(request, url)) {
    return json(403, { ok: false, error: 'origin', message: 'Bitte sende das Formular von der Website aus.' });
  }
  if (!allowSend(clientIp(request))) {
    return json(429, {
      ok: false,
      error: 'rate',
      message: 'Zu viele Anfragen. Bitte warte zehn Minuten oder schreib direkt an hallo@dcentral.at.',
    });
  }

  const length = Number(request.headers.get('content-length') || 0);
  if (length > 20_000) return json(400, { ok: false, error: 'validation', message: 'Die Nachricht ist zu lang.' });

  let payload: unknown;
  try {
    const text = await request.text();
    if (text.length > 20_000) return json(400, { ok: false, error: 'validation', message: 'Die Nachricht ist zu lang.' });
    payload = JSON.parse(text);
  } catch {
    return json(400, { ok: false, error: 'validation', message: 'Die Anfrage ist unvollständig.' });
  }

  const decision = decideContact(payload, AREAS);
  if (!decision.ok) {
    if (decision.code === 'drop') return json(200, { ok: true });
    return json(400, { ok: false, error: 'validation', message: decision.message, field: decision.field });
  }

  const sent = await sendMail(decision.mail);
  if (!sent.ok) {
    return json(503, {
      ok: false,
      error: sent.error,
      message: 'Der Versand hat gerade nicht geklappt.',
    });
  }
  return json(200, { ok: true });
};

export const GET: APIRoute = () => json(405, { ok: false, error: 'method' });
