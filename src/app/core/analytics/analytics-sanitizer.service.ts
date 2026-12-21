import { Injectable } from '@angular/core';
import {
  AnalyticsCampaignContext,
  AnalyticsEventName,
  AnalyticsEventParameters,
  AnalyticsParameterValue,
} from './analytics.models';

const SAFE_VALUE_PATTERN = /^[a-z0-9][a-z0-9_-]*$/;
const MAX_VALUE_LENGTH = 80;
const ANALYTICS_SITE_ORIGIN = 'https://blackbegoniaflorals.com';
const EMAIL_PATTERN = /[\w.%+-]{1,64}@[\w-]{1,63}(?:\.[\w-]{1,63}){1,8}/g;
const PHONE_PATTERN = /(?:\+?\d{1,2}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g;
const TOKEN_PATTERN = /\b(?:eyJ[\w-]+\.[\w-]+\.[\w-]+|[A-Za-z0-9_-]{32,})\b/g;

function globalOrigin(): string | null {
  return typeof window !== 'undefined' ? window.location.origin : null;
}

const EVENT_PARAMETERS: Record<AnalyticsEventName, ReadonlySet<string>> = {
  page_view: new Set([
    'page_location',
    'page_referrer',
    'page_category',
    'content_category',
    'content_id',
    'campaign_source',
    'campaign_medium',
    'campaign_name',
    'campaign_content',
    'campaign_term',
  ]),
  select_content: new Set(['page_category', 'content_category', 'content_id']),
  cta_select: new Set(['page_category', 'cta_location', 'origin_context']),
  inquiry_start: new Set(['page_category', 'inquiry_type', 'origin_context']),
  generate_lead: new Set([
    'page_category',
    'inquiry_type',
    'origin_context',
    'campaign_source',
    'campaign_medium',
    'campaign_name',
  ]),
  phone_click: new Set(['page_category', 'cta_location']),
  email_click: new Set(['page_category', 'cta_location']),
  social_click: new Set(['page_category', 'cta_location', 'social_platform']),
  outbound_click: new Set(['page_category', 'cta_location', 'destination_category']),
  file_download: new Set(['page_category', 'resource_category']),
  scroll: new Set(['page_category', 'percent_scrolled']),
  not_found: new Set(['page_category']),
  workshop_select: new Set([
    'page_category',
    'placement',
    'content_category',
    'content_id',
  ]),
  workshop_detail_view: new Set([
    'page_category',
    'content_category',
    'content_id',
  ]),
  workshop_reservation_start: new Set([
    'page_category',
    'content_category',
    'content_id',
    'quantity_band',
  ]),
  workshop_checkout_start: new Set([
    'page_category',
    'content_category',
    'provider',
    'quantity_band',
  ]),
  workshop_booking_confirmed: new Set([
    'page_category',
    'content_category',
    'content_id',
    'currency',
    'value',
  ]),
};

@Injectable({ providedIn: 'root' })
export class AnalyticsSanitizerService {
  sanitizeEvent(
    name: AnalyticsEventName,
    parameters: AnalyticsEventParameters
  ): AnalyticsEventParameters | null {
    const allowed = EVENT_PARAMETERS[name];
    if (!allowed) {
      return null;
    }

    const sanitized: AnalyticsEventParameters = {};
    for (const [key, value] of Object.entries(parameters)) {
      if (!allowed.has(key)) {
        continue;
      }

      const clean = this.sanitizeValue(key, value);
      if (clean !== null) {
        sanitized[key] = clean;
      }
    }

    return sanitized;
  }

  campaignFromUrl(url: string): AnalyticsCampaignContext {
    try {
      const parsed = new URL(url, 'https://blackbegoniaflorals.com');
      return {
        source: this.sanitizeCampaignValue(parsed.searchParams.get('utm_source')),
        medium: this.sanitizeCampaignValue(parsed.searchParams.get('utm_medium')),
        campaign: this.sanitizeCampaignValue(parsed.searchParams.get('utm_campaign')),
        content: this.sanitizeCampaignValue(parsed.searchParams.get('utm_content')),
        term: this.sanitizeCampaignValue(parsed.searchParams.get('utm_term')),
      };
    } catch {
      return {};
    }
  }

  /**
   * PostHog URL hygiene: same-site URLs become production origin + path (no query,
   * no fragment); other sites are reduced to their origin; anything else is dropped.
   */
  canonicalizeUrl(value: unknown): string | null {
    if (typeof value !== 'string' || value.trim().length === 0) {
      return null;
    }
    try {
      const parsed = new URL(value, ANALYTICS_SITE_ORIGIN);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return null;
      }
      if (parsed.origin === ANALYTICS_SITE_ORIGIN || parsed.origin === globalOrigin()) {
        return `${ANALYTICS_SITE_ORIGIN}${parsed.pathname}`;
      }
      return parsed.origin;
    } catch {
      return null;
    }
  }

  /** PostHog path hygiene: keeps the pathname only. */
  canonicalizePath(value: unknown): string | null {
    if (typeof value !== 'string' || !value.startsWith('/')) {
      return null;
    }
    return value.split(/[?#]/, 1)[0] || '/';
  }

  /** Redacts email addresses, phone numbers and long opaque tokens from free text. */
  scrubText(value: string): string {
    return value
      .replace(EMAIL_PATTERN, '[redacted-email]')
      .replace(PHONE_PATTERN, '[redacted-phone]')
      .replace(TOKEN_PATTERN, '[redacted-token]');
  }

  normalizePublicContentId(value: string): string | null {
    const normalized = value.trim().toLowerCase();
    return normalized.length <= MAX_VALUE_LENGTH
      && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalized)
      ? normalized
      : null;
  }

  private sanitizeCampaignValue(value: string | null): string | undefined {
    if (!value) {
      return undefined;
    }
    const normalized = value.trim().toLowerCase().replace(/\s+/g, '_');
    if (
      normalized.length === 0 ||
      normalized.length > MAX_VALUE_LENGTH ||
      !SAFE_VALUE_PATTERN.test(normalized)
    ) {
      return undefined;
    }
    return normalized;
  }

  private sanitizeValue(key: string, value: AnalyticsParameterValue): AnalyticsParameterValue | null {
    if (typeof value === 'number') {
      return Number.isFinite(value) ? value : null;
    }
    if (typeof value === 'boolean') {
      return value;
    }

    if (key === 'page_location') {
      try {
        const parsed = new URL(value, 'https://blackbegoniaflorals.com');
        if (parsed.origin !== 'https://blackbegoniaflorals.com') {
          return null;
        }
        return `${parsed.origin}${parsed.pathname}`;
      } catch {
        return null;
      }
    }

    if (key === 'page_referrer') {
      try {
        const parsed = new URL(value);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
          return null;
        }
        return parsed.origin === 'https://blackbegoniaflorals.com'
          ? `${parsed.origin}${parsed.pathname}`
          : parsed.origin;
      } catch {
        return null;
      }
    }

    const normalized = key === 'content_id'
      ? this.normalizePublicContentId(value)
      : value.trim().toLowerCase();
    if (normalized === null) {
      return null;
    }
    if (
      normalized.length === 0 ||
      normalized.length > MAX_VALUE_LENGTH ||
      !SAFE_VALUE_PATTERN.test(normalized)
    ) {
      return null;
    }
    return normalized;
  }
}
