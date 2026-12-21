import { isPlatformBrowser } from '@angular/common';
import { Injectable, InjectionToken, PLATFORM_ID, inject } from '@angular/core';
import type { CaptureResult, CapturedNetworkRequest, PostHog, PostHogConfig } from 'posthog-js';
import {
  POSTHOG_API_HOST,
  POSTHOG_PROJECT_KEY_PATTERN,
  POSTHOG_UI_HOST,
} from './analytics.models';
import { AnalyticsSanitizerService } from './analytics-sanitizer.service';
import { POSTHOG_INQUIRY_EVENT, filterInquiryProperties } from './posthog-event-map';

type PostHogProperties = Record<string, unknown>;

/** Loads the posthog-js SDK on demand. Overridable in unit tests. */
export const POSTHOG_SDK_LOADER = new InjectionToken<() => Promise<PostHog>>('POSTHOG_SDK_LOADER', {
  providedIn: 'root',
  factory: () => async () => (await import('posthog-js')).default,
});

type ClientMode = 'none' | 'capture' | 'toolbar';

const URL_PROPERTY = /(url|referrer|href)$/i;
const PATH_PROPERTY = /pathname$/i;
const DIRECT_REFERRER = '$direct';

/**
 * Consent-gated wrapper around posthog-js (spec 014).
 *
 * - Never imported on the server; the SDK is lazy-loaded only after
 *   WebsiteAnalyticsService has decided analytics is permitted.
 * - `before_send` drops every event unless consent is active and the current route
 *   is eligible, and canonicalizes URLs / scrubs exceptions before anything leaves
 *   the browser.
 * - Visitors stay anonymous: `identify()` is never called; profiles are keyed to the
 *   SDK's random distinct id only.
 * - Every method swallows SDK errors: analytics must never affect the website.
 */
@Injectable({ providedIn: 'root' })
export class PostHogClientService {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly loadSdk = inject(POSTHOG_SDK_LOADER);
  private readonly sanitizer = inject(AnalyticsSanitizerService);

  private instance: PostHog | null = null;
  private loading: Promise<PostHog | null> | null = null;
  private mode: ClientMode = 'none';
  private consentActive = false;
  private routeEligible = false;
  private canonicalUrl: string | null = null;

  /** True when events may leave the browser. */
  get capturing(): boolean {
    return this.mode === 'capture' && this.consentActive && this.routeEligible;
  }

  /** Loads (once) and starts capturing. Resolves false on any failure; never throws. */
  async enable(projectKey: string): Promise<boolean> {
    if (!this.browser || this.mode === 'toolbar' || !POSTHOG_PROJECT_KEY_PATTERN.test(projectKey)) {
      return false;
    }
    this.consentActive = true;
    const client = await this.load(projectKey, 'capture');
    if (!client || !this.consentActive) {
      return false;
    }
    try {
      if (client.has_opted_out_capturing()) {
        client.opt_in_capturing({ captureEventName: false });
      }
    } catch {
      return false;
    }
    this.applyCaptureState();
    return true;
  }

  /** Pauses capture without touching stored consent or identity (e.g. region lookup failed). */
  suspend(): void {
    this.consentActive = false;
    this.applyCaptureState();
  }

  /**
   * Consent withdrawn (opt-out, GPC, staff browser): stop, opt out and clear PostHog's
   * storage so nothing persists. A later enable() opts back in with no backfill.
   */
  disable(): void {
    this.consentActive = false;
    this.applyCaptureState();
    if (!this.instance || this.mode !== 'capture') {
      return;
    }
    try {
      this.instance.opt_out_capturing();
      this.instance.reset();
    } catch {
      // Analytics must never affect application behavior.
    }
  }

  /** Called on every navigation; excluded routes pause events, replay and surveys. */
  setRoute(eligible: boolean, canonicalUrl: string | null = null): void {
    this.routeEligible = eligible;
    this.canonicalUrl = eligible ? canonicalUrl : null;
    this.applyCaptureState();
  }

  pageview(properties: PostHogProperties): void {
    if (!this.capturing || !this.canonicalUrl) {
      return;
    }
    this.safely((client) => client.capture('$pageview', { ...properties, $current_url: this.canonicalUrl }));
  }

  capture(event: string, properties: PostHogProperties): void {
    if (!this.capturing) {
      return;
    }
    this.safely((client) => client.capture(event, properties));
  }

  captureException(error: unknown): void {
    if (!this.capturing) {
      return;
    }
    this.safely((client) => client.captureException(error as Error));
  }

  /**
   * Heatmap toolbar for staff: loads the SDK with all capture off so only the toolbar
   * runs. Used when the page is opened from PostHog with a `#__posthog=` hash.
   */
  async enableToolbarOnly(projectKey: string): Promise<boolean> {
    if (!this.browser || this.mode === 'capture' || !POSTHOG_PROJECT_KEY_PATTERN.test(projectKey)) {
      return false;
    }
    return (await this.load(projectKey, 'toolbar')) !== null;
  }

  /** Exposed for unit tests: the before_send pipeline. */
  beforeSend(event: CaptureResult | null): CaptureResult | null {
    if (!event || !this.capturing) {
      return null;
    }
    try {
      event.properties = this.scrubProperties(event.properties ?? {});
      if (event.$set) {
        event.$set = this.scrubProperties(event.$set);
      }
      if (event.$set_once) {
        event.$set_once = this.scrubProperties(event.$set_once);
      }
      if (event.event === '$exception') {
        event.properties = this.scrubException(event.properties);
      }
      if (event.event === POSTHOG_INQUIRY_EVENT) {
        event.properties = filterInquiryProperties(event.properties);
      }
      return event;
    } catch {
      return null;
    }
  }

