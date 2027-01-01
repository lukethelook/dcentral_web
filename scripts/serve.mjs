/**
 * Hostinger start script.
 *
 * Astro's Node static handler answers `trailingSlash: 'always'` with a 301
 * for every path that has no slash — including POST. A 301 drops the body,
 * which would break Keystatic saves and the contact form. This wrapper:
 * - 301s public GET/HEAD pages onto the slashed URL
 * - rewrites /api, /keystatic and /cms onto the slashed path internally
 * - 301/308s the apex host to https://www.dcentral.at
 * - sends the security headers (static files bypass Astro middleware)
 *
 * Autostart of the generated server is disabled so we own the listener.
 */
import { createServer } from 'node:http';

process.env.ASTRO_NODE_AUTOSTART = 'disabled';

const { handler } = await import(new URL('../dist/server/entry.mjs', import.meta.url).href);

const port = Number(process.env.PORT) || 4321;
const host = process.env.HOST || '0.0.0.0';
const APP = /^\/(api|keystatic|cms)(\/|$)/;

const SECURITY_HEADERS = {
  'strict-transport-security': 'max-age=31536000',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'SAMEORIGIN',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  // No script-src: pages use inline scripts, PostHog and the Keystatic admin bundle.
  'content-security-policy': "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; upgrade-insecure-requests",
};

const publicHost = (req) => {
  const raw = req.headers['x-forwarded-host'] || req.headers.host || '';
  return String(raw).split(',')[0].trim().split(':')[0].toLowerCase();
};

const splitUrl = (value) => {
  const q = value.indexOf('?');
  return { path: q >= 0 ? value.slice(0, q) : value, query: q >= 0 ? value.slice(q) : '' };
};

const hasExtension = (path) => /\.[a-z0-9]+$/i.test(path);
const withSlash = (path) => (path.endsWith('/') ? path : `${path}/`);

createServer((req, res) => {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);

  try {
    decodeURI(req.url || '/');
  } catch {
    res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Bad request.');
    return;
  }

  const { path, query } = splitUrl(req.url || '/');
  const siteHost = publicHost(req);
  const method = req.method || 'GET';
  const appPath = APP.test(path);

  if ((path === '/sitemap.xml' || path === '/sitemap.xml/' || path === '/sitemap') && (method === 'GET' || method === 'HEAD')) {
    res.writeHead(301, { location: `/sitemap-index.xml${query}` });
    res.end();
    return;
  }

  if (siteHost === 'dcentral.at') {
    const destPath = !appPath && path !== '/' && !path.endsWith('/') && !hasExtension(path) ? withSlash(path) : path;
    const status = method === 'GET' || method === 'HEAD' ? 301 : 308;
    res.writeHead(status, { location: `https://www.dcentral.at${destPath}${query}` });
    res.end();
    return;
  }

  if (appPath && path !== '/' && !path.endsWith('/') && !hasExtension(path)) {
    if (method === 'GET' || method === 'HEAD') {
      res.writeHead(301, { location: `${withSlash(path)}${query}`, 'x-robots-tag': 'noindex, nofollow' });
      res.end();
      return;
    }
    req.url = `${withSlash(path)}${query}`;
  } else if (!appPath && path !== '/' && !path.endsWith('/') && !hasExtension(path) && (method === 'GET' || method === 'HEAD')) {
    res.writeHead(301, { location: `${withSlash(path)}${query}` });
    res.end();
    return;
  }

  handler(req, res);
}).listen(port, host, () => {
  console.log(`[dcentral] ${host}:${port}`);
});
