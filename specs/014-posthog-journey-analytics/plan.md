# Implementation Plan: PostHog Journey Analytics

**Branch**: `014-posthog-journey-analytics` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/014-posthog-journey-analytics/spec.md`

## Summary

Add PostHog (US Cloud, free plan) next to the existing GA4 integration to give
the florist anonymous journey-to-inquiry analytics, masked session replay,
heatmaps, rage/dead-click detection, Web Vitals, two surveys and front-end
error tracking. Visits from staff-marked browsers produce no data.

**How it works**
- **Loading**: `posthog-js` is lazy-loaded in the browser only after the
  existing spec 010 consent engine (`WebsiteAnalyticsService`) permits
  analytics on an eligible public route. One switch governs both providers.
- **Data protection**: a `before_send` gate drops events on excluded routes
  and canonicalizes URLs. Inquiry conversions carry only allow-listed,
  non-identifying properties. Visitors get anonymous profiles.
- **Routing**: traffic goes through a Netlify first-party proxy (`/ingest`).
  A toolbar-only mode lets staff view heatmaps without being tracked.
- **Consent UI**: the analytics notice and preferences modal are restyled:
  a narrower notice, a cleaner modal with a single switch, and wording
  updated to cover both providers. Consent logic is unchanged.

## Technical Context

**Language/Version**: Angular 19.2 / TypeScript 5.8 (browser + existing SSR
build)

**Primary Dependencies**: `posthog-js`, a new npm dependency loaded with a
dynamic import, at its latest stable version. Existing spec 010 analytics
services, Angular Router/SSR, and Netlify redirects and headers.

**Storage**: Browser local storage and cookies for PostHog, only after
consent. The existing versioned analytics preference is bumped so visitors
are asked again. No Supabase changes.

**Testing**: Karma/Jasmine unit tests for `PostHogClientService` (with the
SDK faked), the `WebsiteAnalyticsService` integration (provider isolation,
consent and route transitions, event mapping, allow-list), the new
`ErrorHandler`, and the redesigned `AnalyticsPreferencesComponent` (states,
switch, focus, Escape). No PostgreSQL tests (no DB changes). Manual
production validation per [quickstart.md](./quickstart.md).

**Target Platform**: Netlify-hosted Angular app at
`https://blackbegoniaflorals.com`, on modern desktop and mobile browsers.

**Project Type**: Brownfield web application; public-website surface only.

**Performance Goals**: Zero PostHog bytes before consent. The SDK and its
extensions load asynchronously after consent. No Core Web Vital leaves
"good" (SC-005; spec 010 FR-054 thresholds).

**Constraints**:
- **Routes**: excluded routes are default-deny.
- **Privacy**: no personal data in events, URLs or exceptions; inputs masked
  in replay; no `identify()`.
- **Cost**: free plan only.
- **Brownfield**: GA4 behavior must stay equivalent; consent logic unchanged.
- **Security**: keep `frame-ancestors 'none'`.
- **Approvals**: product-owner approval of UI mockups, survey copy and
  privacy-policy text.
- **Git**: no agent-run commit or push.

**Scale/Scope**: About 20 public route families, around 12 mirrored custom
events, 2 surveys, 1 dashboard plus cohorts and saved filters, and 1 shared
consent component. Traffic is far below the free allowances.

## Constitution Check

*GATE: Passed before Phase 0; re-checked after Phase 1 design. Result: PASS.*

- **Surface classification**:
  - *Touched*: public website and cross-cutting browser analytics
    infrastructure (`core/analytics`), the shared public consent component,
    privacy-policy content and `netlify.toml`.
  - *Approval*: the product owner authorized it through the spec and feature
    checklist; UI and copy approval is a task gate before release.
- **Brownfield preservation**: these behaviors stay as they are:
  - GA4 events, consent state machine, regional and GPC logic, staff-browser
    flag, and route policy.
  - SEO, sitemap, SSR and prerender.
  - Inquiry validation and persistence.
  - CRM, auth, proposal, workshop and payment flows.

  The `AnalyticsPreferencesComponent` TypeScript API is unchanged; only its
  template, styles and copy change.
- **Supabase security**: No database, RLS, storage, secret or Edge Function
  change. PostHog never receives lead IDs or form values.
- **Schema migration**: Not applicable.
- **Standalone edge functions**: None affected; the proxy is Netlify
  redirects only.
- **Testing plan**:
  - *Unit tests*: the new service and handler, the modified orchestration
    service, and the restyled component. This adds coverage toward the 80%
    target.
  - *Database tests*: none.
  - *Edge Function tests*: none.
