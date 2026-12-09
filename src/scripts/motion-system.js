/**
 * dcentral motion system — built on Motion (motion.dev, the Framer Motion engine).
 * Loaded on every page. Respects the brand rules in docs/brand/DESIGN.md:
 * text is never hidden before JS runs, nothing hijacks the wheel, the global
 * pause and prefers-reduced-motion switch everything to instant states.
 */
import { animate, cubicBezier, inView, scroll, stagger } from 'motion';

// Codebase token: --ease / --ease-out = cubic-bezier(.23,1,.32,1).
const EASE_OUT = [0.23, 1, 0.32, 1];
// Strong ease-in-out for on-screen movement (scroll travel).
const EASE_IN_OUT = [0.77, 0, 0.175, 1];

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
let paused = reduced.matches || root.classList.contains('motion-paused');
const canMove = () => !paused && !reduced.matches;
document.addEventListener('motion-state', (e) => { paused = e.detail.paused; if (paused) revealAll(); });
reduced.addEventListener('change', () => { if (reduced.matches) revealAll(); });

const setStyles = (el, s) => Object.assign(el.style, s);
const clear = (el) => { el.style.opacity = ''; el.style.transform = ''; el.style.clipPath = ''; };

/* ── 1 · Scroll reveals ──────────────────────────────────────────────────
   Marketing tier, seen once per visit. Elements already on screen at load stay
   untouched; everything below is prepared by JS only (no JS = fully visible).
   Modes: false = the element · 'lines' = masked line-by-line headline ·
   'clip' = image wipe upwards · 'wipe' = left-to-right wipe (rails, rules) ·
   any other string = staggered children (selector).
   Markup can opt in too: data-reveal="lines|clip|wipe|stagger" or an empty
   data-reveal for the element itself (see docs/brand/DESIGN.md). */
const REVEAL = [
  ['.section-rail', 'wipe'],
  ['.manifest-bottom > p', false],
  ['.services .section-title h2', 'lines'],
  ['.discipline-stage', false],
  ['.work-heading h2', 'lines'],
  ['.gallery', '.project'],
  ['.studio-visual', 'clip'],
  ['.studio-copy h2', 'lines'],
  ['.studio-copy', ':scope > :not(h2)'],
  ['.impact-grid h2', 'lines'],
  ['.impact-grid > div:first-child', ':scope > :not(h2)'],
  ['.impact-offers', ':scope > *'],
  ['.impact-steps', ':scope > li'],
  ['.region h2', 'lines'],
  ['.client-list', ':scope > span'],
  ['.stats', ':scope > div'],
  ['.process h2', 'lines'],
  ['.steps', ':scope > li'],
  ['.faq-heading h2', 'lines'],
  ['.faq-heading', ':scope > :not(h2)'],
  ['.faq-list', ':scope > details'],
  ['.contact h2', 'lines'],
  ['.contact-mail', false],
  ['.contact-grid', ':scope > div'],
  // Subpages (.case-visual is deliberately absent: it enters via the shared-element transition)
  ['.case-body > div, .case-meta', false],
  ['.case-h2', 'lines'],
  ['.case-highlights', ':scope > article'],
  ['.case-screens', ':scope > figure'],
  ['.case-loop', ':scope > li'],
  ['.case-stack', ':scope > li'],
  ['.case-cta', false],
  ['.ssd', false],
  ['.nf', false],
  ['.atom-head', false],
  ['.ps-head', ':scope > *'],
  ['.ps .eg', false],
  ['.case-gallery .eg', false],
  ['.pg-head', false],
  ['.pg-grid > figure', false], // per photo: the archive grid is far taller than the viewport
  ['.disc-work-head', false],
  ['.cl-rows', ':scope > li'],
  ['.disc-more-grid', ':scope > a'],
  ['.case-outlook-head', false],
  ['.case-outlook-grid', ':scope > article'],
  ['.legal h2, .legal h2 + p', false],
];
const HIDDEN = { opacity: '0', transform: 'translateY(22px)' };
const pending = new Map();

const onScreen = (el) => {
  const r = el.getBoundingClientRect();
  return r.top < innerHeight && r.bottom > 0;
};
const MASKED = new Set(['clip', 'wipe']); // modes that hide the element with a clip-path
const CLIP_FROM = { clip: 'inset(100% 0 0 0)', wipe: 'inset(0 100% 0 0)' };
const CLIP_TO = { clip: 'inset(0% 0 0 0)', wipe: 'inset(0 0% 0 0)' };
const parts = (el, mode) => {
  if (mode === 'lines') return [...el.querySelectorAll(':scope > .line > .line-inner')];
  if (mode && !MASKED.has(mode)) return [...el.querySelectorAll(mode)];
  return [el];
};

