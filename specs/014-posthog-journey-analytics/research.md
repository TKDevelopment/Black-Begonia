# Research: PostHog Journey Analytics

**Feature**: [spec.md](./spec.md) · **Date**: 2026-12-20

Each item records a decision, why it was chosen, and the alternatives
considered. PostHog option names refer to `posthog-js` configuration and
PostHog project settings. Pin and verify them against the installed SDK
version during implementation.

## R1. How PostHog is loaded

- **Decision**: Add the `posthog-js` npm package and load it with a dynamic
  `import('posthog-js')`. The import happens only in the browser, only after
  `WebsiteAnalyticsService` has decided that analytics is permitted, and only
  on an eligible route.
- **Rationale**: It stays out of the initial bundle and the SSR/prerender
  output, so there is no Core Web Vitals impact before consent (FR-003,
  FR-011). Nothing is requested before consent. It also gives typed APIs
  for unit-test fakes.
- **Alternatives**: The HTML snippet in `index.html` was rejected because it
  loads before consent. A third-party tag manager was rejected because it
  adds a new dependency and spec 010 deliberately avoided one.

## R2. Integration with the existing consent engine

- **Decision**: Reuse `WebsiteAnalyticsService.evaluatePermission()` as the
  single decision point. Add a `PostHogClientService` that mirrors
  `GoogleAnalyticsClientService` (`enable()`, `disable()`, `send()`, plus
  route and replay hooks). Each provider is enabled independently, so a GA4
  load failure does not block PostHog and the reverse. The existing GA4
  state transitions stay byte-for-byte equivalent.
- **Rationale**: This gives one consent switch (Clarification Q5, FR-002),
  and the regional default, GPC, staff-browser, production-origin and route
  rules are inherited without being duplicated.
- **Alternatives**: A separate PostHog consent flow was rejected because the
  product owner chose a single switch.

## R3. Behavior on excluded routes in a single-page app

- **Decision**: `posthog-js` stays loaded across client-side navigation, so
  exclusion has two layers:
  - **`before_send` hook**: drops every event while the current route is
    ineligible.
  - **On navigation to an excluded route**: call `stopSessionRecording()`
    and suppress surveys. When the visitor returns to an eligible route
    under a permitting consent state, call `startSessionRecording()`.
- **Decision**: On consent withdrawal, call `opt_out_capturing()` and
  `stopSessionRecording()`, and clear PostHog persistence (`reset()`). On a
  later opt-in, call `opt_in_capturing()` with no backfill.
- **Rationale**: Mirrors the existing `NavigationStart` early-disable for
  GA4 and meets FR-001 and the spec's edge case for consent changes
  mid-session.
- **Alternatives**: Reloading the page on route change was rejected as a bad
  experience. Opting out on every excluded route was rejected because it
  would persist an opt-out the visitor never chose.

## R4. Pageviews and URL hygiene

- **Decision**: Set `capture_pageview: false` and send `$pageview` manually
  from `sendPageView()`, using the canonical path from
  `AnalyticsRoutePolicyService`. Keep `capture_pageleave: true`. In
  `before_send`, rewrite `$current_url`, `$pathname`, `$referrer` and
  `$initial_*` URL properties through `AnalyticsSanitizerService`, keeping
  allowed UTM parameters only.
- **Rationale**: Gives the same canonical, query-free URLs as GA4 (FR-004)
  and avoids duplicate pageviews on SPA navigation.
- **Alternatives**: `capture_pageview: 'history_change'` was rejected
  because it bypasses the route classifier and leaks raw URLs.

## R5. Anonymous visitor profiles

- **Decision**: Set `person_profiles: 'always'` and never call `identify()`,
  `alias()` or `setPersonProperties()` with personal data. The profile is
  keyed only to the random distinct ID.
- **Rationale**: Clarification Q3. Retention, lifecycle, stickiness and
  cohorts need person profiles (FR-005, FR-024).
- **Alternatives**: `identified_only` was rejected because those reports
  would not work.

## R6. Inquiry conversion attributes (G2, options 1 and 2)

