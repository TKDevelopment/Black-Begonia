import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  NavigationEnd,
  NavigationStart,
  Router,
} from '@angular/router';
import { BehaviorSubject, filter, firstValueFrom, Subscription, take } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ANALYTICS_PRODUCTION_ORIGIN,
  POSTHOG_PROJECT_KEY_PATTERN,
  POSTHOG_TOOLBAR_HASH_MARKER,
  AnalyticsAction,
  AnalyticsCampaignContext,
  AnalyticsEventName,
  AnalyticsEventParameters,
  AnalyticsInquiryType,
  AnalyticsOriginContext,
  AnalyticsPageCategory,
  AnalyticsRouteClassification,
  AnalyticsRouteData,
  AnalyticsRuntimeState,
  WorkshopAnalyticsPlacement,
  WorkshopAnalyticsProvider,
  WorkshopAnalyticsQuantityBand,
} from './analytics.models';
import type { WorkshopBookingService } from '../supabase/services/workshop-booking.service';
import { AnalyticsPreferenceService } from './analytics-preference.service';
import { AnalyticsRegionService } from './analytics-region.service';
import { AnalyticsRoutePolicyService } from './analytics-route-policy.service';
import { AnalyticsSanitizerService } from './analytics-sanitizer.service';
import { AnalyticsScrollService } from './analytics-scroll.service';
import { GoogleAnalyticsClientService } from './google-analytics-client.service';
import { PostHogClientService } from './posthog-client.service';
import { posthogEventName } from './posthog-event-map';

@Injectable({ providedIn: 'root' })
export class WebsiteAnalyticsService {
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly preferences = inject(AnalyticsPreferenceService);
  private readonly region = inject(AnalyticsRegionService);
  private readonly routes = inject(AnalyticsRoutePolicyService);
  private readonly sanitizer = inject(AnalyticsSanitizerService);
  private readonly google = inject(GoogleAnalyticsClientService);
  private readonly posthog = inject(PostHogClientService);
  private readonly scroll = inject(AnalyticsScrollService);
  private readonly browser = isPlatformBrowser(this.platformId);
  private subscriptions = new Subscription();
  private initialized = false;
  private decisionGeneration = 0;
  private measuredNavigationId: number | null = null;
  private currentRoute: AnalyticsRouteClassification = {
    eligible: false,
    canonicalPath: null,
    pageCategory: null,
  };
  private previousPage: string | null = null;
  private campaign: AnalyticsCampaignContext = {};
  private readonly workshopMilestones = new Set<string>();
  /** Page opened from PostHog to show heatmaps: load the toolbar only, capture nothing. */
  private toolbarRequested = false;

  private readonly stateSubject = new BehaviorSubject<AnalyticsRuntimeState>('inactive');
  readonly state$ = this.stateSubject.asObservable();
  state: AnalyticsRuntimeState = 'inactive';

  init(): void {
    if (!this.browser || this.initialized) {
      return;
    }
    this.initialized = true;
    this.campaign = this.sanitizer.campaignFromUrl(window.location.href);
    this.toolbarRequested = window.location.hash.includes(POSTHOG_TOOLBAR_HASH_MARKER);

    this.subscriptions.add(
      this.router.events
        .pipe(filter((event): event is NavigationStart | NavigationEnd =>
          event instanceof NavigationStart || event instanceof NavigationEnd
        ))
        .subscribe((event) => {
          if (event instanceof NavigationStart) {
            if (this.routes.isDefinitelyExcluded(event.url)) {
              this.decisionGeneration += 1;
              this.currentRoute = { eligible: false, canonicalPath: null, pageCategory: null };
              this.setState('disabled');
              this.scroll.stop();
              this.google.disable();
              this.posthog.setRoute(false);
            }
            return;
          }
          void this.handleNavigation(event);
        })
    );

    this.subscriptions.add(
      this.preferences.changes$.subscribe(() => {
        if (this.currentRoute.eligible) {
          void this.evaluatePermission(this.router.lastSuccessfulNavigation?.id ?? -1, true);
        }
      })
    );

    queueMicrotask(() => {
      if (this.measuredNavigationId === null && !this.currentRoute.eligible) {
        void this.handleCurrentUrl();
      }
    });
  }

