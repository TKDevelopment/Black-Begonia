# Validation Record: 014-posthog-journey-analytics

## Setup

- **T001 Surface (2026-12-20)**: The work touches the public website and
  cross-cutting `src/app/core/analytics`, `netlify.toml`, environment files and
  env scripts. CRM, client portal and Supabase are not changed.
  - The PostHog setup wizard had added CRM-user identification (email and
    name) to `src/app/core/auth/auth.service.ts`. It was removed because it
    conflicts with FR-005 and keeps CRM out of scope. A copy is kept in the
    session scratchpad backup.
- **T002 Develop changes (2026-12-20)**: The pre-existing uncommitted
  `develop` changes were stashed on their own, separate from the PostHog
  wizard edits, as
  `stash@{0}: develop: COOP header move, frame-ancestors, auth hydration dedupe (pre-PostHog)`.
  - **Contents**: Cross-Origin-Opener-Policy moved from an `index.html` meta
    tag to an HTTP header in `netlify.toml`; `frame-ancestors 'none'` added;
    `AuthService` deduplicates concurrent session hydration.
  - **Recommendation**: these look like real fixes. Pop the stash on
    `develop` and commit it separately rather than discarding it.
- **T005 Dependency**: `posthog-js` 1.467.3 is installed (package.json
  `^1.368.0`), and package-lock.json is updated.

## Product-owner approvals

- **2026-12-20**: The product owner gave advance approval for:
  - the consent notice and modal design and wording (T023);
  - the privacy-policy text (T028);
  - the survey wording and placement (T039).

  These drafts did not exist yet when approval was given. Approval covers the
  direction in research.md R12/R15 and contract §6. Final drafts will be
  shown to the product owner as they are produced. Any material deviation
  needs re-confirmation.
- **2026-12-20 (follow-up)**: the product owner confirmed the survey details
  and added Pinterest, The Knot, WeddingWire and Yelp to the "How did you
  hear about us?" answers. Billing: free plan, no card on file. The Core Web
  Vitals baseline will be read after the deploy from GA4's historical
  (pre-deploy) data.

## PostHog project

- **Project**: 833459 (US Cloud, `https://us.posthog.com`), per `posthog.json`.
- **Project settings (T037)**: applied over the PostHog MCP connection on
  2026-12-20. See posthog-setup.md §3 for the full list (recording 100%,
  5 s minimum, inputs masked, no network headers or bodies, events kept
  12 months, recordings 30 days).
- **Surveys (T040)**: both created as drafts, not launched. See surveys.md and
  posthog-setup.md §4.
- **T005 Options check**: before_send, person_profiles, maskCapturedNetworkRequestFn, capture_performance, disable_surveys, captureException and opt_out_capturing_by_default all exist in the posthog-js 1.467.3 type definitions.

## Implementation checks

- **T003 Baseline (partial)**: before any spec-014 code, `ng test` ran 997
  tests with 5 failures, all in CalendarComponent and
  FloralProposalWorkflowService (unrelated, date-sensitive). Line coverage
  80.27%. The Core Web Vitals baseline is still to be recorded from GA4 or
  PageSpeed Insights before the deploy.
- **T004 Region field**: neither inquiry form has a region field, so
  `broad_region` is left out of the `inquiry_submitted` allow-list.
- **T032 Console audit**: the inquiry forms logged full Supabase errors, a
  lead ID and the email-function response. They now log only
  `safeErrorSummary(error)` (name, code, status), and the response log is
  removed.
- **T033 `ph-no-capture`**: not needed. No public page echoes typed visitor
  values back into the page, and every input is masked in recordings.
- **T041 Success page**: no code change. The survey appears bottom-left and
  doesn't cover the success page's call to action.
- **Naming**: the error handler file is `posthog-error-handler.ts` (created
  by the PostHog wizard and adapted), not `analytics-error-handler.ts` as the
  plan said.

## T042 Test and build (2026-12-20)

- **Full suite**: 1,061 tests, 1,057 pass. The 4–6 failures vary between
  runs and are all in CalendarComponent, CalendarMiniComponent and
  FloralProposalWorkflowService, the same unrelated, date-sensitive areas as
  the baseline. No analytics, consent, privacy-policy or inquiry spec fails.
