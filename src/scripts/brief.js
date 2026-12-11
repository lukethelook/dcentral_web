/* Contact sheet (ContactSheet.astro)
   Every element with data-contact="start|purpose|question|talk" opens the form
   instead of jumping to the footer ("team" is an alias of "start"); data-discipline
   pre-selects an area, data-ref mentions the project the visitor came from.
   The message is posted to /api/kontakt/. If that fails, the visitor's mail
   client opens with the same text. Nothing is stored in a database. */
import { composeMail } from '../lib/contact.ts';
const dialog = document.getElementById('brief');

if (dialog) {
  const form = dialog.querySelector('.brief-form');
  const title = dialog.querySelector('.brief-title');
  const note = dialog.querySelector('.brief-note');
  const sendLabel = dialog.querySelector('.brief-send-label');
  const message = form.elements.message;
  const email = dialog.dataset.email;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const TOPICS = ['start', 'purpose', 'question', 'talk'];
  const areas = new Set();
  let topic = 'start';
  let trigger = null;
  let openedAt = Date.now();

  const val = (name) => (form.elements[name]?.value ?? '').trim();
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  const setTopic = (id) => {
    topic = id === 'team' ? 'start' : TOPICS.includes(id) ? id : 'start';
    form.dataset.topic = topic;
    dialog.querySelectorAll('[data-topic]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.topic === topic)));
    form.querySelectorAll('[data-show]').forEach((el) => { el.hidden = !el.dataset.show.split(' ').includes(topic); });
    title.textContent = title.dataset[`title${cap(topic)}`];
    sendLabel.textContent = sendLabel.dataset[`label${cap(topic)}`];
    message.placeholder = message.dataset[`placeholder${cap(topic)}`] ?? '';
    note.textContent = '';
  };

  const syncAreas = () => form.querySelectorAll('[data-area]').forEach((b) => b.setAttribute('aria-pressed', String(areas.has(b.dataset.area))));

  // the field each topic cannot do without
  const required = () => (topic === 'talk' ? form.elements.phone : message);

  const compose = () => composeMail({
    topic,
    name: val('name'),
    contact: val('contact'),
    phone: val('phone'),
    message: val('message'),
    areas: [...areas],
  });

  const open = (id, opts = {}) => {
    setTopic(id);
    if (opts.discipline) areas.add(opts.discipline);
    syncAreas();
    if (opts.ref && !message.value.trim()) message.value = `Ähnlich wie das Projekt für ${opts.ref}: `;
    openedAt = Date.now();
    if (form.elements.started) form.elements.started.value = String(openedAt);
    document.documentElement.classList.add('brief-open');
    dialog.showModal();
    // Safari focuses the first control while the sheet is still below the screen (slide-in) and scrolls the
    // dialog to it — the sheet then lands shifted up. Keep the dialog itself focused and its scroll at 0.
    if (!finePointer.matches) dialog.focus({ preventScroll: true });
    dialog.scrollTop = 0;
    // keyboard users start typing right away; on touch the keyboard would cover the sheet
    if (finePointer.matches) (val('name') ? required() : form.elements.name).focus({ preventScroll: true });
  };

  const close = () => {
    if (!dialog.open || dialog.classList.contains('is-closing')) return;
    if (reduced.matches) return dialog.close();
    const panel = dialog.querySelector('.brief-panel');
    const end = (e) => { if (e.target !== panel) return; panel.removeEventListener('animationend', end); dialog.close(); };
    panel.addEventListener('animationend', end);
    dialog.classList.add('is-closing');
  };

  // open from any CTA — capture phase, so the in-page anchor scroll (motion-system.js)
  // sees defaultPrevented and leaves the page where it is
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-contact]');
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    trigger = a;
    open(a.dataset.contact, { discipline: a.dataset.discipline, ref: a.dataset.ref });
  }, true);

  dialog.querySelectorAll('[data-topic]').forEach((b) => b.addEventListener('click', () => setTopic(b.dataset.topic)));
  form.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-area]');
    if (!chip) return;
    const a = chip.dataset.area;
    areas.has(a) ? areas.delete(a) : areas.add(a);
    syncAreas();
  });

  dialog.querySelector('.brief-close').addEventListener('click', close);
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
  // cleanup on every close — also when the browser closes the dialog itself (Esc)
  dialog.addEventListener('close', () => {
    dialog.classList.remove('is-closing');
    document.documentElement.classList.remove('brief-open');
    trigger?.focus({ preventScroll: true });
  });

  form.addEventListener('input', (e) => e.target.classList?.remove('is-missing'));

  const markMissing = (field, text) => {
    field.classList.remove('is-missing'); void field.offsetWidth; field.classList.add('is-missing');
    field.focus();
    note.textContent = text;
  };

  const payload = () => ({
    topic,
    name: val('name'),
    contact: val('contact'),
    phone: val('phone'),
    message: val('message'),
    areas: [...areas],
    website: val('website'),
    started: openedAt,
  });

  const mailto = (subject, text) => {
    note.innerHTML = 'Der direkte Versand hat nicht geklappt. Dein E-Mail-Programm öffnet sich mit der Nachricht. Keines eingerichtet? <button type="button" class="brief-copy">Nachricht kopieren</button>';
    location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text.replace(/\n/g, '\r\n'))}`;
  };

  const trackForm = (result) => window.dcentralTrack?.('form_submitted', { result, topic });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const field = required();
    if (!field.value.trim()) {
      markMissing(field, topic === 'talk' ? 'Unter welcher Nummer erreichen wir dich?' : 'Bitte schreib kurz, worum es geht.');
      return;
    }
    if (topic !== 'talk' && !val('contact')) {
      markMissing(form.elements.contact, 'Wie erreichen wir dich? E-Mail oder Telefon.');
      return;
    }
    const send = form.querySelector('.brief-send');
    if (send.disabled) return;
    send.disabled = true;
    note.textContent = 'Wird gesendet …';
    const data = payload();
    const draft = compose();
    try {
      const res = await fetch('/api/kontakt/', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(12000),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) {
        trackForm('success');
        form.reset();
        if (form.elements.started) form.elements.started.value = String(openedAt);
        areas.clear();
        syncAreas();
        setTopic(topic);
        note.textContent = 'Danke. Deine Nachricht ist angekommen. Wir antworten innerhalb von 24 Stunden.';
        return;
      }
      if (res.status === 400 || res.status === 429) {
        note.textContent = body.message || 'Bitte prüfe die Angaben.';
        const named = body.field && form.elements[body.field];
        if (named) markMissing(named, note.textContent);
        return;
      }
      trackForm('error');
      mailto(draft.subject, draft.text);
    } catch {
      trackForm('error');
      mailto(draft.subject, draft.text);
    } finally {
      send.disabled = false;
    }
  });

  note.addEventListener('click', async (e) => {
    if (!e.target.closest('.brief-copy')) return;
    const { subject, text } = compose();
    try {
      await navigator.clipboard.writeText(`An: ${email}\nBetreff: ${subject}\n\n${text}`);
      note.textContent = `Kopiert – bitte an ${email} senden.`;
    } catch {
      note.textContent = `Bitte direkt an ${email} schreiben.`;
    }
  });

  // shareable deep link: /#anfrage, /#anfrage-question …
  const fromHash = () => {
    const m = location.hash.match(/^#anfrage(?:-(start|purpose|question|talk))?$/);
    if (m) open(m[1] || 'start');
  };
  fromHash();
  addEventListener('hashchange', fromHash);
}