  destroy(): void {
    this.subscriptions.unsubscribe();
    this.scroll.stop();
    this.google.disable();
    this.posthog.suspend();
    this.initialized = false;
    this.setState('inactive');
  }

  trackInquiryStart(type: AnalyticsInquiryType, origin?: AnalyticsOriginContext): void {
    this.track('inquiry_start', {
      inquiry_type: type,
      ...(origin ? { origin_context: origin } : {}),
    });
  }

  trackConfirmedLead(type: AnalyticsInquiryType, origin?: AnalyticsOriginContext): void {
    this.track('generate_lead', {
      inquiry_type: type,
      ...(origin ? { origin_context: origin } : {}),
      ...this.campaignParameters(),
    });
  }

  trackContent(contentCategory: string, contentId?: string): void {
    this.track('select_content', {
      content_category: contentCategory,
      ...(contentId ? { content_id: contentId } : {}),
    });
  }

  trackAction(action: AnalyticsAction): void {
    this.track(action.event, {
      cta_location: action.location,
      ...(action.category ? { destination_category: action.category } : {}),
      ...(action.platform ? { social_platform: action.platform } : {}),
    });
  }

  trackNotFound(): void {
    this.track('not_found', { page_category: 'not_found' });
  }

  trackWorkshopSelection(
    placement: WorkshopAnalyticsPlacement,
    publicContentId: string,
  ): void {
    this.trackWorkshopOnce('workshop_select', {
      placement,
      content_category: 'workshop',
      content_id: publicContentId,
    });
  }

  trackWorkshopDetailView(publicContentId: string): void {
    this.trackWorkshopOnce('workshop_detail_view', {
      content_category: 'workshop',
      content_id: publicContentId,
    });
  }

  trackWorkshopReservationStart(
    publicContentId: string,
    quantity: number,
  ): void {
    this.trackWorkshopOnce('workshop_reservation_start', {
      content_category: 'workshop',
      content_id: publicContentId,
      quantity_band: this.quantityBand(quantity),
    });
  }

  trackWorkshopCheckoutStart(
    provider: WorkshopAnalyticsProvider,
    quantity: number,
  ): void {
    this.trackWorkshopOnce('workshop_checkout_start', {
      content_category: 'workshop',
      provider,
      quantity_band: this.quantityBand(quantity),
    });
  }

  async processPendingWorkshopOutcome(
    bookingService: WorkshopBookingService,
    expectedPublicContentId: string,
  ): Promise<void> {
    if (['resolving', 'loading'].includes(this.state)) {
      await firstValueFrom(this.state$.pipe(
        filter((state) => !['resolving', 'loading'].includes(state)),
        take(1),
      ));
    }
    const normalizedId = this.sanitizer.normalizePublicContentId(
      expectedPublicContentId,
    );
    const permitted = this.state === 'enabled'
      && this.currentRoute.eligible
      && this.currentRoute.pageCategory === 'workshop_detail'
      && this.currentRoute.contentId === normalizedId;
    const outcome = await bookingService.resolvePendingAnalyticsOutcome(
      permitted,
    );
    if (
      !permitted
      || !outcome
      || outcome.publicContentId !== normalizedId
    ) {
      return;
    }
    this.trackWorkshopOnce('workshop_booking_confirmed', {
      content_category: outcome.category,
      content_id: outcome.publicContentId,
      currency: outcome.currency,
      ...(outcome.valueMinor === undefined
        ? {}
        : { value: outcome.valueMinor / 100 }),
    });
  }

  private async handleNavigation(event: NavigationEnd): Promise<void> {
    const data = this.leafAnalyticsData(this.router.routerState.snapshot.root);
    this.currentRoute = this.routes.classify(event.urlAfterRedirects, data);
    this.scroll.stop();

    if (!this.currentRoute.eligible) {
      this.setState('disabled');
      this.google.disable();
      this.posthog.setRoute(false);
      return;
    }

    this.posthog.setRoute(true, this.canonicalUrl());
    await this.evaluatePermission(event.id, true);
  }