- **Frontend boundary plan**: Public website only. The route policy keeps
  admin and client-portal surfaces out, and nothing changes the future
  separation plans.
- **Proposal workflow rule**: Not touched.
- **Security and privacy**:
  - *Credentials*: the PostHog `phc_` key is a public ingestion token, not a
    privileged secret.
  - *Data handling*: emails, names, phone numbers, passcodes, signatures and
    payment records are never captured.
  - *Headers*: CSP is extended minimally and anti-framing headers are kept.
  - *Disclosure*: the preference version bump forces a fresh choice, and the
    privacy policy is updated before activation.
- **Git publication boundary**: The agent will not commit or push. The human
  operator commits. Note: uncommitted `netlify.toml`, `auth.service.ts` and
  `index.html` changes from `develop` are present on this branch.

## Project Structure

### Documentation (this feature)

```text
specs/014-posthog-journey-analytics/
  spec.md
  plan.md
  research.md
  data-model.md
  quickstart.md
  contracts/posthog-analytics.md
  checklists/requirements.md
  checklists/posthog-features.md
  tasks.md                 # next: /speckit-tasks
```

### Source Code (repository root)

```text
src/
  app/
    core/analytics/
      posthog-client.service.ts          # NEW: lazy SDK wrapper, before_send, replay/survey/route control, toolbar-only
      posthog-client.service.spec.ts     # NEW
      posthog-event-map.ts               # NEW: GA4 → PostHog names + inquiry allow-list
      posthog-error-handler.ts           # NEW (wizard, adapted): Angular ErrorHandler → PostHog exceptions
      posthog-error-handler.spec.ts      # NEW
      website-analytics.service.ts       # MODIFIED: drive both providers independently
      website-analytics.service.spec.ts  # MODIFIED
      analytics-preference.service.ts    # MODIFIED: preference version bump only
      analytics-sanitizer.service.ts     # MODIFIED: PostHog URL/exception scrub helpers
    shared/components/public/analytics-preferences/
      analytics-preferences.component.html/.scss   # MODIFIED: redesign + copy
      analytics-preferences.component.spec.ts      # MODIFIED
    components/public/privacy-policy/              # MODIFIED: PostHog disclosure
    components/public/** (console audit)           # MODIFIED as needed: no PII in console
    app.config.ts                                  # MODIFIED: provide ErrorHandler
  environments/                                    # MODIFIED via set-env.cts: posthogProjectKey
set-env.cts, set-env-dev.cts                       # MODIFIED: POSTHOG_PROJECT_KEY
netlify.toml                                       # MODIFIED: /ingest proxy + CSP
package.json                                       # MODIFIED: posthog-js
```

**Structure Decision**: Extend the existing `core/analytics` module with one
provider client and reuse the consent engine, rather than building a parallel
system.

## Phase 0 — Research

Complete: [research.md](./research.md) (R1–R15). No open NEEDS CLARIFICATION
items. One question is deferred to implementation: whether `broad_region` is
available (R6). If not, the property is omitted, and the spec allows that.

## Phase 1 — Design

Complete:
- [data-model.md](./data-model.md): runtime config, events, profile, state
  transitions.
- [contracts/posthog-analytics.md](./contracts/posthog-analytics.md): service
  API, event map, `before_send`, Netlify config, consent UI contract.
- [quickstart.md](./quickstart.md): PostHog setup, Netlify environment,
  validation checklist, florist reports.

## Suggested Delivery Order

1. **Foundation**: SDK wrapper, consent and route integration, proxy, env,
   sanitization, preference version bump.
2. **Journeys**: event mirroring, `inquiry_submitted` allow-list.
3. **Replay, heatmaps and toolbar-only mode**: includes the console audit.
4. **Error handler**.
5. **Consent UI redesign**: mockup approval first.
6. **Privacy policy**.
7. **Surveys**: configured in PostHog after deploy.
8. **Production validation and florist dashboards**.

## Risks

| Risk | Mitigation |
|---|---|
| Console logs in replay carry personal data | Audit and quiet logger; fall back to disabling console capture (R7) |
| Toolbar blocked by CSP or staff exclusion | Toolbar-only mode + CSP allowances (R9) |
| GA4 regression from shared orchestration | Independent provider enablement; existing GA4 specs must pass unchanged |
| Free allowance exceeded | Usage alerts; sampling allowed without new spec (FR-035) |
| Uncommitted `develop` changes mixed into this branch | Human operator separates them before committing |

## Complexity Tracking

No constitution violations to justify.
