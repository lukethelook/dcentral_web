import { defineMiddleware } from 'astro:middleware';

// Fix Keystatic GitHub-OAuth on proxied hosts (Vercel/Netlify): the platform
// proxies requests, so context.request.url carries an internal host and
// Keystatic builds redirect_uri as https://localhost/... → GitHub 404.
// For the OAuth routes we rebuild the URL from x-forwarded-host/-proto so the
// redirect_uri matches the GitHub App's registered callback.
// Workaround for https://github.com/Thinkmill/keystatic/issues/1022
const publicHost = (request: Request) => {
  const raw = request.headers.get('x-forwarded-host') || request.headers.get('host') || '';
  return raw.split(',')[0].trim().split(':')[0].toLowerCase();
};

const privatePath = (pathname: string) => /^\/(keystatic|api|cms)(\/|$)/.test(pathname);

export const onRequest = defineMiddleware(async (context, next) => {
  if (context.isPrerendered) return next();

  const host = publicHost(context.request);
  // Apex and www both reach this app on Hostinger. One host, one canonical.
  if (host === 'dcentral.at') {
    const dest = new URL(context.url.pathname + context.url.search, 'https://www.dcentral.at');
    const status = context.request.method === 'GET' || context.request.method === 'HEAD' ? 301 : 308;
    const redirect = context.redirect(dest.toString(), status);
    if (privatePath(context.url.pathname)) redirect.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return redirect;
  }

  // Preview deployments: open Keystatic on the deployment's own branch, not on `main`
  // (main = the live site, and its content may not match this branch's schema).
  const deployBranch = process.env.VERCEL_GIT_COMMIT_REF;
  if (deployBranch && deployBranch !== 'main' && context.url.pathname.replace(/\/$/, '') === '/keystatic') {
    const redirect = context.redirect(`/keystatic/branch/${encodeURIComponent(deployBranch)}/`);
    redirect.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return redirect;
  }

  const isOAuthRoute =
    context.url.pathname.includes('/github/oauth/') ||
    context.url.pathname.includes('/github/login');

  if (isOAuthRoute) {
    const forwardedHost = context.request.headers.get('x-forwarded-host');
    const forwardedProto = context.request.headers.get('x-forwarded-proto');

    if (forwardedHost && forwardedProto) {
      const correctUrl = new URL(context.url);
      correctUrl.protocol = forwardedProto;
      correctUrl.host = forwardedHost;

      const newRequest = new Request(correctUrl.toString(), {
        method: context.request.method,
        headers: context.request.headers,
        body: context.request.body,
        // @ts-ignore — required when forwarding a body stream
        duplex: 'half',
      });

      Object.defineProperty(context, 'url', { value: correctUrl, writable: false });
      Object.defineProperty(context, 'request', { value: newRequest, writable: false });
    }
  }

  const response = await next();
  if (!privatePath(context.url.pathname)) return response;
  response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  const type = response.headers.get('content-type') || '';
  if (response.status !== 200 || !type.includes('text/html')) return response;
  const html = await response.text();
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  const withMeta = /name=["']robots["']/i.test(html)
    ? html
    : html.replace(/<head([^>]*)>/i, '<head$1><meta name="robots" content="noindex, nofollow">');
  return new Response(withMeta, { status: response.status, headers });
});
