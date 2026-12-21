import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { CaptureResult, CapturedNetworkRequest, PostHog } from 'posthog-js';
import { POSTHOG_SDK_LOADER, PostHogClientService } from './posthog-client.service';

const KEY = 'phc_testKey123';
const PAGE = 'https://blackbegoniaflorals.com/about';

type FakePostHog = jasmine.SpyObj<PostHog>;

function fakePostHog(): FakePostHog {
  const fake = jasmine.createSpyObj<PostHog>('posthog', [
    'init',
    'has_opted_out_capturing',
    'opt_in_capturing',
    'opt_out_capturing',
    'reset',
    'capture',
    'captureException',
    'set_config',
    'sessionRecordingStarted',
    'startSessionRecording',
    'stopSessionRecording',
  ]);
  let recording = false;
  fake.has_opted_out_capturing.and.returnValue(false);
  fake.sessionRecordingStarted.and.callFake(() => recording);
  fake.startSessionRecording.and.callFake(() => {
    recording = true;
  });
  fake.stopSessionRecording.and.callFake(() => {
    recording = false;
  });
  return fake;
}

function event(name: string, properties: Record<string, unknown>, extra: Partial<CaptureResult> = {}): CaptureResult {
  return { uuid: 'u1', event: name, properties, ...extra } as CaptureResult;
}