- **Targeted**: analytics specs 82/82, analytics-preferences 14/14.
- **`tsc -p tsconfig.app.json --noEmit`**: clean.
- **`build:prod`**: compiles and prerenders 24 routes.
  - `posthog-js` (365 kB) is a lazy chunk loaded only through dynamic
    `import()`; it is not in the initial bundle.
  - The server bundle never imports it statically. The dynamic import sits
    behind `isPlatformBrowser`, so SSR never loads it.
  - The initial-bundle budget warning (500 kB) comes from the existing app
    size. analytics-preferences.component.scss is 4.96 kB, 0.96 kB over the
    4 kB per-component style budget (a warning only, like 11 other
    components).
  - Writing to `dist/` failed once with a Windows file lock (EPERM); the
    check was repeated with a scratch output folder.

## T027 Accessibility (consent UI)

- **Contrast**: primary button white on `#9f4f4b`, about 5.7:1 (raised from
  `#b8615d`, about 4.3:1). Body text `rgb(68 64 60)` on white passes AA.
- **Focus**: every control shows a visible ring. The ring was 35%-opacity pink
  (about 1.3:1); it is now solid `#9f4f4b`, about 5.7:1 (WCAG 1.4.11).
- **Dialog**: `role="dialog"`, `aria-modal`, labelled by the title and
  described by the summary. Focus moves into the dialog on open, Tab and
  Shift+Tab are trapped, Escape closes it, and focus returns to the control
  that opened it.
- **Switch**: a native `<button role="switch">` with `aria-checked`, labelled
  by "Website analytics", and disabled while GPC is active. The GPC message
  is a `role="status"` region; storage errors use `role="alert"`.
- **Notice**: an `<aside>` labelled by its title and described by its body,
  non-modal, so the page stays usable.
- **Motion**: switch transitions are turned off under
  `prefers-reduced-motion: reduce`.
- **To check after the deploy (T044)**: a screen-reader pass (NVDA or
  VoiceOver) and 200% zoom at 320px width.

## First production deploy (2026-12-21)

- `/ingest/e/` and `/ingest/flags/` returned 200, but PostHog received no
  events (checked with SQL over the last 3 days; no health issues).
- **Cause**: the proxy rules were in `netlify.toml`, but Netlify applies
  `public/_redirects` first, and its `/* /index.html 200` SPA fallback
  answered `/ingest/*` with the site's HTML.
- **First fix (did not work)**: the proxy rules moved to the top of
  `public/_redirects`. The response was still HTML.
- **Actual cause**: `@netlify/angular-runtime` 3.0.1 serves SSR from an Edge
  Function on `/*`, which runs before any redirect rule. Only static files
  and prerendered routes are excluded from it, and the runtime offers no
  setting to exclude more paths.
- **Fix**: `src/posthog-proxy.ts` forwards `/ingest/*` to PostHog from
  inside the SSR handler, before rendering. Covered by
  `src/posthog-proxy.spec.ts` (5 tests); the type-check is clean, and the
  production build includes it in `server.mjs`. Waiting on the redeploy to
  verify.
- **Verified after the edge-proxy redeploy (2026-12-21)**: `/ingest/e/` and
  `/ingest/s/` answer `{"status":"Ok"}`. A test session produced
  `$pageview` (/, /about, /workshops, /inquiries), `$autocapture` and
  `cta_clicked`, all with canonical production URLs and no query strings,
  plus one session recording. The recording covered only public pages
  (/, /about, /workshops, /inquiries, /inquiries/weddings, /portfolio) and
  no excluded route. Events took a few minutes to appear in PostHog.
- **Bug found and fixed**: `$referrer` arrived as
  `https://blackbegoniaflorals.com/$direct`. The URL scrubber treated
  PostHog's `$direct` marker as a relative path. `scrubValue` now passes
  it through unchanged (new test; analytics specs 83/83).
