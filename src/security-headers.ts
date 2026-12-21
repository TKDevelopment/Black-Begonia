/**
 * Security headers for responses from the SSR edge function.
 *
 * Netlify applies netlify.toml [[headers]] only to files it serves from the
 * CDN (static files and prerendered pages), never to Edge Function responses.
 * Pages rendered on request (galleries, workshop pages, /pay, /admin, 404s)
 * therefore get these headers here, from the same definition netlify.toml is
 * checked against (scripts/check-security-headers.cjs).
 * Dependency-free so it runs in the edge runtime and in unit tests.
 */
import definition from './security-headers.json';

export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  ...definition.headers,
  'Content-Security-Policy': `${definition.contentSecurityPolicy.join('; ')};`,
};

/**
 * Returns the response with every security header it does not already set.
 * A header the handler set itself is kept, so a route can still override one.
 */
export function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(name)) {
      headers.set(name, value);
    }
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