describe('PostHogClientService', () => {
  let posthog: FakePostHog;
  let loader: jasmine.Spy<() => Promise<PostHog>>;

  function setup(platform: 'browser' | 'server' = 'browser'): PostHogClientService {
    posthog = fakePostHog();
    loader = jasmine.createSpy('loader').and.resolveTo(posthog);
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: platform },
        { provide: POSTHOG_SDK_LOADER, useValue: loader },
      ],
    });
    return TestBed.inject(PostHogClientService);
  }

  function initConfig(): Record<string, any> {
    return posthog.init.calls.mostRecent().args[1] as Record<string, any>;
  }

  it('never loads the SDK on the server', async () => {
    const client = setup('server');
    expect(await client.enable(KEY)).toBeFalse();
    expect(loader).not.toHaveBeenCalled();
  });

  it('rejects malformed project keys without loading the SDK', async () => {
    const client = setup();
    expect(await client.enable('')).toBeFalse();
    expect(await client.enable('not-a-key')).toBeFalse();
    expect(loader).not.toHaveBeenCalled();
  });

  it('initializes anonymously through the first-party proxy with replay off until permitted', async () => {
    const client = setup();
    expect(await client.enable(KEY)).toBeTrue();
    const config = initConfig();
    expect(posthog.init.calls.mostRecent().args[0]).toBe(KEY);
    expect(config['api_host']).toBe('/ingest');
    expect(config['ui_host']).toBe('https://us.posthog.com');
    expect(config['person_profiles']).toBe('always');
    expect(config['capture_pageview']).toBeFalse();
    expect(config['capture_pageleave']).toBeTrue();
    expect(config['disable_session_recording']).toBeTrue();
    expect(config['opt_out_persistence_by_default']).toBeTrue();
    expect(config['session_recording'].maskAllInputs).toBeTrue();
    expect(config['capture_performance']).toEqual({ web_vitals: true, network_timing: true });
    expect(config['capture_dead_clicks']).toBeTrue();
    expect(config['enable_heatmaps']).toBeTrue();
  });

  it('loads the SDK only once across repeated enables', async () => {
    const client = setup();
    await Promise.all([client.enable(KEY), client.enable(KEY)]);
    await client.enable(KEY);
    expect(loader).toHaveBeenCalledTimes(1);
    expect(posthog.init).toHaveBeenCalledTimes(1);
  });

  it('resolves false without throwing when the SDK cannot load or init', async () => {
    let client = setup();
    loader.and.rejectWith(new Error('blocked'));
    await expectAsync(client.enable(KEY)).toBeResolvedTo(false);

    TestBed.resetTestingModule();
    client = setup();
    posthog.init.and.throwError('init failed');
    await expectAsync(client.enable(KEY)).toBeResolvedTo(false);
  });

  it('starts replay and survey display only when consent is active on an eligible route', async () => {
    const client = setup();
    await client.enable(KEY);
    expect(posthog.startSessionRecording).not.toHaveBeenCalled();
    expect(client.capturing).toBeFalse();

    client.setRoute(true, PAGE);
    expect(client.capturing).toBeTrue();
    expect(posthog.startSessionRecording).toHaveBeenCalledTimes(1);
    expect(posthog.set_config).toHaveBeenCalledWith({ disable_surveys_automatic_display: false });

    client.setRoute(false);
    expect(client.capturing).toBeFalse();
    expect(posthog.stopSessionRecording).toHaveBeenCalledTimes(1);
    expect(posthog.set_config).toHaveBeenCalledWith({ disable_surveys_automatic_display: true });
    expect(posthog.opt_out_capturing).not.toHaveBeenCalled();
    expect(posthog.reset).not.toHaveBeenCalled();
  });

  it('opts out and clears storage when consent is withdrawn, then re-enables without backfill', async () => {
    const client = setup();
    client.setRoute(true, PAGE);
    await client.enable(KEY);

    client.disable();
    expect(posthog.stopSessionRecording).toHaveBeenCalled();
    expect(posthog.opt_out_capturing).toHaveBeenCalled();
    expect(posthog.reset).toHaveBeenCalled();

    client.capture('inquiry_started', { inquiry_type: 'general' });
    expect(posthog.capture).not.toHaveBeenCalled();

    posthog.has_opted_out_capturing.and.returnValue(true);
    expect(await client.enable(KEY)).toBeTrue();
    expect(posthog.opt_in_capturing).toHaveBeenCalledWith({ captureEventName: false });
    expect(posthog.capture).not.toHaveBeenCalled();
  });

  it('suspends without opting out or resetting identity', async () => {
    const client = setup();
    client.setRoute(true, PAGE);
    await client.enable(KEY);
    client.suspend();
    expect(client.capturing).toBeFalse();
    expect(posthog.opt_out_capturing).not.toHaveBeenCalled();
    expect(posthog.reset).not.toHaveBeenCalled();
  });

  it('captures pageviews with the canonical URL and events only while capturing', async () => {
    const client = setup();
    client.pageview({ page_category: 'about' });
    client.capture('content_selected', {});
    client.captureException(new Error('x'));
    expect(posthog.capture).not.toHaveBeenCalled();

    client.setRoute(true, PAGE);
    await client.enable(KEY);
    client.pageview({ page_category: 'about' });
    client.capture('content_selected', { content_category: 'portfolio' });
    client.captureException(new Error('boom'));

    expect(posthog.capture.calls.allArgs()).toEqual([
      ['$pageview', { page_category: 'about', $current_url: PAGE }],
      ['content_selected', { content_category: 'portfolio' }],
    ]);
    expect(posthog.captureException).toHaveBeenCalledTimes(1);
  });

  it('swallows SDK errors from capture calls', async () => {
    const client = setup();
    client.setRoute(true, PAGE);
    await client.enable(KEY);
    posthog.capture.and.throwError('sdk failure');
    expect(() => client.capture('cta_clicked', {})).not.toThrow();
  });

  describe('before_send', () => {
    let client: PostHogClientService;

    beforeEach(async () => {
      client = setup();
      client.setRoute(true, PAGE);
      await client.enable(KEY);
    });

    it('is wired into the SDK config', () => {
      expect(initConfig()['before_send']).toEqual(jasmine.any(Function));
    });

    it('drops every event while the route is excluded or consent is inactive', () => {
      client.setRoute(false);
      expect(client.beforeSend(event('$autocapture', {}))).toBeNull();
      client.setRoute(true, PAGE);
      client.suspend();
      expect(client.beforeSend(event('$autocapture', {}))).toBeNull();
    });

    it('canonicalizes URLs, referrers and paths, including person properties', () => {
      const result = client.beforeSend(event(
        '$pageleave',
        {
          $current_url: 'https://blackbegoniaflorals.com/about?email=a@b.com#top',
          $referrer: 'https://www.google.com/search?q=florist',
          $pathname: '/about?token=abc',
          $prev_pageview_url: 'https://blackbegoniaflorals.com/inquiries?name=Jane',
          $lib: 'web',
        },
        { $set_once: { $initial_current_url: 'https://blackbegoniaflorals.com/?utm_source=ig&x=1' } },
      ))!;

      expect(result.properties['$current_url']).toBe(PAGE);
      expect(result.properties['$referrer']).toBe('https://www.google.com');
      expect(result.properties['$pathname']).toBe('/about');
      expect(result.properties['$prev_pageview_url']).toBe('https://blackbegoniaflorals.com/inquiries');
      expect(result.properties['$lib']).toBe('web');
      expect(result.$set_once!['$initial_current_url']).toBe('https://blackbegoniaflorals.com/');
    });

    it("keeps PostHog's $direct referrer marker instead of turning it into a URL", () => {
      const result = client.beforeSend(event(
        '$pageview',
        { $referrer: '$direct', $referring_domain: '$direct' },
        { $set_once: { $initial_referrer: '$direct' } },
      ))!;

      expect(result.properties['$referrer']).toBe('$direct');
      expect(result.properties['$referring_domain']).toBe('$direct');
      expect(result.$set_once!['$initial_referrer']).toBe('$direct');
    });

    it('keeps only allow-listed properties on the inquiry conversion', () => {
      const result = client.beforeSend(event('inquiry_submitted', {
        inquiry_type: 'wedding',
        page_category: 'inquiry',
        campaign_source: 'instagram',
        email: 'jane@example.com',
        firstName: 'Jane',
        eventDate: '2027-06-01',
        notes: 'free text',
        $lib: 'web',
      }))!;

      expect(result.properties).toEqual({
        inquiry_type: 'wedding',
        page_category: 'inquiry',
        campaign_source: 'instagram',
        $lib: 'web',
      });
    });

    it('scrubs personal data from exceptions', () => {
      const result = client.beforeSend(event('$exception', {
        $exception_message: 'Failed for jane@example.com at 401-555-1234',
        $exception_list: [{ type: 'Error', value: 'lookup jane@example.com failed' }],
      }))!;

      expect(result.properties['$exception_message']).toBe('Failed for [redacted-email] at [redacted-phone]');
      expect((result.properties['$exception_list'] as any[])[0].value).toBe('lookup [redacted-email] failed');
    });

    it('drops the event rather than throwing on malformed input', () => {
      expect(client.beforeSend(null)).toBeNull();
    });
  });

  it('masks replay network entries to timing only', () => {
    const client = setup();
    const masked = client.maskNetworkRequest({
      name: 'https://abc.supabase.co/rest/v1/leads?email=eq.jane@example.com',
      requestBody: '{"email":"jane@example.com"}',
      responseBody: '[]',
      requestHeaders: { authorization: 'Bearer x' },
      responseHeaders: { 'set-cookie': 'y' },
    } as unknown as CapturedNetworkRequest)!;

    expect(masked.name).toBe('https://abc.supabase.co');
    expect(masked.requestBody).toBeUndefined();
    expect(masked.responseBody).toBeUndefined();
    expect(masked.requestHeaders).toBeUndefined();
    expect(masked.responseHeaders).toBeUndefined();
  });

  it('keeps same-site network paths without their query string', () => {
    const client = setup();
    const masked = client.maskNetworkRequest({
      name: '/ingest/e/?ip=1&ver=1',
    } as unknown as CapturedNetworkRequest)!;
    expect(masked.name).toBe('https://blackbegoniaflorals.com/ingest/e/');
  });

  describe('toolbar-only mode', () => {
    it('loads the SDK with every form of capture off and refuses capture mode afterwards', async () => {
      const client = setup();
      expect(await client.enableToolbarOnly(KEY)).toBeTrue();
      const config = initConfig();
      expect(config['opt_out_capturing_by_default']).toBeTrue();
      expect(config['autocapture']).toBeFalse();
      expect(config['disable_surveys']).toBeTrue();
      expect(config['capture_exceptions']).toBeFalse();
      expect(config['disable_session_recording']).toBeTrue();
      expect(config['before_send'](event('$pageview', {}))).toBeNull();

      client.setRoute(true, PAGE);
      expect(await client.enable(KEY)).toBeFalse();
      expect(client.capturing).toBeFalse();
      expect(posthog.startSessionRecording).not.toHaveBeenCalled();
    });

    it('is not available once capture mode has loaded', async () => {
      const client = setup();
      await client.enable(KEY);
      expect(await client.enableToolbarOnly(KEY)).toBeFalse();
    });
  });
});