/* Masked headline lines. The visual lines depend on the viewport, so the real
   split happens only at play time, measured from the untouched markup; until
   then one mask hides the whole headline. After the reveal the original markup
   comes back, so resizing later never meets frozen line breaks. */
const originalHtml = new WeakMap();
const maskLine = (nodes) => {
  const line = document.createElement('span');
  const inner = document.createElement('span');
  line.className = 'line'; inner.className = 'line-inner';
  inner.append(...nodes);
  line.append(inner);
  return line;
};
function hideLines(h) {
  if (originalHtml.has(h)) return;
  originalHtml.set(h, h.innerHTML);
  h.replaceChildren(maskLine([...h.childNodes]));
}
function restoreLines(h) {
  if (!originalHtml.has(h)) return;
  h.innerHTML = originalHtml.get(h);
  originalHtml.delete(h);
}
function splitVisualLines(h) {
  h.innerHTML = originalHtml.get(h);
  // Wrap every word (inside <em> too) so its rendered line can be measured.
  const texts = [];
  const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) texts.push(walker.currentNode);
  const words = [];
  for (const t of texts) {
    const frag = document.createDocumentFragment();
    for (const piece of t.textContent.split(/(\s+)/)) {
      if (!piece) continue;
      if (/^\s+$/.test(piece)) { frag.append(piece); continue; }
      const w = document.createElement('span');
      w.textContent = piece;
      frag.append(w);
      words.push(w);
    }
    t.replaceWith(frag);
  }
  // Group words by line. Serif and Manrope accents sit at slightly different
  // heights, so anything within half an em counts as the same line.
  const tolerance = parseFloat(getComputedStyle(h).fontSize) * 0.5;
  const lines = [];
  let lineTop = null;
  for (const w of words) {
    const top = w.getBoundingClientRect().top;
    if (lineTop === null || Math.abs(top - lineTop) > tolerance) { lines.push([]); lineTop = top; }
    lines[lines.length - 1].push(w);
  }
  // A Range clones partially selected ancestors; ancestors that hold the whole line
  // (e.g. a line entirely inside <em>) are re-wrapped by hand. The accents must
  // survive the split — the typography also keys on them (h2:has(em) sets the weight).
  h.replaceChildren(...lines.map((ws) => {
    const range = document.createRange();
    range.setStartBefore(ws[0]);
    range.setEndAfter(ws[ws.length - 1]);
    let node = range.cloneContents();
    for (let a = range.commonAncestorContainer; a && a !== h; a = a.parentNode) {
      if (a.nodeType !== 1) continue;
      const wrap = a.cloneNode(false);
      wrap.append(node);
      node = wrap;
    }
    return maskLine([node]);
  }));
}

/* Key figures count up while they appear. Only real counts (≥ 10) — counting
   to 1 or 4 would be theatre. The final number is the markup's own text. */
const counters = (el) => [...el.querySelectorAll('.stats strong, [data-count]')]
  .filter((n) => /^\d+$/.test(n.dataset.countTo ?? n.textContent.trim()) && Number(n.dataset.countTo ?? n.textContent.trim()) >= 10);
function prepareCounters(el) {
  counters(el).forEach((n) => { n.dataset.countTo = n.textContent.trim(); n.textContent = '0'; });
}
function finishCounters(el) {
  el.querySelectorAll('[data-count-to]').forEach((n) => { n.textContent = n.dataset.countTo; delete n.dataset.countTo; });
}
function playCounters(el, startDelay) {
  el.querySelectorAll('[data-count-to]').forEach((n, i) => {
    const to = Number(n.dataset.countTo);
    animate(0, to, {
      duration: 1.3, ease: EASE_OUT, delay: startDelay + i * 0.06,
      onUpdate: (v) => { n.textContent = String(Math.round(v)); },
    }).then(() => { n.textContent = n.dataset.countTo; delete n.dataset.countTo; });
  });
}

