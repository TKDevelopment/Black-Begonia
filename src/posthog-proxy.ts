/**
 * First-party reverse proxy for PostHog (spec 014).
 *
 * The Angular SSR runtime serves every path through a Netlify Edge Function
 * (`path: "/*"`), and edge functions run before `_redirects` / netlify.toml rules,
 * so a redirect-based proxy never sees `/ingest/*`. The SSR handler calls this first
 * instead. Keep it dependency-free so it runs in the edge runtime and in unit tests.
 */
export const POSTHOG_PROXY_PREFIX = '/ingest';

const INGEST_ORIGIN = 'https://us.i.posthog.com';
const ASSET_ORIGIN = 'https://us-assets.i.posthog.com';

/** Request headers never forwarded: hop-by-hop, our own cookies, and host. */
const DROPPED_REQUEST_HEADERS = ['host', 'cookie', 'connection', 'content-length'];
/** Response headers dropped: the runtime's fetch already decoded the body. */
const DROPPED_RESPONSE_HEADERS = ['content-encoding', 'content-length', 'transfer-encoding', 'set-cookie'];

/** Maps `/ingest/...` to the PostHog URL, or null for any other path. */
export function posthogUpstreamUrl(url: URL): string | null {
  const { pathname, search } = url;
  if (pathname !== POSTHOG_PROXY_PREFIX && !pathname.startsWith(`${POSTHOG_PROXY_PREFIX}/`)) {
    return null;
  }
  const rest = pathname.slice(POSTHOG_PROXY_PREFIX.length) || '/';
  const origin = rest.startsWith('/static/') ? ASSET_ORIGIN : INGEST_ORIGIN;
  return `${origin}${rest}${search}`;
}

/**
 * Forwards an `/ingest/*` request to PostHog. Returns null when the path is not
 * PostHog's, so the caller carries on with normal rendering.
 */
export async function proxyPostHog(
  request: Request,
  clientIp?: string | null,
  fetchImpl: typeof fetch = fetch,
): Promise<Response | null> {
  const upstream = posthogUpstreamUrl(new URL(request.url));
  if (!upstream) {
    return null;
  }

  const headers = new Headers(request.headers);
  DROPPED_REQUEST_HEADERS.forEach((name) => headers.delete(name));
  if (clientIp) {
    // Same information PostHog receives without a proxy (used for country lookup).
    headers.set('X-Forwarded-For', clientIp);
  }

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  try {
    const response = await fetchImpl(upstream, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: 'manual',
    });
    const responseHeaders = new Headers(response.headers);
    DROPPED_RESPONSE_HEADERS.forEach((name) => responseHeaders.delete(name));
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    });
  } catch {
    // Never fall through to the SSR page: a 502 tells the SDK to retry later.
    return new Response(null, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