  /** Exposed for unit tests: replay network entries keep timing only. */
  maskNetworkRequest(request: CapturedNetworkRequest): CapturedNetworkRequest | null {
    const name = this.sanitizer.canonicalizeUrl(request.name);
    if (!name) {
      return null;
    }
    request.name = name;
    request.requestHeaders = undefined;
    request.responseHeaders = undefined;
    request.requestBody = undefined;
    request.responseBody = undefined;
    return request;
  }

  private load(projectKey: string, mode: Exclude<ClientMode, 'none'>): Promise<PostHog | null> {
    if (this.instance) {
      return Promise.resolve(this.mode === mode ? this.instance : null);
    }
    if (this.loading) {
      return this.loading.then((client) => (this.mode === mode ? client : null));
    }
    this.mode = mode;
    this.loading = this.loadSdk()
      .then((posthog) => {
        posthog.init(projectKey, this.config(mode));
        this.instance = posthog;
        return posthog;
      })
      .catch(() => {
        this.mode = 'none';
        return null;
      })
      .finally(() => {
        this.loading = null;
      });
    return this.loading;
  }

  private config(mode: Exclude<ClientMode, 'none'>): Partial<PostHogConfig> {
    const shared: Partial<PostHogConfig> = {
      api_host: POSTHOG_API_HOST,
      ui_host: POSTHOG_UI_HOST,
      defaults: '2025-11-30',
      capture_pageview: false,
      persistence: 'localStorage+cookie',
      opt_out_persistence_by_default: true,
      disable_session_recording: true,
      before_send: (event) => this.beforeSend(event),
    };
    if (mode === 'toolbar') {
      return {
        ...shared,
        opt_out_capturing_by_default: true,
        autocapture: false,
        capture_pageleave: false,
        capture_exceptions: false,
        capture_performance: false,
        capture_dead_clicks: false,
        rageclick: false,
        disable_surveys: true,
        before_send: () => null,
      };
    }
    return {
      ...shared,
      person_profiles: 'always',
      capture_pageleave: true,
      autocapture: true,
      rageclick: true,
      capture_dead_clicks: true,
      enable_heatmaps: true,
      capture_exceptions: true,
      capture_performance: { web_vitals: true, network_timing: true },
      session_recording: {
        maskAllInputs: true,
        maskCapturedNetworkRequestFn: (request) => this.maskNetworkRequest(request),
      },
    };
  }

  /** Starts/stops replay and survey display to match consent + route state. */
  private applyCaptureState(): void {
    if (!this.instance || this.mode !== 'capture') {
      return;
    }
    const on = this.capturing;
    try {
      this.instance.set_config({ disable_surveys_automatic_display: !on });
      if (on) {
        if (!this.instance.sessionRecordingStarted()) {
          this.instance.startSessionRecording();
        }
      } else if (this.instance.sessionRecordingStarted()) {
        this.instance.stopSessionRecording();
      }
    } catch {
      // Analytics must never affect application behavior.
    }
  }

  private scrubProperties(properties: PostHogProperties): PostHogProperties {
    const scrubbed: PostHogProperties = {};
    for (const [key, value] of Object.entries(properties)) {
      const clean = this.scrubValue(key, value);
      if (clean !== null) {
        scrubbed[key] = clean;
      }
    }
    return scrubbed;
  }

  /** Canonicalizes URL and path properties; null drops the property. */
  private scrubValue(key: string, value: unknown): unknown {
    // PostHog's "no referrer" marker is not a URL: canonicalizing it would turn it
    // into a fake same-site path and break direct-traffic attribution.
    if (typeof value !== 'string' || value === DIRECT_REFERRER) {
      return value;
    }
    if (URL_PROPERTY.test(key)) {
      return key === '$current_url' && this.canonicalUrl
        ? this.canonicalUrl
        : this.sanitizer.canonicalizeUrl(value) || null;
    }
    if (PATH_PROPERTY.test(key)) {
      return this.sanitizer.canonicalizePath(value) || null;
    }
    return value;
  }

  private scrubException(properties: PostHogProperties): PostHogProperties {
    const scrub = (value: unknown): unknown => {
      if (typeof value === 'string') {
        return this.sanitizer.scrubText(value);
      }
      if (Array.isArray(value)) {
        return value.map(scrub);
      }
      if (value && typeof value === 'object') {
        return Object.fromEntries(
          Object.entries(value as Record<string, unknown>).map(([key, inner]) => [key, scrub(inner)]),
        );
      }
      return value;
    };
    return {
      ...properties,
      ...(properties['$exception_list'] ? { $exception_list: scrub(properties['$exception_list']) } : {}),
      ...(typeof properties['$exception_message'] === 'string'
        ? { $exception_message: this.sanitizer.scrubText(properties['$exception_message']) }
        : {}),
    };
  }

  private safely(action: (client: PostHog) => unknown): void {
    if (!this.instance) {
      return;
    }
    try {
      action(this.instance);
    } catch {
      // Analytics must never affect application behavior.
    }
  }
}