function prepare(el, mode) {
  if (MASKED.has(mode)) {
    el.style.clipPath = CLIP_FROM[mode];
    // A fully clipped lazy image would never load (the browser treats it as invisible).
    el.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; });
    return;
  }
  if (mode === 'lines') {
    hideLines(el);
    parts(el, mode).forEach((p) => { p.style.transform = 'translateY(108%)'; });
    return;
  }
  parts(el, mode).forEach((p) => setStyles(p, HIDDEN));
  prepareCounters(el);
}

function play(el, mode) {
  pending.delete(el);
  if (!canMove()) return finish(el, mode);
  if (MASKED.has(mode)) {
    animate(el, { clipPath: [CLIP_FROM[mode], CLIP_TO[mode]] },
      { duration: mode === 'wipe' ? 0.9 : 1.2, ease: EASE_OUT })
      // Motion commits the end value after the promise settles: clear a frame later,
      // or a leftover inset(0) would keep clipping hover overhangs (footer arrow).
      .then(() => requestAnimationFrame(() => { el.style.clipPath = ''; }));
    return;
  }
  if (mode === 'lines') {
    splitVisualLines(el);
    const lines = parts(el, mode);
    lines.forEach((p) => { p.style.transform = 'translateY(108%)'; }); // before first paint
    animate(lines, { transform: ['translateY(108%)', 'translateY(0%)'] },
      { duration: 1.05, ease: EASE_OUT, delay: stagger(0.09) })
      .then(() => restoreLines(el));
    return;
  }
  const targets = parts(el, mode); // queried now: includes gallery loop copies built meanwhile
  const startDelay = mode ? 0.12 : 0;
  animate(targets, { opacity: [0, 1], transform: ['translateY(22px)', 'translateY(0px)'] },
    { duration: 0.8, ease: EASE_OUT, delay: stagger(mode ? 0.06 : 0, { startDelay }) })
    .then(() => targets.forEach(clear));
  playCounters(el, startDelay);
}

function finish(el, mode) {
  pending.delete(el);
  clear(el);
  if (mode === 'lines') return restoreLines(el);
  if (!MASKED.has(mode)) parts(el, mode).forEach(clear);
  finishCounters(el);
}
function revealAll() { [...pending].forEach(([el, mode]) => finish(el, mode)); }

// data-reveal in markup: "lines" | "clip" | "wipe" | "stagger" (direct children) | "" (element).
const attrMode = (v) => (v === 'stagger' ? ':scope > *' : ['lines', 'clip', 'wipe'].includes(v) ? v : false);

if (canMove()) {
  const seen = new Set();
  const entries = [
    ...REVEAL.flatMap(([selector, mode]) => [...document.querySelectorAll(selector)].map((el) => [el, mode])),
    ...[...document.querySelectorAll('[data-reveal]')].map((el) => [el, attrMode(el.dataset.reveal)]),
  ];
  for (const [el, mode] of entries) {
    if (seen.has(el)) continue; // first rule wins
    seen.add(el);
    if (onScreen(el)) continue;
    prepare(el, mode);
    pending.set(el, mode);
    // IntersectionObserver honours the target's own clip-path: a clipped element never
    // "intersects", so clip/wipe reveals watch their (unclipped) parent instead.
    const watch = MASKED.has(mode) ? el.parentElement : el;
    // Blocks taller than the viewport can never show 15 % of themselves — cap the
    // threshold so they still trigger once half a screen of them is in view.
    const amount = Math.min(0.15, (innerHeight * 0.5) / Math.max(1, watch.offsetHeight));
    inView(watch, () => { play(el, mode); }, { amount, margin: '0px 0px -8% 0px' });
  }
}

/* ── 2 · Smooth anchor travel ────────────────────────────────────────────
   Spatial consistency: in-page links glide to their section instead of
   teleporting. Not a wheel hijack — any wheel/touch/key input cancels it. */
let travel = null;
const stopTravel = () => { if (travel) { travel.stop(); travel = null; } };
['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((t) => addEventListener(t, stopTravel, { passive: true }));

document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const link = e.target.closest('a[href]');
  if (!link) return;
  const url = new URL(link.href, location.href);
  if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
  const top = url.hash === '#top';
  const target = top ? document.body : document.getElementById(decodeURIComponent(url.hash.slice(1)));
  if (!target) return;
  e.preventDefault();
  const pad = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
  const to = top ? 0 : Math.max(0, target.getBoundingClientRect().top + scrollY - pad);
  const from = scrollY;
  history.pushState(null, '', url.hash);
  dispatchEvent(new HashChangeEvent('hashchange'));
  const focusTarget = () => {
    if (top) return;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  };
  stopTravel();
  const distance = Math.abs(to - from);
  if (!canMove() || distance < 2) { scrollTo(0, to); focusTarget(); return; }
  // Longer trips take a little longer, never sluggish: 0.6 s – 1.25 s.
  const duration = Math.min(1.25, 0.6 + distance / 6000);
  const run = animate(from, to, { duration, ease: EASE_IN_OUT, onUpdate: (v) => scrollTo(0, v) });
  travel = run;
  run.then(() => { if (travel === run) { travel = null; focusTarget(); } });
});

