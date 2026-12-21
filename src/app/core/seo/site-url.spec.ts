import { SITE_ORIGIN, siteUrl } from './site-url';

describe('siteUrl', () => {
  it('returns the origin with a slash for the root', () => {
    expect(siteUrl('/')).toBe(`${SITE_ORIGIN}/`);
    expect(siteUrl('')).toBe(`${SITE_ORIGIN}/`);
    expect(siteUrl()).toBe(`${SITE_ORIGIN}/`);
  });

  it('adds exactly one trailing slash to page paths', () => {
    expect(siteUrl('/about')).toBe('https://blackbegoniaflorals.com/about/');
    expect(siteUrl('/about/')).toBe('https://blackbegoniaflorals.com/about/');
    expect(siteUrl('locations/newport-ri-wedding-florist'))
      .toBe('https://blackbegoniaflorals.com/locations/newport-ri-wedding-florist/');
  });

  it('collapses duplicate slashes', () => {
    expect(siteUrl('//portfolio//emily-tim//')).toBe('https://blackbegoniaflorals.com/portfolio/emily-tim/');
  });

  it('drops query strings and fragments', () => {
    expect(siteUrl('/inquiries?utm_source=instagram')).toBe('https://blackbegoniaflorals.com/inquiries/');
    expect(siteUrl('/about#team')).toBe('https://blackbegoniaflorals.com/about/');
  });
});
