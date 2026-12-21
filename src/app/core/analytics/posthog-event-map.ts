import { AnalyticsEventName } from './analytics.models';

/**
 * GA4 taxonomy (spec 010) → PostHog event names (spec 014, contract §3).
 * `page_view` is sent as `$pageview` by the client; `scroll` is not mirrored
 * because PostHog scroll-depth heatmaps cover it.
 */
export const POSTHOG_EVENT_NAMES: Readonly<Partial<Record<AnalyticsEventName, string>>> = {
  inquiry_start: 'inquiry_started',
  generate_lead: 'inquiry_submitted',
  select_content: 'content_selected',
  cta_select: 'cta_clicked',
  phone_click: 'phone_clicked',
  email_click: 'email_clicked',
  social_click: 'social_clicked',
  outbound_click: 'outbound_clicked',
  file_download: 'file_downloaded',
  not_found: 'not_found',
  workshop_select: 'workshop_select',
  workshop_detail_view: 'workshop_detail_view',
  workshop_reservation_start: 'workshop_reservation_start',
  workshop_checkout_start: 'workshop_checkout_start',
  workshop_booking_confirmed: 'workshop_booking_confirmed',
};

export const POSTHOG_INQUIRY_EVENT = 'inquiry_submitted';

/**
 * The only custom properties an inquiry conversion may carry (FR-022). `broad_region`
 * is intentionally absent: the inquiry forms hold no structured state/region field.
 */
export const POSTHOG_INQUIRY_ALLOWED_PROPERTIES: ReadonlySet<string> = new Set([
  'page_category',
  'inquiry_type',
  'origin_context',
  'campaign_source',
  'campaign_medium',
  'campaign_name',
]);

export function posthogEventName(name: AnalyticsEventName): string | null {
  return POSTHOG_EVENT_NAMES[name] ?? null;
}

/**
 * Keeps SDK-generated `$` properties and allow-listed custom properties on the
 * inquiry conversion; drops everything else (names, contact details, dates,
 * budgets, free text, unknown keys).
 */
export function filterInquiryProperties<T extends Record<string, unknown>>(properties: T): Partial<T> {
  const filtered: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(properties)) {
    if (key.startsWith('$') || POSTHOG_INQUIRY_ALLOWED_PROPERTIES.has(key)) {
      filtered[key] = value;
    }
  }
  return filtered as Partial<T>;
}

