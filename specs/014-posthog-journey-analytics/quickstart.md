# Quickstart: PostHog Journey Analytics

**Feature**: [spec.md](./spec.md) · **Date**: 2026-12-20

## 1. PostHog account setup (product owner)

1. Create a PostHog Cloud organization in the **US** region, with project
   "Black Begonia – Production".
2. Billing: stay on the free plan. If a card is ever added, set every
   product's billing limit to $0. Add usage alerts at about 80% for events,
   recordings, survey responses and exceptions.
3. In Project settings:
   - **Autocapture**: on. Also turn on dead-click capture, heatmaps, and Web
     Vitals.
   - **Session replay**: on. Minimum duration 5s, console logs on, network
     timing on (no headers or bodies), sampling 100%, and mask all inputs.
   - **Exception autocapture**: on.
   - **Surveys**: on.
   - **Authorized URLs (toolbar)**: `https://blackbegoniaflorals.com`.
   - **Data retention**: free-plan defaults.
4. Copy the project API key (`phc_…`).

## 2. Netlify

- Production context only: set `POSTHOG_PROJECT_KEY=phc_…`. Do not set it
  for deploy previews or branch deploys.
- Deploy with the new `/ingest` redirects and CSP additions.

## 3. Local development

- Without `POSTHOG_PROJECT_KEY`, or on any origin other than production,
  PostHog never loads. Unit tests use a fake `PostHogClientService`.
- `npm test`: the analytics and consent-component specs must pass.

## 4. Post-deploy validation (record results in `validation.md`)

- **Consent matrix**: repeat spec 010's matrix (U.S. default, non-U.S. opt-in,
  unknown location, GPC, opt-out, opt-in with no backfill, expired, corrupted,
  staff browser). For each case, DevTools → Network shows `/ingest` requests
  only when GA4 would also send.
- **Excluded routes**: navigate to `/admin`, `/pay/*` and login. No `/ingest/e`
  requests are sent and the replay pauses.
- **Masking**: submit a test inquiry, then confirm the replay masks inputs and
  `inquiry_submitted` has only allowed properties. Review at least 20 replays
  and 50 events (SC-003).
- **Surveys**: the exit survey dismisses and stays dismissed. The post-inquiry
  question can be skipped without affecting the lead.
- **Toolbar**: launch the toolbar from PostHog → Heatmaps, in a staff-marked
  browser. Heatmaps render and no events are captured from that browser.
- **Consent UI**: notice width at most 24rem at desktop size, no horizontal
  overflow at 320px, modal reachable in 2 clicks or fewer, keyboard and
  screen-reader pass.
- **Core Web Vitals**: compare against the spec 010 baseline (SC-005).
- **Privacy policy** matches the observed behavior.

## 5. Florist reports to create in PostHog

- **Dashboard "Website journeys"**: a path to `inquiry_submitted`, the
  inquiry funnel (landing → services/portfolio → inquiry form →
  `inquiry_submitted`) broken down by `inquiry_type`, converters vs.
  non-converters, and trends of key clicks.
- **Cohorts**: "Submitted an inquiry", "Viewed weddings 2+ times".
- **Saved replay filters**: "Ended in inquiry", "Rage clicks".
- **Subscriptions**: a weekly email of the dashboard.
