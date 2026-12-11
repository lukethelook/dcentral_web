/* Cookieless PostHog. Nothing loads without PUBLIC_POSTHOG_KEY.
   persistence: 'memory' — no cookie, no localStorage, no sessionStorage.
   The SDK itself is fetched after idle so it stays off the first paint. */
const key = import.meta.env.PUBLIC_POSTHOG_KEY;
const queue = [];
let client = null;

const track = (event, props) => {
  if (!key) return;
  if (client) client.capture(event, props);
  else queue.push([event, props]);
};
window.dcentralTrack = track;

const linkKind = (href) => {
  if (href.startsWith('tel:')) return 'tel_clicked';
  if (href.startsWith('mailto:')) return 'mailto_clicked';
  return '';
};

document.addEventListener('click', (event) => {
  const link = event.target.closest?.('a[href^="tel:"], a[href^="mailto:"]');
  if (!link) return;
  const href = link.getAttribute('href') || '';
  const eventName = linkKind(href);
  if (!eventName) return;
  track(eventName, { href: href.split('?')[0] });
}, true);

const euHost = (value) => {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return false;
    const host = url.hostname;
    if (host === 'us.i.posthog.com' || host === 'us.posthog.com' || host === 'app.posthog.com') return false;
    return true;
  } catch {
    return false;
  }
};

if (key) {
  const host = import.meta.env.PUBLIC_POSTHOG_HOST || 'https://eu.i.posthog.com';
  const start = () => {
    if (!euHost(host)) {
      console.warn('[analytics] PostHog-Host ist nicht die EU-Cloud, Tracking bleibt aus.');
      return;
    }
    import('posthog-js/dist/module.slim.js')
      .then(({ default: posthog }) => {
        posthog.init(key, {
          api_host: host,
          persistence: 'memory',
          autocapture: false,
          capture_pageview: true,
          capture_pageleave: false,
          capture_performance: false,
          disable_session_recording: true,
          disable_surveys: true,
          disable_external_dependency_loading: true,
          advanced_disable_flags: true,
          person_profiles: 'never',
          rageclick: false,
          respect_dnt: true,
          mask_personal_data_properties: true,
          mask_all_text: true,
          disable_scroll_properties: true,
          cross_subdomain_cookie: false,
          loaded(instance) {
            client = instance;
            for (const [event, props] of queue) instance.capture(event, props);
            queue.length = 0;
          },
        });
      })
      .catch(() => {});
  };
  if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 2500 });
  else window.addEventListener('load', () => setTimeout(start, 1), { once: true });
}
