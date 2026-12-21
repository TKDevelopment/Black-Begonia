import { AnalyticsSanitizerService } from './analytics-sanitizer.service';

describe('AnalyticsSanitizerService', () => {
  const service = new AnalyticsSanitizerService();

  it('retains only event-specific parameters and strips query/fragment values', () => {
    expect(
      service.sanitizeEvent('page_view', {
        page_location: 'https://blackbegoniaflorals.com/about?email=a@example.com#token',
        page_category: 'about',
        customer_id: 'secret',
      })
    ).toEqual({
      page_location: 'https://blackbegoniaflorals.com/about',
      page_category: 'about',
    });
  });

  it('rejects external URLs, PII-shaped values, unsafe characters, and excessive values', () => {
    expect(
      service.sanitizeEvent('page_view', {
        page_location: 'https://evil.example/customer',
        page_category: 'about',
      })
    ).toEqual({ page_category: 'about' });
    expect(
      service.sanitizeEvent('cta_select', {
        page_category: 'service',
        cta_location: 'morgan@example.com',
        origin_context: 'x'.repeat(81),
      })
    ).toEqual({ page_category: 'service' });
  });

  it('normalizes only documented UTM keys without retaining the raw URL', () => {
    expect(
      service.campaignFromUrl(
        'https://blackbegoniaflorals.com/?utm_source=Instagram&utm_medium=Social&utm_campaign=Summer Weddings&gclid=secret'
      )
    ).toEqual({
      source: 'instagram',
      medium: 'social',
      campaign: 'summer_weddings',
      content: undefined,
      term: undefined,
    });
  });

  it('reduces external referrers to origin and removes same-origin query values', () => {
    expect(
      service.sanitizeEvent('page_view', {
        page_location: 'https://blackbegoniaflorals.com/about',
        page_referrer: 'https://venue.example/customer/name?email=a@example.com',
      })
    ).toEqual({
      page_location: 'https://blackbegoniaflorals.com/about',
      page_referrer: 'https://venue.example',
    });
  });

  it('allowlists typed low-cardinality workshop milestone parameters', () => {
    expect(service.sanitizeEvent('workshop_select', {
      page_category: 'workshop',
      placement: 'carousel',
      content_category: 'workshop',
      content_id: 'autumn-centerpiece',
      raw_url: '/workshops/autumn-centerpiece?email=customer@example.test',
      booking_reference: 'BBW-SECRET',
    })).toEqual({
      page_category: 'workshop',
      placement: 'carousel',
      content_category: 'workshop',
      content_id: 'autumn-centerpiece',
    });
    expect(service.sanitizeEvent('workshop_checkout_start', {
      page_category: 'workshop_detail',
      content_category: 'workshop',
      provider: 'stripe',
      quantity_band: 'three_plus',
      customer_email: 'customer@example.test',
    })).toEqual({
      page_category: 'workshop_detail',
      content_category: 'workshop',
      provider: 'stripe',
      quantity_band: 'three_plus',
    });
  });

  it('rejects URL, query, fragment, and PII-shaped workshop content identifiers', () => {
    for (const value of [
      '/workshops/autumn-centerpiece',
      'autumn-centerpiece?token=secret',
      'autumn-centerpiece#customer',
      'customer@example.test',
      'x'.repeat(81),
    ]) {
      expect(service.normalizePublicContentId(value)).toBeNull();
    }
    expect(service.normalizePublicContentId(' Autumn-Centerpiece '))
      .toBe('autumn-centerpiece');
  });

  describe('PostHog helpers', () => {
    it('canonicalizes same-site URLs to the production origin and path', () => {
      expect(service.canonicalizeUrl('https://blackbegoniaflorals.com/inquiries?email=a@b.com#form'))
        .toBe('https://blackbegoniaflorals.com/inquiries');
      expect(service.canonicalizeUrl('/portfolio/spring?x=1'))
        .toBe('https://blackbegoniaflorals.com/portfolio/spring');
    });

    it('reduces other sites to their origin and drops unusable values', () => {
      expect(service.canonicalizeUrl('https://www.google.com/search?q=florist')).toBe('https://www.google.com');
      expect(service.canonicalizeUrl('mailto:jane@example.com')).toBeNull();
      expect(service.canonicalizeUrl('')).toBeNull();
      expect(service.canonicalizeUrl(42)).toBeNull();
    });

    it('keeps only the pathname of paths', () => {
      expect(service.canonicalizePath('/about?token=abc#x')).toBe('/about');
      expect(service.canonicalizePath('about')).toBeNull();
    });

    it('redacts emails, phone numbers and long tokens from text', () => {
      expect(service.scrubText('Contact jane.doe+x@example.co.uk or (401) 555-1234'))
        .toBe('Contact [redacted-email] or [redacted-phone]');
      expect(service.scrubText('jwt eyJhbGciOi.eyJzdWIiOiIx.abc123 key ' + 'a'.repeat(40)))
        .toBe('jwt [redacted-token] key [redacted-token]');
      expect(service.scrubText('Cannot read properties of undefined')).toBe('Cannot read properties of undefined');
    });
  });
});