/* ── 3 · FAQ accordion ───────────────────────────────────────────────────
   State indication: answers open and close with height + fade instead of
   snapping. Interruptible — a second click retargets from the current height. */
document.querySelectorAll('.faq-list details').forEach((details) => {
  const summary = details.querySelector('summary');
  const content = details.querySelector('.detail-content');
  if (!summary || !content) return;
  let anim = null;
  summary.addEventListener('click', (e) => {
    if (!canMove()) return; // native instant toggle
    e.preventDefault();
    const opening = !details.open || details.dataset.state === 'closing';
    // A closed <details> still reports its content's full height in current Chrome
    // (::details-content), so a closed item always starts from 0.
    const start = details.open ? content.getBoundingClientRect().height : 0;
    const startOpacity = details.open ? Number(getComputedStyle(content).opacity) : 0;
    anim?.stop();
    content.style.overflow = 'hidden';
    let run;
    if (opening) {
      details.open = true;
      details.dataset.state = 'open';
      content.style.height = 'auto';
      const end = content.getBoundingClientRect().height;
      content.style.height = `${start}px`; // never hand Motion an inline `auto` as origin
      run = animate(content, { height: [`${start}px`, `${end}px`], opacity: [startOpacity, 1] },
        { duration: 0.32, ease: EASE_OUT });
    } else {
      details.dataset.state = 'closing';
      run = animate(content, { height: [`${start}px`, '0px'], opacity: [startOpacity, 0] },
        { duration: 0.24, ease: EASE_OUT });
    }
    anim = run;
    run.then(() => {
      if (anim !== run) return; // superseded by a newer click
      if (details.dataset.state === 'closing') details.open = false;
      delete details.dataset.state;
      content.style.height = ''; content.style.overflow = ''; content.style.opacity = '';
      anim = null;
    });
  });
});

/* ── 4 · Mobile menu ─────────────────────────────────────────────────────
   Occasional, touch only: the panel unrolls from the header and the links
   follow with a short stagger. Closing stays instant — the user is leaving. */
const nav = document.getElementById('navigation');
if (nav) {
  let wasOpen = false;
  new MutationObserver(() => {
    const open = nav.classList.contains('open');
    if (open === wasOpen) return;
    wasOpen = open;
    if (!open || !canMove()) return;
    animate(nav, { clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0% 0)'] }, { duration: 0.34, ease: EASE_OUT })
      .then(() => { nav.style.clipPath = ''; });
    const links = [...nav.querySelectorAll('a')];
    animate(links, { opacity: [0, 1], transform: ['translateY(10px)', 'translateY(0px)'] },
      { duration: 0.3, ease: EASE_OUT, delay: stagger(0.04, { startDelay: 0.06 }) })
      .then(() => links.forEach(clear));
  }).observe(nav, { attributes: true, attributeFilter: ['class'] });
}

/* ── 5 · Shared-element page transition hook ─────────────────────────────
   The clicked project cover becomes the case hero on the next page
   (cross-document View Transitions, see motion.css). Only the clicked card
   carries the name — the gallery's loop copies would otherwise collide. */
const unnameCovers = () => document.querySelectorAll('.project-cover').forEach((c) => { c.style.viewTransitionName = ''; });
document.addEventListener('click', (e) => {
  const link = e.target.closest('.project a[href^="/arbeiten/"]');
  if (!link || e.defaultPrevented) return;
  unnameCovers();
  link.querySelector('.project-cover')?.style.setProperty('view-transition-name', 'case-hero');
});
addEventListener('pageshow', (e) => { if (e.persisted) unnameCovers(); });

/* ── 7 · Signal loop (case pages) ────────────────────────────────────────
   State indication: when a process list comes into view, a chartreuse signal
   runs through it once and lights each step as it arrives. Without JS or with
   reduced motion every step is simply lit (see pages.css). */
document.querySelectorAll('[data-signal-loop]').forEach((list) => {
  const line = list.querySelector('.case-loop-signal');
  const steps = [...list.querySelectorAll(':scope > li')];
  if (!line || !steps.length || reduced.matches) return;
  root.classList.add('js-loop');
  const lightAll = () => { line.style.transform = 'scaleX(1)'; steps.forEach((s) => s.classList.add('is-lit')); };
  if (paused) return lightAll();
  inView(list, () => {
    if (!canMove()) return lightAll();
    const total = 0.55 * steps.length + 0.4, delay = 0.25;
    const curve = [0.65, 0, 0.35, 1];
    animate(line, { transform: ['scaleX(0)', 'scaleX(1)'] }, { duration: total, ease: curve, delay });
    // Step i lights when the eased line reaches i/n — invert the curve to find that moment.
    const ease = cubicBezier(...curve);
    const timeAt = (p) => { let lo = 0, hi = 1; for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; if (ease(m) < p) lo = m; else hi = m; } return hi; };
    steps.forEach((s, i) => {
      setTimeout(() => s.classList.add('is-lit'), (delay + timeAt(i / steps.length) * total + 0.06) * 1000);
    });
  }, { amount: 0.5 });
});

