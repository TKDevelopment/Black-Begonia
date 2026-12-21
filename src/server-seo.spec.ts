import { NOT_FOUND_MARKER, trailingSlashRedirect, withNotFoundStatus } from './server-seo';

const origin = 'https://blackbegoniaflorals.com';
const get = (path: string, method = 'GET') => new Request(`${origin}${path}`, { method });

describe('trailingSlashRedirect', () => {
  it('301s a gallery path to its slash form, keeping the query string', () => {
    const response = trailingSlashRedirect(get('/portfolio/emily-tim?utm_source=instagram'));
    expect(response?.status).toBe(301);
    expect(response?.headers.get('Location')).toBe(`${origin}/portfolio/emily-tim/?utm_source=instagram`);
  });

  it('redirects HEAD and unknown public paths too', () => {
    expect(trailingSlashRedirect(get('/workshops/spring-series', 'HEAD'))?.status).toBe(301);
    expect(trailingSlashRedirect(get('/this-does-not-exist'))?.status).toBe(301);
  });

  it('leaves slash paths and the root alone', () => {
    expect(trailingSlashRedirect(get('/'))).toBeNull();
    expect(trailingSlashRedirect(get('/portfolio/emily-tim/'))).toBeNull();
  });

  it('leaves files alone', () => {
    for (const path of ['/sitemap.xml', '/robots.txt', '/main-ABC123.js', '/assets/images/a.jpg']) {
      expect(trailingSlashRedirect(get(path))).withContext(path).toBeNull();
    }
  });

  it('leaves private, transactional and endpoint paths alone', () => {
    const paths = [
      '/ingest/e', '/api/analytics-region', '/admin', '/admin/leads', '/pay', '/pay/abc123',
      '/login', '/password-recovery', '/change-password', '/workshop-booking/status',
    ];
    for (const path of paths) {
      expect(trailingSlashRedirect(get(path))).withContext(path).toBeNull();
    }
  });

  it('does not redirect writes', () => {
    expect(trailingSlashRedirect(get('/inquiries', 'POST'))).toBeNull();
  });
});

describe('withNotFoundStatus', () => {
  const html = (body: string) => new Response(`<html><head>${body}</head></html>`, {
    status: 200,
    headers: { 'content-type': 'text/html', 'x-test': 'kept' },
  });

  it('turns a marked page into a 404 with the same body and headers', async () => {
    const response = await withNotFoundStatus(html(NOT_FOUND_MARKER));
    expect(response.status).toBe(404);
    expect(response.headers.get('x-test')).toBe('kept');
    expect(await response.text()).toContain(NOT_FOUND_MARKER);
  });

  it('keeps ordinary pages at 200', async () => {
    const response = await withNotFoundStatus(html('<title>About</title>'));
    expect(response.status).toBe(200);
    expect(await response.text()).toContain('<title>About</title>');
  });

  it('passes non-HTML and non-200 responses through untouched', async () => {
    const json = new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } });
    expect(await withNotFoundStatus(json)).toBe(json);
    const redirect = new Response(null, { status: 302, headers: { 'content-type': 'text/html' } });
    expect(await withNotFoundStatus(redirect)).toBe(redirect);
  });
});