  private async evaluatePermission(navigationId: number, sendPageView: boolean): Promise<void> {
    const generation = ++this.decisionGeneration;
    if (!this.canAttemptMeasurement()) {
      this.setState('inactive');
      this.google.disable();
      this.posthog.suspend();
      return;
    }

    if (this.toolbarRequested) {
      // Staff viewing heatmaps: toolbar only, no capture by either provider.
      this.setState('disabled');
      this.google.disable();
      void this.posthog.enableToolbarOnly(environment.posthogProjectKey);
      return;
    }

    if (this.preferences.isInternalBrowser() || this.preferences.browserGpcEnabled()) {
      this.withdraw('disabled');
      return;
    }

    const savedChoice = this.preferences.getChoice();
    if (savedChoice === 'disabled') {
      this.withdraw('disabled');
      return;
    }

    this.setState('resolving');
    const decision = await this.region.resolve();
    if (generation !== this.decisionGeneration) {
      return;
    }
    if (!decision || !decision.production) {
      this.setState('failed_closed');
      this.google.disable();
      this.posthog.suspend();
      return;
    }
    if (decision.gpc) {
      this.withdraw('disabled');
      return;
    }

    const permitted = savedChoice === 'enabled' || decision.region === 'us';
    if (!permitted) {
      this.withdraw('awaiting_opt_in');
      return;
    }

    this.setState('loading');
    // Providers are enabled independently: one failing never blocks the other.
    const [googleEnabled, posthogEnabled] = await Promise.all([
      this.google.enable(environment.ga4MeasurementId),
      this.posthogConfigured() ? this.posthog.enable(environment.posthogProjectKey) : Promise.resolve(false),
    ]);
    if (generation !== this.decisionGeneration) {
      return;
    }
    if (!googleEnabled && !posthogEnabled) {
      this.setState('failed_closed');
      return;
    }
    this.setState('enabled');

    if (sendPageView && this.measuredNavigationId !== navigationId) {
      this.sendPageView();
      this.measuredNavigationId = navigationId;
    }
    this.scroll.start(() => this.track('scroll', { percent_scrolled: 90 }));
  }

  /** Consent is not (or no longer) given: stop GA4 and opt PostHog out. */
  private withdraw(state: Extract<AnalyticsRuntimeState, 'disabled' | 'awaiting_opt_in'>): void {
    this.setState(state);
    this.google.disable();
    this.posthog.disable();
  }

  private track(name: AnalyticsEventName, parameters: AnalyticsEventParameters): void {
    if (this.state !== 'enabled' || !this.currentRoute.eligible) {
      return;
    }
    const sanitized = this.sanitizer.sanitizeEvent(name, {
      page_category: this.currentRoute.pageCategory ?? 'not_found',
      ...parameters,
    });
    if (sanitized) {
      this.google.send(name, sanitized);
      this.mirrorToPostHog(name, sanitized);
    }
  }

  /** Mirrors an already sanitized, consent-gated event to PostHog (contract §3). */
  private mirrorToPostHog(name: AnalyticsEventName, parameters: AnalyticsEventParameters): void {
    const event = posthogEventName(name);
    if (event) {
      this.posthog.capture(event, parameters);
    }
  }

  private trackWorkshopOnce(
    name: Extract<
      AnalyticsEventName,
      | 'workshop_select'
      | 'workshop_detail_view'
      | 'workshop_reservation_start'
      | 'workshop_checkout_start'
      | 'workshop_booking_confirmed'
    >,
    parameters: AnalyticsEventParameters,
  ): void {
    if (this.state !== 'enabled' || !this.currentRoute.eligible) return;
    const sanitized = this.sanitizer.sanitizeEvent(name, {
      page_category: this.currentRoute.pageCategory ?? 'not_found',
      ...parameters,
    });
    if (!sanitized) return;
    const key = `${name}:${JSON.stringify(sanitized)}`;
    if (this.workshopMilestones.has(key)) return;
    this.workshopMilestones.add(key);
    this.google.send(name, sanitized);
    this.mirrorToPostHog(name, sanitized);
  }

