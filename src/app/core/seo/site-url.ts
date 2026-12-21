/** Production origin used for canonical, og:url, breadcrumb and structured-data URLs. */
export const SITE_ORIGIN = 'https://blackbegoniaflorals.com';

/**
 * Returns the canonical absolute URL for a site path: production origin, one
 * leading slash, one trailing slash, no query string or fragment (spec 015,
 * contract §1). Netlify serves prerendered pages at `<route>/`, so the slash
 * form is the only address that answers without a redirect.
 */
export function siteUrl(path = '/'): string {
  const withoutSuffix = path.split(/[?#]/, 1)[0] ?? '';
  const segments = withoutSuffix.split('/').filter(segment => segment.length > 0);
  return segments.length ? `${SITE_ORIGIN}/${segments.join('/')}/` : `${SITE_ORIGIN}/`;
}
