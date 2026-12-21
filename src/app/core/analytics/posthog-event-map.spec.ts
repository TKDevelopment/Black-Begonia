import {
  POSTHOG_INQUIRY_ALLOWED_PROPERTIES,
  filterInquiryProperties,
  posthogEventName,
} from './posthog-event-map';

describe('posthog-event-map', () => {
  it('maps the GA4 taxonomy to readable PostHog names', () => {
    expect(posthogEventName('generate_lead')).toBe('inquiry_submitted');
    expect(posthogEventName('inquiry_start')).toBe('inquiry_started');
    expect(posthogEventName('select_content')).toBe('content_selected');
    expect(posthogEventName('phone_click')).toBe('phone_clicked');
    expect(posthogEventName('workshop_booking_confirmed')).toBe('workshop_booking_confirmed');
  });

  it('does not mirror page_view (sent as $pageview) or scroll (covered by heatmaps)', () => {
    expect(posthogEventName('page_view')).toBeNull();
    expect(posthogEventName('scroll')).toBeNull();
  });

  it('never allows identifying properties on the inquiry conversion', () => {
    for (const key of ['email', 'phone', 'firstName', 'lastName', 'name', 'eventDate', 'budget', 'notes', 'broad_region']) {
      expect(POSTHOG_INQUIRY_ALLOWED_PROPERTIES.has(key)).withContext(key).toBeFalse();
    }
  });

  it('keeps SDK and allow-listed properties only', () => {
    expect(filterInquiryProperties({
      $session_id: 's1',
      inquiry_type: 'general',
      origin_context: 'workshop',
      campaign_name: 'spring',
      email: 'jane@example.com',
      phone: '4015551234',
    })).toEqual({
      $session_id: 's1',
      inquiry_type: 'general',
      origin_context: 'workshop',
      campaign_name: 'spring',
    });
  });
});