  private quantityBand(quantity: number): WorkshopAnalyticsQuantityBand {
    if (quantity <= 1) return 'one';
    if (quantity === 2) return 'two';
    return 'three_plus';
  }

  private sendPageView(): void {
    if (!this.currentRoute.canonicalPath || !this.currentRoute.pageCategory) {
      return;
    }
    const location = `${ANALYTICS_PRODUCTION_ORIGIN}${this.currentRoute.canonicalPath}`;
    const parameters: AnalyticsEventParameters = {
      page_location: location,
      page_category: this.currentRoute.pageCategory,
      ...(this.previousPage
        ? { page_referrer: this.previousPage }
        : document.referrer
          ? { page_referrer: document.referrer }
          : {}),
      ...(this.currentRoute.contentCategory
        ? { content_category: this.currentRoute.contentCategory }
        : {}),
      ...(this.currentRoute.contentId ? { content_id: this.currentRoute.contentId } : {}),
      ...this.campaignParameters(),
    };
    const sanitized = this.sanitizer.sanitizeEvent('page_view', parameters);
    if (sanitized) {
      this.google.send('page_view', sanitized);
      const { page_location: _location, page_referrer: _referrer, ...posthogProperties } = sanitized;
      this.posthog.pageview(posthogProperties);
      this.previousPage = location;
      if (this.currentRoute.pageCategory === 'not_found') {
        this.track('not_found', { page_category: 'not_found' });
      }
    }
  }

  private async handleCurrentUrl(): Promise<void> {
    const data = this.leafAnalyticsData(this.router.routerState.snapshot.root);
    this.currentRoute = this.routes.classify(this.router.url, data);
    if (this.currentRoute.eligible) {
      this.posthog.setRoute(true, this.canonicalUrl());
      await this.evaluatePermission(-1, true);
    }
  }

  private campaignParameters(): AnalyticsEventParameters {
    return {
      ...(this.campaign.source ? { campaign_source: this.campaign.source } : {}),
      ...(this.campaign.medium ? { campaign_medium: this.campaign.medium } : {}),
      ...(this.campaign.campaign ? { campaign_name: this.campaign.campaign } : {}),
      ...(this.campaign.content ? { campaign_content: this.campaign.content } : {}),
      ...(this.campaign.term ? { campaign_term: this.campaign.term } : {}),
    };
  }

  private canAttemptMeasurement(): boolean {
    return (
      this.browser &&
      environment.production === true &&
      window.location.origin === ANALYTICS_PRODUCTION_ORIGIN &&
      (this.googleConfigured() || this.posthogConfigured()) &&
      this.currentRoute.eligible
    );
  }

  private googleConfigured(): boolean {
    return /^G-[A-Z0-9]+$/i.test(environment.ga4MeasurementId);
  }

  private posthogConfigured(): boolean {
    return POSTHOG_PROJECT_KEY_PATTERN.test(environment.posthogProjectKey ?? '');
  }

  private canonicalUrl(): string | null {
    return this.currentRoute.canonicalPath
      ? `${ANALYTICS_PRODUCTION_ORIGIN}${this.currentRoute.canonicalPath}`
      : null;
  }

  private leafAnalyticsData(snapshot: ActivatedRouteSnapshot): AnalyticsRouteData | null {
    let current: ActivatedRouteSnapshot | null = snapshot;
    let found: AnalyticsRouteData | null = null;
    while (current) {
      const value = current.data?.['analytics'] as AnalyticsRouteData | undefined;
      if (value?.eligible) {
        found = value;
      }
      current = current.firstChild;
    }
    return found;
  }

  private setState(state: AnalyticsRuntimeState): void {
    this.state = state;
    this.stateSubject.next(state);
  }
}