- **Decision**: Mirror `generate_lead` as the PostHog event
  `inquiry_submitted` with properties `inquiry_type` (`general`,
  `wedding`), `origin_context` (`workshop` when it applies) and campaign
  properties, all passed through the existing sanitizer's allow-list. Add
  `broad_region` (a U.S. state code or `non_us`) **only** if the inquiry form
  already holds a structured state/region field. Otherwise it is omitted.
  An early task in tasks.md checks the form and records which case applies. Free text, dates, budgets and
  contact fields are never allowed.
- **Rationale**: Covers FR-021 and FR-022. Using a PostHog-friendly name
  makes funnels readable to the florist. The same allow-list approach is
  used for GA4.
- **Alternatives**: Reusing the GA4 name `generate_lead` was rejected as
  less clear in PostHog reports. The mapping table in
  [contracts/posthog-analytics.md](./contracts/posthog-analytics.md) records
  both names.

## R7. Session replay privacy

- **Decision**:
  - **SDK**: `session_recording: { maskAllInputs: true, maskTextSelector: undefined }`
    (inputs only, per C1a and not C1b). `maskCapturedNetworkRequestFn` strips
    query strings, and the replay never includes request or response
    headers or bodies.
  - **Project settings**: minimum duration 5s; console log capture on;
    network timing on; no sampling.
  - **Markup**: add `ph-no-capture` to any element that renders personal
    data on public routes, such as an inquiry-success message that echoes a
    name.
- **Console logs**: PostHog does not offer a reliable hook to scrub console
  output inside recordings. The mitigation is an audit of the 26
  `console.*` calls in public components and shared public components:
  none may log personal data or form values. They are replaced with a
  logger that is silent in production for anything that could carry data.
  If the audit can't guarantee this, console capture is turned off. That
  turn-off is an allowed fallback and is recorded in the validation
  record.
- **Rationale**: Covers FR-030 and FR-031 and SC-003.
- **Alternatives**: Masking all on-page text was declined by the product
  owner (C1b).

## R8. First-party reverse proxy (A7)

- **Decision**: Add Netlify proxy rewrites, placed before any catch-all:
  - `/ingest/static/*` → `https://us-assets.i.posthog.com/static/:splat` (status 200)
  - `/ingest/*` → `https://us.i.posthog.com/:splat` (status 200)

  Set `api_host: '/ingest'` and `ui_host: 'https://us.posthog.com'`.
- **Rationale**: Covers FR-013 and FR-014. SDK extensions (the recorder,
  surveys and web-vitals bundles) then load from `'self'`, so the existing
  CSP `script-src 'self'` and `connect-src 'self'` already cover ingestion.
- **Alternatives**: A PostHog-managed proxy needs a subdomain and DNS
  changes. A Netlify Edge Function proxy is unnecessary.

## R9. Heatmaps and the toolbar for staff

- **Problem**: Heatmaps are viewed through the PostHog toolbar on the live
  site, but staff browsers are excluded from analytics, so `posthog-js`
  never loads for them. The uncommitted `netlify.toml` change also adds
  `frame-ancestors 'none'` and `X-Frame-Options: DENY`, which rules out
  PostHog's in-app iframe heatmap view.
- **Decision**: Add a **toolbar-only mode**. When the page loads with
  PostHog's toolbar launch hash (`#__posthog=`) on an eligible route,
  `posthog-js` loads with `opt_out_capturing_by_default: true`, recording
  disabled, surveys disabled and autocapture off, so only the toolbar runs.
  This happens regardless of the staff flag. CSP gains
  `https://us.posthog.com` and `https://us-assets.i.posthog.com` in
  `script-src`, `connect-src` and `style-src`, as the toolbar needs. The
  production domain is added to the PostHog project's authorized URLs.
  Framing stays denied.
- **Rationale**: Covers FR-033. Staff browsing never produces analytics data
  (FR-002), and clickjacking protection is kept.
- **Alternatives**: Relaxing `frame-ancestors` for `us.posthog.com` was
  rejected as a security trade-off it doesn't justify. Using a non-staff
  browser was rejected because it pollutes the data.