/* ── 8 · Showcase videos ─────────────────────────────────────────────────
   Autoplay only while visible and while motion is allowed; otherwise the
   poster frame stands still (reduced motion, global pause, offscreen). */
document.querySelectorAll('video[data-motion-video]').forEach((video) => {
  let visible = false;
  const sync = () => {
    if (visible && canMove() && !video.closest('.is-playing')) video.play().catch(() => {});
    else video.pause();
  };
  if (!canMove()) { video.removeAttribute('autoplay'); video.pause(); }
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; sync(); }, { threshold: 0.2 }).observe(video);
  document.addEventListener('motion-state', sync);
  reduced.addEventListener('change', sync);
});

/* ── 9 · Cinema stage: Vimeo loads only on explicit click (privacy, no autoplay).
   A self-hosted film (data-provider="file") plays in place, with sound and controls. */
document.querySelectorAll('[data-cinema]').forEach((stage) => {
  const btn = stage.querySelector('.cinema-play');
  btn?.addEventListener('click', () => {
    if (stage.dataset.provider === 'file') {
      const loop = stage.querySelector('.cinema-loop');
      const film = document.createElement('video');
      film.className = 'cinema-film';
      film.src = stage.dataset.cinema;
      film.controls = true;
      film.playsInline = true;
      if (loop?.poster) film.poster = loop.poster;
      loop?.pause();
      stage.classList.add('is-playing');
      stage.append(film);
      film.play().catch(() => {});
      film.focus();
      return;
    }
    const id = encodeURIComponent(stage.dataset.cinema);
    const frame = document.createElement('iframe');
    frame.src = stage.dataset.provider === 'youtube'
      ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`
      : `https://player.vimeo.com/video/${id}?dnt=1&autoplay=1&title=0&byline=0&portrait=0&color=d4ff3f`;
    stage.querySelector('.cinema-loop')?.pause();
    frame.allow = 'autoplay; fullscreen; picture-in-picture';
    frame.allowFullscreen = true;
    frame.title = btn.getAttribute('aria-label') || 'Film';
    stage.classList.add('is-playing');
    stage.append(frame);
    frame.focus();
  }, { once: true });
});

/* ── 6 · Footer curtain ──────────────────────────────────────────────────
   On large screens the chartreuse footer sits beneath the page and is
   uncovered as the content scrolls away (pure CSS sticky, see motion.css).
   Only when the whole footer fits the viewport — otherwise it scrolls normally.
   Its content settles from slightly above while being uncovered. */
const footer = document.querySelector('footer.contact');
const main = document.querySelector('main');
if (footer && main) {
  const wide = matchMedia('(min-width: 1024px)');
  const fits = () => {
    root.classList.toggle('footer-curtain', wide.matches && footer.offsetHeight < innerHeight - 24);
  };
  fits();
  addEventListener('resize', fits);
  if (!reduced.matches) {
    const inner = footer.querySelector('.shell');
    scroll(animate(inner, { transform: ['translateY(-12%)', 'translateY(0%)'], opacity: [0.35, 1] }, { ease: 'linear' }),
      { target: main, offset: ['end end', 'end start'] });
  }
}
