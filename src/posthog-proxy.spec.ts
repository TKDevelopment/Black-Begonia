import { posthogUpstreamUrl, proxyPostHog } from './posthog-proxy';

describe('PostHog edge proxy (spec 014)', () => {
  const site = 'https://blackbegoniaflorals.com';

  it('maps /ingest paths to PostHog and keeps the query string', () => {
    expect(posthogUpstreamUrl(new URL(`${site}/ingest/e/?ip=0&ver=1`)))
      .toBe('https://us.i.posthog.com/e/?ip=0&ver=1');
    expect(posthogUpstreamUrl(new URL(`${site}/ingest/flags/?v=4&compression=base64`)))
      .toBe('https://us.i.posthog.com/flags/?v=4&compression=base64');
    expect(posthogUpstreamUrl(new URL(`${site}/ingest/static/array.js`)))
      .toBe('https://us-assets.i.posthog.com/static/array.js');
  });

  it('ignores every other path', () => {
    expect(posthogUpstreamUrl(new URL(`${site}/`))).toBeNull();
    expect(posthogUpstreamUrl(new URL(`${site}/ingestion-guide`))).toBeNull();
    expect(posthogUpstreamUrl(new URL(`${site}/services/weddings`))).toBeNull();
  });

  it('returns null for non-PostHog requests without fetching', async () => {
    const fetchSpy = jasmine.createSpy('fetch');
    const result = await proxyPostHog(new Request(`${site}/about`), null, fetchSpy);
    expect(result).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('forwards method, body and client IP, but not cookies', async () => {
    const fetchSpy = jasmine.createSpy('fetch').and.resolveTo(
      new Response('{"status":"Ok"}', {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Content-Encoding': 'gzip', 'Set-Cookie': 'a=b' },
      }),
    );
    const request = new Request(`${site}/ingest/e/?compression=gzip-js`, {
      method: 'POST',
      headers: { Cookie: 'session=secret', 'Content-Type': 'text/plain' },
      body: 'payload',
    });

    const response = await proxyPostHog(request, '203.0.113.7', fetchSpy);

    const [url, init] = fetchSpy.calls.mostRecent().args as [string, RequestInit];
    const sent = init.headers as Headers;
    expect(url).toBe('https://us.i.posthog.com/e/?compression=gzip-js');
    expect(init.method).toBe('POST');
    expect(new TextDecoder().decode(init.body as ArrayBuffer)).toBe('payload');
    expect(sent.get('cookie')).toBeNull();
    expect(sent.get('x-forwarded-for')).toBe('203.0.113.7');
    expect(response?.status).toBe(200);
    expect(response?.headers.get('content-encoding')).toBeNull();
    expect(response?.headers.get('set-cookie')).toBeNull();
    expect(await response?.text()).toBe('{"status":"Ok"}');
  });

  it('answers 502 instead of falling through when PostHog is unreachable', async () => {
    const fetchSpy = jasmine.createSpy('fetch').and.rejectWith(new TypeError('network'));
    const response = await proxyPostHog(new Request(`${site}/ingest/flags/`), null, fetchSpy);
    expect(response?.status).toBe(502);
  });
});