## R10. Error tracking

- **Decision**: Add an Angular `ErrorHandler` (there is none today) that
  delegates to the default console behavior and, when PostHog is enabled
  and the route is eligible, calls `posthog.captureException(error)`. Also
  enable SDK exception autocapture for errors outside Angular's zone.
  `before_send` scrubs `$exception_list` messages and values for email,
  phone-number and token patterns.
- **Rationale**: Covers FR-043. Angular otherwise swallows errors before
  `window.onerror` sees them.

## R11. Web Vitals, heatmaps, rage/dead clicks and autocapture

- **Decision**:
  - **SDK**: `autocapture: true`, with element text kept and input values
    never captured (SDK default).
  - **Project settings**: dead clicks, heatmaps, and `capture_performance`
    with `web_vitals: true`.
  - **Project settings**: rage clicks come with autocapture.
- **Rationale**: Covers FR-020 and FR-033 to FR-034, and B7.

## R12. Surveys (D1a, D1b)

- **Decision**: Use PostHog-hosted popover surveys, configured in the
  PostHog UI. The SDK renders them, so no custom component is needed.
  - **D1a**: URL targeting to product-owner-approved pages, shown after a
    delay or on scroll depth, never on `/inquiries*` form pages, with
    "don't show again after dismissal" on.
  - **D1b**: targeted at the inquiry-success route and triggered by the
    `inquiry_submitted` event. Single choice plus "Other".
  - **Appearance**: survey colours and position set to match the site and
    kept clear of the consent notice.
  - **Exclusion**: `disable_surveys` is toggled with route eligibility.
- **Rationale**: Covers FR-040 to FR-042 with the least code.
- **Alternatives**: An API-mode survey with a custom Angular UI gives more
  design control but costs more. It can be revisited if the styling isn't
  acceptable.

## R13. Environment, dev and preview isolation

- **Decision**: Add `posthogProjectKey` (public `phc_` token) to the
  environment through `set-env.cts` from `POSTHOG_PROJECT_KEY`, set only in
  Netlify production context. Enablement requires the same
  `environment.production` plus `ANALYTICS_PRODUCTION_ORIGIN` checks as
  GA4, plus a valid key pattern.
- **Rationale**: Covers FR-008. The project key is a public write-only token,
  not a secret, consistent with the constitution's rule against privileged
  secrets in frontend code.

## R14. Free-plan guardrails

- **Decision**: In PostHog billing, keep the free plan with no card, or set
  per-product billing limits to $0 if a card is ever added. Set usage alerts
  at about 80% for events, recordings, survey responses and exceptions. FR-035
  allows sampling to be turned on in project settings without a new spec.
- **Rationale**: Covers FR-007 and SC-004.

## R15. Consent UI redesign

- **Decision**: Restyle `AnalyticsPreferencesComponent`'s template and SCSS
  only. The component's TypeScript API, outputs and preference logic are
  unchanged (FR-055).
  - **Notice**: a `min(24rem, calc(100vw - 2rem))` card with a short title,
    one-to-two-sentence copy that mentions recordings, a
    primary/secondary button pair, and a "Preferences" text link.
  - **Notice on mobile**: below 640px it becomes an inset bottom sheet
    capped at about 33vh.
  - **Modal**: max width about 30rem (down from 42rem). It has a header with
    a status pill (On/Off) and a single on/off switch (`role="switch"`,
    `aria-checked`) in place of two large buttons. Below that are a short
    "What's measured" list (pages and clicks, session recordings with typed
    text hidden, optional surveys, errors), the GPC banner when active, a
    collapsible or visually muted staff-browser section, and a privacy
    policy link in the footer.
  - **Copy**: generalised from Google-only to cover both providers.
  - **Approval**: a static mockup goes to the product owner before
    implementation.
- **Rationale**: Covers FR-050 to FR-056 and SC-007 to SC-008, keeps the
  brownfield logic untouched, and keeps the existing spec tests valid for
  behavior.
- **Alternatives**: A third-party consent-management platform was rejected
  as heavier than the single-purpose choice needs, which spec 010 also
  concluded.
