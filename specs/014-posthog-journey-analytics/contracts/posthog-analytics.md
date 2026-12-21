# Contract: PostHog Analytics Integration

**Feature**: [../spec.md](../spec.md) · **Date**: 2026-12-20

## 1. `PostHogClientService` (new, `src/app/core/analytics/`)

```ts
interface PostHogClient {
  enable(projectKey: string): Promise<boolean>; // lazy import + init; false on failure (never throws)
  disable(): void;                              // opt_out_capturing + stopSessionRecording + reset
  setRouteEligible(eligible: boolean): void;    // before_send gate, replay start/stop, surveys on/off
  pageview(url: string, props: Record<string, string | number>): void;
  send(event: string, props: Record<string, string | number>): void;
  captureException(error: unknown): void;       // no-op unless active + eligible
  enableToolbarOnly(projectKey: string): Promise<void>;
}
```

Rules:
- It is a no-op on the server platform and is never imported during SSR.
- Every method swallows SDK errors (FR-006).
- `send()` accepts only events and properties that `AnalyticsSanitizerService`
  has already sanitized.

## 2. `WebsiteAnalyticsService` changes

- `evaluatePermission()` enables GA4 and PostHog independently once the
  permission is decided, and each provider's failure is isolated.
  `state = 'enabled'` when at least one provider is enabled. GA4 behavior
  is otherwise unchanged.
- Every existing `google.disable()` path also calls `posthog.disable()`. The
  `NavigationStart` early-exclusion calls `posthog.setRouteEligible(false)`.
- `sendPageView()` also sends a PostHog `$pageview` with the same canonical
  URL.
- `track()` and `trackWorkshopOnce()` mirror each event to PostHog using the
  name map in §3.

## 3. Event name map (GA4 → PostHog)

| GA4 | PostHog |
|---|---|
| page_view | $pageview |
| inquiry_start | inquiry_started |
| generate_lead | inquiry_submitted |
| select_content | content_selected |
| cta_select | cta_clicked |
| phone_click / email_click | phone_clicked / email_clicked |
| social_click / outbound_click | social_clicked / outbound_clicked |
| file_download | file_downloaded |
| scroll (90%) | not mirrored (PostHog scroll-depth heatmaps cover it) |
| not_found | not_found |
| workshop_* | same names |

## 4. `before_send` rules (in order)

1. Drop the event if the current route is ineligible or the state is not
   active.
2. Rewrite URL properties (`$current_url`, `$pathname`, `$referrer`,
   `$initial_current_url`, `$initial_referrer`) to the canonical
   origin plus path, keeping only allowed UTM keys.
3. For `$exception`, replace email, phone and long-token patterns in
   messages and values with `[redacted]`.
4. For `inquiry_submitted`, drop any property not in the allow-list.

## 5. Netlify (`netlify.toml`)

```toml
[[redirects]]
  from = "/ingest/static/*"
  to = "https://us-assets.i.posthog.com/static/:splat"
  status = 200
  force = true

[[redirects]]
  from = "/ingest/*"
  to = "https://us.i.posthog.com/:splat"
  status = 200
  force = true
```
CSP additions, for toolbar-only mode: `https://us.posthog.com
https://us-assets.i.posthog.com` in `script-src`, `connect-src` and
`style-src`. Leave `frame-ancestors 'none'` and `X-Frame-Options: DENY`
unchanged.

## 6. Consent UI contract (`AnalyticsPreferencesComponent`)

These inputs, outputs and public methods are unchanged: `enable()`,
`disable()`, `setInternalBrowser()`, `close()`, `open`, `showInitialNotice`,
`requiresOptIn`, `gpcEnabled` and `storageError`.

| Element | Requirement |
|---|---|
| Notice width | `≤ 24rem` desktop; `calc(100vw - 2rem)` below 640px; height ≤ ~33vh mobile |
| Notice content | title, ≤ 2 sentences mentioning recordings, primary + secondary button, "Preferences" link |
| Modal width | `≤ ~30rem` |
| Modal control | single switch (`role="switch"`, `aria-checked`) reflecting `choice` |
| Modal content | status, "What's measured" list (pages & clicks, session recordings with typed text hidden, optional surveys, errors), GPC banner, secondary staff section, privacy link |
| Accessibility | focus trap and restore, Escape closes, labelled dialog, AA contrast, visible focus |
