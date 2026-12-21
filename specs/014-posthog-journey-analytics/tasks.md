---

description: "Task list for 014-posthog-journey-analytics"
---

# Tasks: PostHog Journey Analytics

**Input**: Design documents from `/specs/014-posthog-journey-analytics/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md),
[research.md](./research.md), [data-model.md](./data-model.md),
[contracts/posthog-analytics.md](./contracts/posthog-analytics.md),
[quickstart.md](./quickstart.md)

**Tests**: Karma/Jasmine unit tests for every new or changed Angular service,
handler and component. No PostgreSQL tests, because nothing in the database
changes. No Supabase Edge Functions are affected.

**Organization**: Grouped by user story. US1 (journeys, P1) and US4 (consent
and UI redesign, P1) come first, then US2 (replay, heatmaps and errors, P2)
and US3 (surveys, P3).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel; touches different files and has no
  dependency conflict.
- **[Story]**: US1–US4 from spec.md.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm scope, approvals, baseline and dependencies.

- [x] T001 Confirm the affected surface is public website plus cross-cutting `src/app/core/analytics`, `netlify.toml` and env scripts only, with no CRM, client portal or Supabase changes. Record this in specs/014-posthog-journey-analytics/validation.md (new file).
- [x] T002 Confirm the uncommitted `develop` changes (`netlify.toml`, `src/app/core/auth/auth.service.ts`, `src/index.html`) have been separated or acknowledged by the human operator before feature edits to `netlify.toml`. Note the outcome in specs/014-posthog-journey-analytics/validation.md.
- [x] T003 [P] Record the brownfield baseline: run `npm test` and note the existing analytics and consent spec results, plus the current p75 Core Web Vitals from the spec 010 baseline. Write both in specs/014-posthog-journey-analytics/validation.md.
- [x] T004 [P] Check the inquiry forms in src/app/components/public/inquiries/inquiries.component.ts and src/app/components/public/general-inquiries/general-inquiries.component.ts for a structured state/region field. Record in validation.md whether `broad_region` is included or omitted (research R6).
- [x] T005 Install `posthog-js` (latest stable) as a dependency in package.json. Record the pinned version and confirm the config option names used in research.md (`before_send`, `person_profiles`, `session_recording.maskCapturedNetworkRequestFn`, `capture_performance`, `disable_surveys`, `captureException`) exist in that version.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Load PostHog safely behind the existing consent engine. Nothing is
captured yet beyond the gate itself.

**CRITICAL**: No user story work can begin until this phase is complete.

- [x] T006 [P] Add `posthogProjectKey: string` to src/environments/environment.model.ts, with `''` in src/environments/environment.ts and src/environments/environment.dev.ts. Update environment spec files if they assert the shape.
- [x] T007 [P] Write `posthogProjectKey` from `POSTHOG_PROJECT_KEY` (default `''`) in set-env.cts, and add `''` in set-env-dev.cts.
- [x] T008 [P] Add the PostHog constants `POSTHOG_API_HOST = '/ingest'`, `POSTHOG_UI_HOST = 'https://us.posthog.com'` and key pattern `/^phc_[A-Za-z0-9]+$/` in src/app/core/analytics/analytics.models.ts. Bump `ANALYTICS_POLICY_VERSION` there so every visitor is asked again (data-model.md).
- [x] T009 [P] Add the PostHog helpers to src/app/core/analytics/analytics-sanitizer.service.ts: `canonicalizeUrl(url)` (production origin plus path, allowed UTM keys only) and `scrubText(text)` (redacts email, phone and long-token patterns). Add matching unit tests in src/app/core/analytics/analytics-sanitizer.service.spec.ts.
- [x] T010 Create src/app/core/analytics/posthog-client.service.ts implementing the contract §1 API:
  - **Loading**: lazy `import('posthog-js')`; browser-only and never imported during SSR. Every SDK call is wrapped in try/catch.
  - **Init config**: as in data-model.md, including `api_host`, `ui_host`, `person_profiles: 'always'`, `capture_pageview: false`, `capture_pageleave: true`, `autocapture: true` and `maskAllInputs: true`.
  - **`before_send`**: implements contract §4 rules 1–3.
  - **`enable()`**: returns false on failure and never throws.
  - **`disable()`**: calls `opt_out_capturing()`, `stopSessionRecording()` and `reset()`.
  - **`setRouteEligible()`**: toggles the gate, recording and `disable_surveys`.
- [x] T011 Write src/app/core/analytics/posthog-client.service.spec.ts with a faked SDK module. Cover:
  - no import on the server platform;
  - init options;
  - `before_send` dropping events on ineligible routes and canonicalizing URLs;
  - `disable()` call order;
  - re-enable with `opt_in_capturing()` and no backfill;
  - SDK import and init failures resolving to false without throwing.
- [x] T012 Integrate the client into src/app/core/analytics/website-analytics.service.ts (contract §2):
  - **Enablement**: in `evaluatePermission()`, enable GA4 and PostHog independently; `state = 'enabled'` if at least one succeeds.
  - **Disable paths**: mirror every `google.disable()` with `posthog.disable()`.
  - **Exclusion**: `NavigationStart` exclusion calls `posthog.setRouteEligible(false)`, and eligible navigation calls `setRouteEligible(true)`.
  - **Key check**: PostHog is enabled only when `environment.posthogProjectKey` matches the key pattern.
  - **GA4**: behavior otherwise unchanged.
- [x] T013 Extend src/app/core/analytics/website-analytics.service.spec.ts. Cover:
  - GA4 failure does not block PostHog, and the reverse;
  - every consent state (U.S. default, non-U.S. or unknown awaiting opt-in, GPC, saved disabled, staff browser, non-production origin, missing key) yields the same PostHog outcome as GA4;
  - an excluded-route transition pauses PostHog.

  All existing GA4 assertions must keep passing unchanged.
- [x] T014 [P] Add the Netlify `/ingest/static/*` and `/ingest/*` proxy redirects from contract §5 to netlify.toml, ahead of any catch-all.
- [x] T015 [P] Write specs/014-posthog-journey-analytics/posthog-setup.md as the product-owner runbook for quickstart §1 (US region, free plan, billing limits and 80% usage alerts, project settings, authorized URL). Set `POSTHOG_PROJECT_KEY` in the Netlify production context only (human operator).

**Checkpoint**: PostHog loads only with consent on eligible routes, is
proxied, and pauses on excluded routes. GA4 is unchanged.

---

## Phase 3: User Story 1 - See which journeys lead to inquiries (Priority: P1) 🎯 MVP

**Goal**: Pageviews, autocapture and mirrored custom events, including an
anonymous `inquiry_submitted` event with allow-listed properties, so that
path, funnel, cohort and comparison reports work.

**Independent Test**: With consent, browse home → services → portfolio →
inquiry and submit one general and one wedding inquiry. Check the following
in PostHog:
- the paths and funnel show the sequence;
- `inquiry_submitted` carries only `inquiry_type`, `origin_context`, campaign
  properties and `broad_region` (if T004 found a region field);
- `/admin` produces no events.

### Tests for User Story 1

- [x] T016 [P] [US1] Add unit tests in src/app/core/analytics/posthog-event-map.spec.ts covering the GA4 → PostHog name map (contract §3) and the `inquiry_submitted` allow-list. Name, email, phone, date, budget and free-text keys must be dropped.
- [x] T017 [P] [US1] Extend src/app/core/analytics/website-analytics.service.spec.ts:
  - `sendPageView()` also sends a PostHog `$pageview` with the canonical URL and no query or fragment;
  - `trackConfirmedLead()` sends `inquiry_submitted` with allow-listed properties only;
  - workshop milestones and action events are mirrored once.

### Implementation for User Story 1

- [x] T018 [P] [US1] Create src/app/core/analytics/posthog-event-map.ts with the name map and an `inquiry_submitted` property allow-list, plus `broad_region` per T004. Wire it into `before_send` rule 4 in src/app/core/analytics/posthog-client.service.ts.
- [x] T019 [US1] Mirror `sendPageView()`, `track()` and `trackWorkshopOnce()` to PostHog through the event map in src/app/core/analytics/website-analytics.service.ts. Pass `broad_region` from src/app/core/analytics/inquiry-measurement.service.ts only if T004 confirmed a structured field; update src/app/core/analytics/inquiry-measurement.service.spec.ts to match.
- [x] T020 [US1] Confirm UTM and campaign properties reach PostHog using spec 010's convention: send canonical URLs that keep the allowed UTM keys. Add a test case in src/app/core/analytics/posthog-client.service.spec.ts.
- [x] T021 [US1] Verify no public component calls PostHog directly; all capture must go through `WebsiteAnalyticsService`. Check with grep across src/app/components/public and src/app/shared/components/public.

**Checkpoint**: Journey analytics are live once deployed. The MVP can ship
here, together with US4 because of the policy version bump.

---

## Phase 4: User Story 4 - Visitor privacy choices honored, in a cleaner UI (Priority: P1)

**Goal**: Restyle the notice to at most 24rem with a single-switch modal and
wording that covers both providers and mentions recordings. Consent logic is
unchanged, and the privacy policy is updated.

**Independent Test**: Check the following:
- the notice is at most 24rem wide on desktop and has no overflow at 320px;
- the modal opens within 2 clicks, its switch reflects and changes the
  choice, Escape closes it, focus is restored, and a screen reader announces
  the switch state;
- spec 010's consent matrix still passes.

### Tests for User Story 4

- [x] T022 [P] [US4] Update src/app/shared/components/public/analytics-preferences/analytics-preferences.component.spec.ts for the new markup:
  - notice in the U.S. and opt-in variants, with a "Preferences" link that opens the modal;
  - the switch's `role="switch"` and `aria-checked`, and that toggling calls `enable()` / `disable()`;
  - the GPC banner;
  - the secondary staff section;
  - Escape closes the modal and focus is restored.

  Existing behavioral assertions are kept.

### Implementation for User Story 4

- [x] T023 [US4] Produce a static mockup of the redesigned notice (desktop and mobile) and modal following research R15 and contract §6. Store it at specs/014-posthog-journey-analytics/ui-mockup.md (screenshots or an HTML snippet). **Gate**: record product-owner approval of the design and copy in validation.md before T024.
- [x] T024 [US4] Restyle the notice in src/app/shared/components/public/analytics-preferences/analytics-preferences.component.html and .scss:
  - width `min(24rem, calc(100vw - 2rem))`; below 640px, an inset bottom sheet capped at about 33vh;
  - a short title and at most 2 sentences mentioning session recordings;
  - primary and secondary buttons, plus a "Preferences" link.
- [x] T025 [US4] Restyle the modal in the same files:
  - max width about 30rem;
  - header with an On/Off status pill;
  - one on/off switch replacing the two buttons;
  - a "What's measured" list (pages and clicks, session recordings with typed text hidden, optional surveys, errors);
  - the GPC banner, a visually secondary staff-browser section, and a privacy link.

  Keep the component's TypeScript API unchanged (FR-055). Only make template bindings for the switch if strictly necessary, in analytics-preferences.component.ts.
- [x] T026 [US4] Replace the Google-only wording ("Google Signals" and similar) with provider-neutral copy covering GA4 and PostHog in analytics-preferences.component.html, using the approved text from T023.
- [x] T027 [US4] Accessibility pass on the restyled component: AA contrast, visible focus rings, focus trap and restore, a labelled dialog, and reduced-motion respected. Record the results in validation.md.
- [x] T028 [P] [US4] Draft the privacy-policy additions in src/app/components/public/privacy-policy/privacy-policy.component.html:
  - PostHog's role, US hosting, and the first-party `/ingest` proxy;
  - events, anonymous profiles, session recordings with typed text hidden, heatmaps, surveys and errors;
  - retention, the single analytics choice, GPC, and withdrawal.

  **Gate**: record product-owner approval in validation.md, and update the privacy-policy spec if it asserts content.

**Checkpoint**: Consent UI redesigned; the privacy policy matches the planned
behavior.

---

## Phase 5: User Story 2 - Watch real visits and see where people click (Priority: P2)

**Goal**: Masked session replay (5s minimum, console logs, network timing),
heatmaps through toolbar-only mode, rage/dead clicks, Web Vitals and
front-end error tracking.

**Independent Test**: With consent, fill in the inquiry form. The replay
masks inputs and contains no request bodies. A visit under 5s is not kept.
In a staff-marked browser, launching the toolbar from PostHog shows heatmaps
and captures nothing. A thrown test error shows up as a scrubbed
`$exception` linked to the replay.

### Tests for User Story 2

- [x] T029 [P] [US2] Extend src/app/core/analytics/posthog-client.service.spec.ts:
  - `session_recording` options and `maskCapturedNetworkRequestFn` (query stripped, no headers or bodies);
  - `capture_performance.web_vitals`;
  - `enableToolbarOnly()` initializes with capture opted out, recording and surveys disabled, and autocapture off;
  - `before_send` scrubs `$exception` messages.
- [x] T030 [P] [US2] Create src/app/core/analytics/analytics-error-handler.spec.ts. It must show that the handler always delegates to console handling, forwards to `captureException` only when PostHog is active and the route is eligible, and never throws.

### Implementation for User Story 2

- [x] T031 [US2] Add replay and Web Vitals configuration to src/app/core/analytics/posthog-client.service.ts: `maskAllInputs`, `maskCapturedNetworkRequestFn`, `capture_performance: { web_vitals: true }`, and start/stop recording on route eligibility (research R7, R11).
- [x] T032 [US2] Audit the console calls in src/app/components/public/** and src/app/shared/components/public/** (26 at plan time). Remove or replace any call that could log personal data or form values. Record the result in validation.md. If the audit can't guarantee safety, note "disable console capture" for the PostHog settings runbook in posthog-setup.md.
- [x] T033 [P] [US2] Add the `ph-no-capture` class to any public element that renders visitor-entered data back to the page, for example in src/app/components/public/inquiries/inquiry-success/inquiry-success.component.html if it echoes names. Confirm the inquiry forms rely on input masking.
- [x] T034 [US2] Implement toolbar-only mode: in src/app/core/analytics/website-analytics.service.ts, detect `#__posthog=` on an eligible route and call `posthog.enableToolbarOnly(key)` whatever the consent or staff state, with no capture. Add a spec case in website-analytics.service.spec.ts.
- [x] T035 [P] [US2] Extend the CSP in netlify.toml for the toolbar: add `https://us.posthog.com https://us-assets.i.posthog.com` to `script-src`, `connect-src` and `style-src`. Keep `frame-ancestors 'none'` and `X-Frame-Options`.
- [x] T036 [US2] Create src/app/core/analytics/analytics-error-handler.ts, an Angular `ErrorHandler` that calls the default handler and then `PostHogClientService.captureException()`. Register it in src/app/app.config.ts, browser config only, and leave src/app/app.config.server.ts unaffected.
- [x] T037 [US2] Add the PostHog project settings for replay (5s minimum, console logs, network timing, no sampling), heatmaps, dead clicks, Web Vitals and exception autocapture to specs/014-posthog-journey-analytics/posthog-setup.md.

**Checkpoint**: Replay, heatmaps and errors work under the same consent and
route rules.

---

## Phase 6: User Story 3 - Ask visitors quick questions (Priority: P3)

**Goal**: An exit survey ("Were you able to find what you were looking
for?") and a post-inquiry survey ("How did you hear about us?"), both
dismissible and non-blocking.

**Independent Test**: As a consenting visitor, the exit survey appears on an
approved page, and once dismissed it does not return. After an inquiry, the
"how did you hear" question appears, and skipping it leaves the lead
unaffected. Neither survey appears on excluded routes.

### Tests for User Story 3

- [x] T038 [P] [US3] Extend src/app/core/analytics/posthog-client.service.spec.ts: `disable_surveys` is set while the route is ineligible or consent is not active, and cleared on eligible routes.

### Implementation for User Story 3

- [x] T039 [US3] Draft the survey copy and answer options, the target pages and the display conditions (delay or scroll, never on `/inquiries*` form pages, don't show again after dismissal; the post-inquiry survey triggered by `inquiry_submitted` on the success route). Write them in specs/014-posthog-journey-analytics/surveys.md. **Gate**: record product-owner approval in validation.md.
- [x] T040 [US3] Configure both surveys in PostHog according to surveys.md. Match the appearance to the site palette and set a position that doesn't overlap the consent notice. Record the steps in posthog-setup.md.
- [x] T041 [US3] Verify the inquiry-success flow in src/app/components/public/inquiries/inquiry-success/inquiry-success.component.ts needs no code change for survey display, other than an optional container if the survey would otherwise cover the primary call to action. Update the component's spec only if code changes.

**Checkpoint**: Surveys live and non-blocking.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T042 Run `npm test` and `npm run build:prod`. Confirm all analytics and consent specs pass, the SSR build doesn't import `posthog-js` (check the server bundle), and no PostHog code is in the initial browser chunk.
- [X] T043 Verify brownfield preservation:
  - GA4 events are unchanged (compare the network payloads before and after);
  - SEO metadata and the sitemap are unchanged;
  - inquiry submission still persists to the CRM;
  - CRM, auth, workshop and payment routes are unaffected.

  Record the results in validation.md.
- [x] T044 After the production deploy, run the quickstart.md §4 validation: consent matrix, excluded routes, masking review of at least 20 replays and 50 events (SC-003), surveys, toolbar, consent UI sizes (SC-007, SC-008), and Core Web Vitals against the T003 baseline (SC-005). Record everything in validation.md. *(2026-12-21: browser checks signed off by product owner; re-run the masking audit once 20 replays and 50 real events exist.)*
- [x] T045 [P] Create the florist reports per quickstart.md §5 (the "Website journeys" dashboard, inquiry funnel by type, converter comparison, cohorts, saved replay filters, weekly subscription, alerts for the funnel and usage). Add a short florist guide, including the GA4 vs. PostHog source-of-truth split (FR-012) and low-traffic caveats, at specs/014-posthog-journey-analytics/reporting-guide.md. *(2026-12-21: done; 80% billing usage alerts are a manual step in PostHog billing.)*
- [x] T046 [P] Update specs/010-website-analytics/spec.md FR-056 with a note that session replay and heatmaps are superseded for PostHog by spec 014.
- [X] T047 Hand off to the human operator: give a summary of changed files and suggested commit messages. The agent does not commit or push.

---

## Dependencies & Execution Order

- **Setup (T001–T005)** has no dependencies. T002 must finish before any
  `netlify.toml` edit (T014, T035).
- **Foundational (T006–T015)** depends on Setup and blocks every story.
  T010 depends on T008 and T009. T012 depends on T010. T011 and T013
  follow their implementations.
- **US1 (T016–T021)** depends on Foundational.
- **US4 (T022–T028)** depends on Foundational only for the policy version
  bump (T008). T024–T026 are gated by T023 approval. US4 should ship with or
  before the first production activation, because the version bump and
  privacy policy must go live together.
- **US2 (T029–T037)** depends on Foundational. It is independent of US1 but
  usually follows it.
- **US3 (T038–T041)** depends on Foundational. T040 needs a deployed build
  and T039 approval.
- **Polish (T042–T047)** depends on the desired stories. T044 needs the
  production deploy and the `POSTHOG_PROJECT_KEY` set (T015).

## Parallel Execution Examples

- **Foundational**: T006, T007, T008, T009, T014 and T015 together, then
  T010 → T011, then T012 → T013.
- **US1**: T016 and T018 together, then T017 with T019, then T020 and T021.
- **US4**: T022 and T028 while T023 waits for approval, then T024 → T025 →
  T026 → T027.
- **US2**: T029, T030, T033 and T035 together, then T031, T032, T034, T036
  and T037.
- **Across stories**: once Foundational is done, US1 and US4 can proceed in
  parallel (different files).

## Implementation Strategy

1. **MVP release**: Setup + Foundational + US1 + US4. This gives anonymous
   journey analytics with the redesigned consent UI and the updated privacy
   policy, and it can be deployed and validated on its own.
2. **Increment 2**: US2, which adds replay, heatmaps through toolbar-only
   mode, and error tracking. Update the privacy-policy wording if anything
   changed from the T028 draft.
3. **Increment 3**: US3 (surveys), configured mostly in PostHog.
4. **Polish**: production validation, florist reports, documentation.

## Notes

- No Supabase schema, RLS, storage or Edge Function changes, so no migration
  is needed.
- The PostHog `phc_` key is a public ingestion token and goes only in the
  Netlify production context.
- AI agents must not run `git commit` or `git push`.
