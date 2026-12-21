/**
 * Server-side SEO rules for the Netlify SSR edge handler (spec 015,
 * contract §§2–3). Dependency-free so it can be unit tested like
 * posthog-proxy.ts.
 */

/** Paths that never get a trailing-slash redirect: private, transactional or non-page endpoints. */
const NO_SLASH_REDIRECT = [
  /^\/ingest(\/|$)/,
  /^\/api(\/|$)/,
  /^\/admin(\/|$)/,
  /^\/pay(\/|$)/,
  /^\/login$/,
  /^\/password-recovery$/,
  /^\/change-password$/,
  /^\/workshop-booking(\/|$)/,
];

/** A last path segment with a dot is a file (sitemap.xml, main.js, photo.jpg). */
const FILE_PATH = /\/[^/]*\.[^/]*$/;

export const NOT_FOUND_MARKER = '<meta name="bb-status" content="404">';

/**
 * 301 to the trailing-slash form for public page paths rendered on request
 * (galleries, workshops, unknown paths). Prerendered pages never reach the
 * edge function: Netlify serves and slash-redirects them itself.
 */
export function trailingSlashRedirect(request: Request): Response | null {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return null;
  }
  const url = new URL(request.url);
  const path = url.pathname;
  if (path === '/' || path.endsWith('/') || FILE_PATH.test(path)) {
    return null;
  }
  if (NO_SLASH_REDIRECT.some(rule => rule.test(path))) {
    return null;
  }
  return new Response(null, {
    status: 301,
    headers: {
      Location: `${url.origin}${path}/${url.search}`,
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

/**
 * Netlify's CommonEngine render always answers 200. When the rendered HTML
 * carries the not-found marker, answer 404 with the same body and headers.
 */
export async function withNotFoundStatus(response: Response): Promise<Response> {
  if (response.status !== 200 || !(response.headers.get('content-type') ?? '').includes('text/html')) {
    return response;
  }
  const html = await response.text();
  return new Response(html, {
    status: html.includes(NOT_FOUND_MARKER) ? 404 : response.status,
    headers: response.headers,
  });
}
