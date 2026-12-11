import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { allowSend, composeMail, decideContact } from './contact.ts';

const areas = ['Foto', 'Film & Aerial', 'Web', 'KI'];
const now = 1_700_000_000_000;

const valid = {
  topic: 'start',
  name: 'Ada Berger',
  contact: 'ada@example.at',
  phone: '',
  message: 'Ein Imagefilm für den Hof.',
  areas: ['Foto', 'Film & Aerial', 'Nope'],
  website: '',
  started: now - 5_000,
};

describe('decideContact', () => {
  it('accepts a project enquiry and keeps only known areas', () => {
    const result = decideContact(valid, areas, now);
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.match(result.mail.subject, /^Projektanfrage: Foto, Film & Aerial$/);
    assert.match(result.mail.text, /Ein Imagefilm für den Hof\./);
    assert.equal(result.mail.replyTo, 'ada@example.at');
    assert.doesNotMatch(result.mail.text, /Nope/);
  });

  it('drops a filled honeypot without an error', () => {
    const result = decideContact({ ...valid, website: 'https://spam.example' }, areas, now);
    assert.deepEqual(result, { ok: false, code: 'drop' });
  });

  it('asks to retry a submit that arrives immediately after open', () => {
    const result = decideContact({ ...valid, started: now - 100 }, areas, now);
    assert.equal(result.ok, false);
    if (result.ok || result.code !== 'validation') return;
    assert.equal(result.field, 'message');
  });

  it('requires a way back for a written enquiry', () => {
    const result = decideContact({ ...valid, contact: '' }, areas, now);
    assert.equal(result.ok, false);
    if (result.ok || result.code !== 'validation') return;
    assert.equal(result.field, 'contact');
  });

  it('requires a callable number for a callback', () => {
    const missing = decideContact({ ...valid, topic: 'talk', phone: '' }, areas, now);
    assert.equal(missing.ok, false);
    const bad = decideContact({ ...valid, topic: 'talk', phone: 'abc' }, areas, now);
    assert.equal(bad.ok, false);
    const ok = decideContact({ ...valid, topic: 'talk', phone: '+43 660 111111' }, areas, now);
    assert.equal(ok.ok, true);
    if (!ok.ok) return;
    assert.match(ok.mail.subject, /Rückruf-Wunsch/);
    assert.match(ok.mail.text, /\+43 660 111111/);
  });

  it('strips line breaks from the subject', () => {
    const mail = composeMail({
      topic: 'question',
      name: 'Ada\nBcc: evil@example.com',
      contact: 'ada@example.at',
      phone: '',
      message: 'Kurze Frage',
      areas: [],
    });
    assert.doesNotMatch(mail.subject, /\n/);
    assert.doesNotMatch(mail.text.split('\n')[0], /Bcc/);
  });
});

describe('allowSend', () => {
  it('blocks the sixth attempt inside the window', () => {
    const ip = `test-${now}`;
    for (let i = 0; i < 5; i += 1) assert.equal(allowSend(ip, now + i), true);
    assert.equal(allowSend(ip, now + 6), false);
    assert.equal(allowSend(ip, now + 11 * 60 * 1000), true);
  });
});
