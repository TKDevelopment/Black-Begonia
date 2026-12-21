import definition from './security-headers.json';
import { SECURITY_HEADERS, withSecurityHeaders } from './security-headers';

describe('SECURITY_HEADERS', () => {
  it('includes every header from the shared definition plus the CSP', () => {
    for (const [name, value] of Object.entries(definition.headers)) {
      expect(SECURITY_HEADERS[name]).withContext(name).toBe(value);
    }
    const csp = SECURITY_HEADERS['Content-Security-Policy'];
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain('https://js.stripe.com');
    expect(csp).toContain("frame-ancestors 'self' https://us.posthog.com");
    expect(csp).not.toMatch(/\n/);
  });

  it('builds a CSP with one directive per entry', () => {
    const directives = SECURITY_HEADERS['Content-Security-Policy']
      .split(';')
      .map(part => part.trim())
      .filter(Boolean);
    expect(directives.length).toBe(definition.contentSecurityPolicy.length);
  });
});

describe('withSecurityHeaders', () => {
  it('adds the security headers to a rendered page and keeps status, body and headers', async () => {
    const page = new Response('<html>not found</html>', {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' },
    });
    const response = withSecurityHeaders(page);

    expect(response.status).toBe(404);
    expect(await response.text()).toBe('<html>not found</html>');
    expect(response.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
    expect(response.headers.get('Cache-Control')).toBe('no-cache');
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      expect(response.headers.get(name)).withContext(name).toBe(value);
    }
  });

  it('adds them to bodiless redirects too', () => {
    const redirect = new Response(null, {
      status: 301,
      headers: { Location: 'https://blackbegoniaflorals.com/portfolio/emily-tim/' },
    });
    const response = withSecurityHeaders(redirect);

    expect(response.status).toBe(301);
    expect(response.headers.get('Location')).toBe('https://blackbegoniaflorals.com/portfolio/emily-tim/');
    expect(response.headers.get('Strict-Transport-Security')).toBe(SECURITY_HEADERS['Strict-Transport-Security']);
  });

  it('keeps a header the handler already set', () => {
    const page = new Response('ok', { headers: { 'X-Robots-Tag': 'noindex' } });
    expect(withSecurityHeaders(page).headers.get('X-Robots-Tag')).toBe('noindex');
  });

  it('works on responses with immutable headers', async () => {
    const immutable = Response.error();
    expect(() => immutable.headers.set('X-Test', '1')).toThrow();
    const page = await fetch('data:text/html,<p>hi</p>');
    const response = withSecurityHeaders(page);
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(await response.text()).toBe('<p>hi</p>');
  });
});
