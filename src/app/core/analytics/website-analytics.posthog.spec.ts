import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { AnalyticsPreferenceService } from './analytics-preference.service';
import { AnalyticsRegionService } from './analytics-region.service';
import { AnalyticsScrollService } from './analytics-scroll.service';
import { GoogleAnalyticsClientService } from './google-analytics-client.service';
import { PostHogClientService } from './posthog-client.service';
import { WebsiteAnalyticsService } from './website-analytics.service';

@Component({ standalone: true, template: '' })
class EmptyComponent {}

/** Spec 014: PostHog runs behind the same consent engine as GA4 (FR-002, contract §2). */
describe('WebsiteAnalyticsService + PostHog', () => {
  let service: WebsiteAnalyticsService;
  let router: Router;
  let google: jasmine.SpyObj<GoogleAnalyticsClientService>;
  let posthog: jasmine.SpyObj<PostHogClientService>;
  let preferences: jasmine.SpyObj<AnalyticsPreferenceService>;
  let region: jasmine.SpyObj<AnalyticsRegionService>;
  let changes: Subject<void>;

  const flush = () => new Promise<void>((resolve) => setTimeout(resolve));

  beforeEach(() => {
    changes = new Subject<void>();
    google = jasmine.createSpyObj('GoogleAnalyticsClientService', ['enable', 'disable', 'send']);
    google.enable.and.resolveTo(true);
    posthog = jasmine.createSpyObj('PostHogClientService', [
      'enable', 'disable', 'suspend', 'setRoute', 'pageview', 'capture', 'enableToolbarOnly',
    ]);
    posthog.enable.and.resolveTo(true);
    posthog.enableToolbarOnly.and.resolveTo(true);
    preferences = jasmine.createSpyObj(
      'AnalyticsPreferenceService',
      ['getChoice', 'isInternalBrowser', 'browserGpcEnabled'],
      { changes$: changes.asObservable() },
    );
    preferences.getChoice.and.returnValue(null);
    preferences.isInternalBrowser.and.returnValue(false);
    preferences.browserGpcEnabled.and.returnValue(false);
    region = jasmine.createSpyObj('AnalyticsRegionService', ['resolve']);
    region.resolve.and.resolveTo({ region: 'us', gpc: false, production: true });

    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'about',
            component: EmptyComponent,
            data: { analytics: { eligible: true, pageCategory: 'about' } },
          },
          { path: 'pay/:token', component: EmptyComponent },
          { path: 'admin', component: EmptyComponent },
        ]),
        { provide: AnalyticsPreferenceService, useValue: preferences },
        { provide: AnalyticsRegionService, useValue: region },
        { provide: GoogleAnalyticsClientService, useValue: google },
        { provide: PostHogClientService, useValue: posthog },
        {
          provide: AnalyticsScrollService,
          useValue: jasmine.createSpyObj('AnalyticsScrollService', ['start', 'stop']),
        },
      ],
    });
    service = TestBed.inject(WebsiteAnalyticsService);
    router = TestBed.inject(Router);
    // Simulate the production origin with both providers configured.
    spyOn<any>(service, 'canAttemptMeasurement').and.callFake(
      () => (service as any).currentRoute.eligible,
    );
    spyOn<any>(service, 'googleConfigured').and.returnValue(true);
    spyOn<any>(service, 'posthogConfigured').and.returnValue(true);
  });

  afterEach(() => service.destroy());

  async function visitAbout(): Promise<void> {
    service.init();
    await router.navigateByUrl('/about');
    await flush();
  }

  it('enables PostHog on an eligible route with the canonical URL and sends a pageview', async () => {
    await visitAbout();
    expect(posthog.setRoute).toHaveBeenCalledWith(true, 'https://blackbegoniaflorals.com/about');
    expect(posthog.enable).toHaveBeenCalled();
    expect(service.state).toBe('enabled');
    expect(posthog.pageview).toHaveBeenCalledOnceWith({ page_category: 'about' });
  });

  it('keeps PostHog working when GA4 fails to load', async () => {
    google.enable.and.resolveTo(false);
    await visitAbout();
    expect(service.state).toBe('enabled');
    expect(posthog.pageview).toHaveBeenCalled();
  });

  it('keeps GA4 working when PostHog fails to load', async () => {
    posthog.enable.and.resolveTo(false);
    await visitAbout();
    expect(service.state).toBe('enabled');
    expect(google.send).toHaveBeenCalledWith('page_view', jasmine.any(Object));
  });

  it('fails closed only when both providers fail', async () => {
    google.enable.and.resolveTo(false);
    posthog.enable.and.resolveTo(false);
    await visitAbout();
    expect(service.state).toBe('failed_closed');
  });

  const withdrawn: Array<[string, () => void, string]> = [
    ['staff browser', () => preferences.isInternalBrowser.and.returnValue(true), 'disabled'],
    ['browser GPC', () => preferences.browserGpcEnabled.and.returnValue(true), 'disabled'],
    ['saved opt-out', () => preferences.getChoice.and.returnValue('disabled'), 'disabled'],
    ['GPC from the region check', () => region.resolve.and.resolveTo({ region: 'us', gpc: true, production: true }), 'disabled'],
    ['non-U.S. visitor without opt-in', () => region.resolve.and.resolveTo({ region: 'non_us', gpc: false, production: true }), 'awaiting_opt_in'],
    ['unknown location without opt-in', () => region.resolve.and.resolveTo({ region: 'unknown', gpc: false, production: true }), 'awaiting_opt_in'],
  ];

  for (const [label, arrange, state] of withdrawn) {
    it(`opts PostHog out with GA4 for: ${label}`, async () => {
      arrange();
      await visitAbout();
      expect(service.state).toBe(state as any);
      expect(posthog.enable).not.toHaveBeenCalled();
      expect(posthog.disable).toHaveBeenCalled();
      expect(google.disable).toHaveBeenCalled();
    });
  }

  it('enables PostHog for a non-U.S. visitor who opted in', async () => {
    preferences.getChoice.and.returnValue('enabled');
    region.resolve.and.resolveTo({ region: 'non_us', gpc: false, production: true });
    await visitAbout();
    expect(posthog.enable).toHaveBeenCalled();
  });

  it('suspends (without opting out) when the region lookup fails closed', async () => {
    region.resolve.and.resolveTo(null);
    await visitAbout();
    expect(service.state).toBe('failed_closed');
    expect(posthog.suspend).toHaveBeenCalled();
    expect(posthog.disable).not.toHaveBeenCalled();
  });

  it('opts out when the visitor withdraws consent mid-session', async () => {
    await visitAbout();
    preferences.getChoice.and.returnValue('disabled');
    changes.next();
    await flush();
    expect(posthog.disable).toHaveBeenCalled();
  });

  it('pauses PostHog as soon as navigation heads to an excluded route', async () => {
    await visitAbout();
    posthog.setRoute.calls.reset();
    await router.navigateByUrl('/pay/secure-token');
    expect(posthog.setRoute).toHaveBeenCalledWith(false);
    expect(posthog.disable).not.toHaveBeenCalled();
  });

  it('mirrors events under PostHog names and never mirrors scroll', async () => {
    await visitAbout();
    service.trackConfirmedLead('wedding');
    service.trackAction({ event: 'phone_click', location: 'footer' });
    (service as any).track('scroll', { percent_scrolled: 90 });

    expect(posthog.capture.calls.allArgs()).toEqual([
      ['inquiry_submitted', { page_category: 'about', inquiry_type: 'wedding' }],
      ['phone_clicked', { page_category: 'about', cta_location: 'footer' }],
    ]);
  });

  it('mirrors workshop milestones exactly once', async () => {
    await visitAbout();
    service.trackWorkshopCheckoutStart('stripe', 2);
    service.trackWorkshopCheckoutStart('stripe', 2);
    expect(posthog.capture).toHaveBeenCalledOnceWith('workshop_checkout_start', jasmine.objectContaining({
      provider: 'stripe',
      quantity_band: 'two',
    }));
  });

  it('loads only the toolbar when opened from PostHog with the toolbar hash', async () => {
    (service as any).toolbarRequested = true;
    (service as any).currentRoute = { eligible: true, canonicalPath: '/about', pageCategory: 'about' };
    await (service as any).evaluatePermission(1, true);

    expect(posthog.enableToolbarOnly).toHaveBeenCalled();
    expect(posthog.enable).not.toHaveBeenCalled();
    expect(google.enable).not.toHaveBeenCalled();
    expect(service.state).toBe('disabled');
  });
});