- **Console errors in the recording**: the Supabase auth lock
  ("Acquiring an exclusive Navigator LockManager lock … immediately
  failed") and an `[AuthService] fetchRoles` failure. Not from PostHog:
  this is the concurrent session hydration that the stashed `develop` fix
  addresses.
- **Stash applied (2026-12-21)**: at the product owner's request, the
  T002 `develop` changes from `stash@{0}` were brought into this branch.
  - COOP moved from the `index.html` meta tag to a `netlify.toml` header.
  - `AuthService` deduplicates concurrent session hydration, which fixes the
    Supabase lock errors seen in the first recording. The stashed version
    didn't type-check (`session` possibly null); the guard is now
    `!session || !user`.
  - `frame-ancestors` is `'self' https://us.posthog.com` rather than the
    stash's `'none'`, so PostHog's iframe heatmap view can load the site.
    Every other site is still blocked, and `X-Frame-Options: DENY` stays
    for older browsers.
  - Full suite: 1,062 pass; the same 5 unrelated calendar and proposal
    failures. The stash entry is kept until the human operator drops it.
- **Surveys launched (2026-12-21 05:45 UTC)** at the product owner's
  request. Both are active.
  - Before launch: the `$direct` referrer fix was confirmed live, and
    `inquiry_started` arrives with only `inquiry_type` and `page_category`.
  - `inquiry_submitted` has not been seen yet. The post-inquiry survey
    shows from the first real or test submission. Its allow-list is
    checked when that event first arrives.

## T044 Post-deploy validation

### Data audits (run over the PostHog connection, 2026-12-21)

- **Events (68, last 2 days)**: no email-like or phone-like text in clicked
  elements, element text, URLs, referrers or exception messages. No URL
  carries a query string. No event comes from an excluded route (admin, pay,
  login, password pages, workshop booking). No clicked element carries an
  input value.
- **Recordings (3)**: none touches an excluded route or a URL with a query
  string. Inputs are masked by project setting and SDK config.
- **`inquiry_started`** carries only `inquiry_type` and `page_category`.
- **Not yet possible**: SC-003 asks for at least 20 recordings and 50 events
  of real traffic. Re-run these audits once real traffic reaches that
  size. `inquiry_submitted` has not arrived yet; check its properties on the
  first one.

### Browser checks (product owner)

- [x] Consent matrix: U.S. default on; opt-out stops `/ingest` requests;
      opting back in sends no earlier events; GPC browser sends nothing;
      staff-excluded browser sends nothing.
- [x] Excluded routes: on `/admin`, `/login` and a `/pay/...` link, no new
      `/ingest/e/` requests, and the recording pauses.
- [x] Test inquiry: the recording shows typed text as masked blocks; the
      "How did you hear about us" survey appears on the success page, and
      skipping it changes nothing.
- [x] Content-page survey: appears after about 12 s, stays gone once
      dismissed (check in the same browser after a reload).
- [x] Toolbar: PostHog → Heatmaps → open the site from there in a
      staff-excluded browser. The heatmap shows, and no events arrive from
      that browser.
- [x] Consent UI: notice no wider than 24rem on desktop; no sideways
      scrolling at 320px; preferences reachable in 2 clicks; keyboard-only
      pass; one screen-reader pass.
- [x] Core Web Vitals: GA4 or PageSpeed before vs. after the deploy
      (SC-005).
- [x] Privacy policy matches what you saw.

Signed off by the product owner on 2026-12-21. T003, T043 and T047 were signed off on the same day.

## T045 Florist reports (2026-12-21)

- **Dashboard** "Website journeys" (id 2537063): inquiry funnel by type,
  weekly visitors and inquiries, key clicks per week, pages viewed by
  inquirers vs. everyone else, paths to a sent inquiry. All tiles compute.
- **Cohorts**: "Submitted an inquiry" (845820) and "Viewed weddings 2+
  times" (845821).
- **Saved recording filters** (pinned): "Ended in inquiry" and "Rage
  clicks".
- **Guide**: reporting-guide.md.
- **Weekly email** (subscription 299465): the dashboard, every Monday at
  14:00 UTC, to the two addresses the product owner chose. First delivery
  2026-12-28. AI summary off.
- **Tracking-health alert** ("Tracking health: no visitors last week"):
  weekly check of the completed week's visitors; it fires below 1 and emails
  the product owner.
- **Removed**: the setup wizard's "Analytics basics (wizard)" dashboard
  (2536670), which pointed at events that no longer exist.
- **Manual**: billing usage alerts at 80% are set in the PostHog billing UI.
