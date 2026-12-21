---

description: "Task list for 015-seo-lead-growth"
---

# Tasks: SEO and Lead Growth

**Input**: Design documents from `specs/015-seo-lead-growth/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md,
contracts/seo-urls.md, quickstart.md, drafts.md (approved copy)

**Tests**: Karma/Jasmine for all changed Angular code. Node specs for
`src/server-seo.ts` and the sitemap script. No PostgreSQL tests (no schema or
RLS change). No Supabase Edge Function is affected, so no Edge Function tests
or smoke checks apply.

**Organization**: Grouped by the spec's user stories. 👤 marks an owner
task done outside the repo; the agent records its outcome.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no unfinished dependency)
- **[Story]**: US1–US4 from spec.md

---

## Phase 1: Setup

**Purpose**: Confirm the baseline before code changes.

- [x] T001 Record the brownfield test baseline in specs/015-seo-lead-growth/validation.md. Run `npx ng test --watch=false --browsers=ChromeHeadless` and `npm run test:sitemap`, and note the 5 known pre-existing failures (CalendarComponent ×2, CalendarMiniComponent ×1, FloralProposalWorkflowService ×2). Approvals and the Search Console baseline are already recorded there.
- [x] T002 [P] Note in specs/015-seo-lead-growth/validation.md that this branch is cut from `014-posthog-journey-analytics` (not yet in `develop`), so the human operator merges 014 first or with 015.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The URL rules every story depends on (research R3, R4).

**CRITICAL**: Complete before story work.

- [x] T003 [P] Create src/app/core/seo/site-url.ts exporting `SITE_ORIGIN = 'https://blackbegoniaflorals.com'` and `siteUrl(path: string): string`. It returns the origin plus a path with a leading slash and exactly one trailing slash, with any query or fragment removed; `siteUrl('/')` and `siteUrl('')` return the origin plus `/`. Add src/app/core/seo/site-url.spec.ts covering root, nested paths, existing slash, double slashes, query and fragment.
- [x] T004 [P] Create src/app/core/seo/trailing-slash-url-serializer.ts: `TrailingSlashUrlSerializer extends DefaultUrlSerializer`. `serialize()` appends `/` to the path of non-root URLs before any `?` or `#`, and never doubles it. `parse()` is inherited. Add src/app/core/seo/trailing-slash-url-serializer.spec.ts covering root, `/about`, nested paths, query strings (`?utm_source=x`), fragments, array-built trees such as `['/workshops', 'series', '2027-04-10', 'reserve']`, and that `parse(serialize(tree))` matches the same routes.
- [x] T005 Register `{ provide: UrlSerializer, useClass: TrailingSlashUrlSerializer }` in src/app/app.config.ts, and confirm src/app/app.config.server.ts merges it. Depends on T004.
- [x] T006 Build the canonical URL with `siteUrl()` in src/app/core/seo/seo-route-listener.service.ts. For unmatched routes (the `**` route, `data.analytics.pageCategory === 'not_found'`), pass `robots: 'noindex,nofollow'` instead of the default, so the listener never re-indexes a not-found page. Update src/app/core/seo/seo-route-listener.service.spec.ts. Depends on T003.

**Checkpoint**: Every link and canonical the app emits ends with `/`.

---

## Phase 3: User Story 1 - Google sees one clean version of every page (Priority: P1) 🎯 MVP

**Goal**: One address per page, a real 404 for missing pages, and a sitemap
with only canonical URLs (A1, A2, A4; contract §§1–3, 6).

**Independent Test**: quickstart §1 build checks and the §2 browser table: a
no-slash gallery URL takes one 301; unknown paths return 404 with noindex;
every sitemap `<loc>` returns 200.

### Tests for User Story 1

- [x] T007 [P] [US1] Create src/server-seo.spec.ts, following the pattern of src/posthog-proxy.spec.ts. Cover `trailingSlashRedirect(request)`:
  - 301 for `/portfolio/emily-tim`, keeping `?utm_source=x`
  - null for: paths already ending in `/`; file paths such as `/sitemap.xml` or `/assets/a.jpg`; `/ingest/*`, `/api/*`, `/admin`, `/admin/x`, `/pay/x`, `/login`, `/password-recovery`, `/change-password`, `/workshop-booking/status`; and POST requests

  Also cover `withNotFoundStatus(response)`: status becomes 404 when the HTML contains `<meta name="bb-status" content="404">`, and stays 200 with an unchanged body otherwise, keeping headers.
- [x] T008 [P] [US1] Extend scripts/generate-sitemap.spec.cjs:
  - every `<loc>` ends with `/`
  - a gallery or workshop fetch failure throws when `SUPABASE_URL` is set, and returns no rows when it is not
  - workshops with `seoStatus: 'noindex'` are excluded

### Implementation for User Story 1

- [x] T009 [US1] Create src/server-seo.ts with `trailingSlashRedirect(request: Request): Response | null` (GET and HEAD only; exclusions from contract §2; 301 to the same origin, path plus `/` and search; `Cache-Control: public, max-age=3600`) and `withNotFoundStatus(response: Response): Promise<Response>`. Depends on T007.
- [x] T010 [US1] Wire src/server.ts in contract §2 order: ingest → `/api/analytics-region` → workshop `seoStatus` redirect → `trailingSlashRedirect` → `withNotFoundStatus(await render(commonEngine))`. Make `resolveWorkshopRedirect` emit its target with a trailing slash so it stays one hop, and update its tests if any assert the target. Depends on T009.
- [x] T011 [US1] In src/app/components/public/not-found/not-found.component.ts, set `robots: noindex,nofollow` through `SeoService` and add the meta tag `bb-status=404` through Angular `Meta` (removed on destroy). Add or update not-found.component.spec.ts.
- [x] T012 [P] [US1] Unknown location slug in src/app/components/public/locations/locations.component.ts (and its .html): render `<app-not-found>` in place instead of `navigateByUrl('/not-found')`. Update locations.component.spec.ts.
- [x] T013 [P] [US1] Unknown or inactive gallery in src/app/components/public/portfolio-detail/portfolio-detail.component.ts (both `router.navigate(['/portfolio'])` paths) and its .html: render `<app-not-found>` in place. Update portfolio-detail.component.spec.ts.
- [x] T014 [P] [US1] Workshop not found in src/app/components/public/workshop-detail/workshop-detail.component.ts: when `notFound()` is true, render `<app-not-found>` so the marker is emitted. Update its spec.
- [x] T015 [US1] Replace every hard-coded page URL (`https://blackbegoniaflorals.com/<page>`, not `/assets/`) with `siteUrl()`: 13 in src/app/core/seo/jsonld.service.ts; the rest in general-inquiries, general-services, locations-hub, locations, portfolio-detail, privacy-policy, wedding-inquiries, wedding-services, workshop-detail, workshop-terms-and-conditions and workshops components under src/app/components/public/. Update specs that assert URLs, e.g. jsonld.service.spec.ts. Verify with `grep -rnE "https://blackbegoniaflorals\.com/[a-z]" src/app --include=*.ts | grep -v assets/ | grep -v spec.ts` returning nothing. Depends on T003.
- [x] T016 [US1] Update scripts/generate-sitemap.cjs per research R8 (slash `<loc>`s for static, location, gallery and workshop routes; throw on fetch failure when `SUPABASE_URL` is set; exclude `seoStatus: 'noindex'` workshops). Depends on T008.
- [x] T017 [US1] Build check (quickstart §1): run `npm run build:prod` to a scratch output path if `dist/` is locked. Confirm `browser/about/index.html` has a slash canonical and slash internal `href`s, and `browser/locations/newport-ri-wedding-florist/index.html` likewise. Record in validation.md.
- [x] T018 [US1] Smoke-check CRM navigation under the new serializer (`ng serve`, sign in, move between dashboard, leads and a lead detail; check the reload and back button). Record in validation.md.
- [x] T019 [US1] 👤 Cloudflare redirect rule (quickstart §5, research R6). The agent may create it over the Cloudflare connection only after the owner approves it in chat. Record the rule and a one-hop check in validation.md.

**Checkpoint**: US1 can ship alone as the MVP.

---

## Phase 4: User Story 2 - A couple searching for a Newport wedding florist finds a convincing page (Priority: P1)

**Goal**: Approved titles, descriptions and town copy, featured galleries with
back-links, and better alt text (B1–B4, C3; drafts 1–4).

**Independent Test**: the Newport page shows the new copy and 3 gallery
cards; Julianne & James links back to "More Newport weddings"; the title
uniqueness test passes.

### Tests for User Story 2

- [x] T020 [P] [US2] Create src/app/core/seo/seo.routes-meta.spec.ts. Across `ROUTE_META` and `LOCATION_PAGES` (metaTitle, metaDescription), titles must be unique and at most 60 characters, and descriptions unique and at most 160 characters.
- [x] T021 [P] [US2] Create src/app/components/public/locations/locations.data.spec.ts:
  - every `featuredGallerySlugs` entry is one of the 10 known gallery slugs (data-model.md)
  - lists have 0–3 entries
  - `locationForGallery()` returns the results listed in data-model.md: Emily & Tim and Kaeli & Chuck → Westerly; Lindsay & Matt → Watch Hill; Julianne & James, Nate & Kirsten and Marie & Brandon → Newport; Melanie & Robert → Bristol; Virginia & Eddy and the MA galleries → null

### Implementation for User Story 2

- [x] T022 [US2] Apply Draft 1 in src/app/core/seo/seo.routes-meta.ts: `services/weddings`, `services/general`, `locations`, `workshops` and `inquiries`. Remove the orphan `services` entry. Add `routeMeta(path)` to that file.
- [x] T023 [US2] Make the components that set their own title use `routeMeta()` instead of hard-coded strings: src/app/components/public/wedding-services, general-services, locations-hub and workshops components. Currently Wedding Services sets "Wedding Florist Services | Black Begonia Florals", which differs from `ROUTE_META`. Update their specs. Depends on T022.
- [x] T024 [US2] In src/app/components/public/locations/locations.data.ts:
  - add `featuredGallerySlugs: string[]` and `featuredLabel?: 'Recent weddings' | 'Nearby South County weddings' | 'Nearby weddings'` to `LocationPageData`
  - set the values from data-model.md
  - replace the text fields for Newport, Watch Hill, Westerly, Narragansett and South Kingstown with Draft 3, and their `metaDescription` with Draft 1
  - export `locationForGallery(slug)` using the "Recent weddings"-only rule

  Depends on T021.
- [x] T025 [US2] In src/app/components/public/locations/locations.component.ts/.html/.scss:
  - load the featured galleries (active only; `slug, couple_names, venue, cover_image_url`) with the same Supabase query pattern as src/app/components/public/portfolio/portfolio.component.ts
  - render up to 3 cards under the label, in the existing portfolio card style; each card's link uses `routerLink`, so the serializer adds the slash
  - skip missing or inactive galleries silently

  Update locations.component.spec.ts.
- [x] T026 [US2] In src/app/components/public/portfolio-detail/portfolio-detail.component.ts/.html:
  - add a "More [City] weddings" link when `locationForGallery(slug)` returns a page
  - apply the alt-text rule from data-model.md (empty or `/gallery image \d+$/i` → `Wedding flowers at ${venue} by Black Begonia Florals`; without a venue → `${couple_names} wedding flowers by Black Begonia Florals`)

  Update portfolio-detail.component.spec.ts.
- [x] T027 [US2] 👤 Cover alt text (Draft 4):
  1. Find the `portfolio_images` row for each of the 8 covers by matching `thumb_url` or `full_url` to `portfolio_galleries.cover_image_url`.
  2. Show the owner the SELECT results and the UPDATE SQL. Run it only after approval in chat.
  3. Log the previous and new values in validation.md.

**Checkpoint**: US1 and US2 together are the content release.

---

## Phase 5: User Story 3 - The owners can see which sources bring inquiries (Priority: P2)

**Goal**: Measurement in place and a recorded baseline (F1–F4).

**Independent Test**: a link tagged `utm_source=instagram` shows as Social
in PostHog and GA4. The reporting guide has a monthly Search Console step.

- [x] T028 [US3] PostHog channel charts "Visitors by channel per week" (15776360) and "Inquiry funnel by channel" (15776362) on dashboard 2537063, included in Monday subscription 299465. *Done 2026-12-21.*
- [x] T029 [US3] Search Console baseline recorded in specs/015-seo-lead-growth/validation.md. *Done 2026-12-21.*
- [x] T030 [P] [US3] Add to specs/014-posthog-journey-analytics/reporting-guide.md:
  - a "Search Console, monthly" section: compare clicks, impressions, Newport position and indexed pages with the 015 baseline
  - the Draft 7 campaign tag table
- [ ] T031 [US3] 👤 GA4 (quickstart §8): link Search Console, save the "Traffic → inquiries" report, confirm channel groups. Record completion in validation.md.
- [ ] T032 [US3] 👤 Apply the campaign tags (quickstart §9) to the Instagram bio, Facebook button, Business Profile website, Meta ad URL parameters and email signature. Record completion in validation.md.

---

## Phase 6: User Story 4 - Google trusts the business details (Priority: P2)

**Goal**: Home-studio business details and breadcrumbs that match the
Business Profile (D1, D2, E1, E3–E5).

**Independent Test**: Rich Results Test shows a Florist with no street
address and 16 service areas, plus breadcrumbs on the portfolio list.

- [x] T033 [P] [US4] In src/app/core/seo/jsonld.service.ts `setLocalBusiness()`:
  - remove `streetAddress` and `postalCode`, keeping `addressLocality: 'Hope Valley'`, `addressRegion: 'RI'` and `addressCountry: 'US'`
  - set `areaServed` to the 16 places in Draft 5 as `{ '@type': 'City', name, containedInPlace: { '@type': 'State', name } }`

  Update src/app/core/seo/jsonld.service.spec.ts: assert no street address or postal code, and assert the 16 places.
- [x] T034 [P] [US4] Add breadcrumbs (Home → Portfolio) to src/app/components/public/portfolio/portfolio.component.ts through `JsonLdService.setBreadcrumbs` with `siteUrl()`. Update portfolio.component.spec.ts.
- [ ] T035 [US4] 👤 Business Profile setup and weekly routine (quickstart §6), matching Draft 5 exactly. Record completion in validation.md.
- [ ] T036 [US4] 👤 Venue outreach and vendor credit requests (quickstart §7, Draft 6). Record the venue target list and the first sends in validation.md.

---

## Phase 7: Polish and Release

- [x] T037 Run the full checks: `npx ng test --watch=false --browsers=ChromeHeadless` (only the 5 known failures allowed), `npm run test:sitemap`, `npx tsc -p tsconfig.app.json --noEmit`, and the T017 build. Record the results in validation.md.
- [x] T038 Hand off to the human operator: a summary of the changes and a suggested commit message. The agent does not commit or push.
- [ ] T039 👤 After deploy, the browser checks in quickstart §2 and the Rich Results Test. Record them in validation.md.
- [x] T040 After deploy, update the PostHog insight "Paths to a sent inquiry" end point to `https://blackbegoniaflorals.com/inquiries/success/`, and add a deploy annotation to dashboard 2537063 (quickstart §4).
- [ ] T041 👤 After deploy, Search Console (quickstart §3 step 3): resubmit the sitemap, click Validate fix on each issue (re-run "Page with redirect"), and request indexing for the 8 key pages.
- [ ] T042 Follow-up checks against the baseline, recorded in validation.md: 4 weeks for SC-001 (redirect and duplicate issues at 0), 60 days for SC-005 (Wedding Services click-through ≥ 3%), 90 days for SC-002 (≥ 30 indexed), 6 months for SC-003 and SC-004.

---

## Dependencies and Execution Order

- **Setup (T001–T002)** → **Foundational (T003–T006)** → stories.
- **US1** needs T003–T006. T009 needs T007, T010 needs T009, and T016 needs
  T008.
- **US2** needs T003 and T005 (links and canonicals). It does not need US1's
  server work; the two can proceed in parallel. T024 needs T021, and T025 and
  T026 need T024.
- **US3** is independent of the code. T030 can run any time.
- **US4**: T033 and T034 need T003. Owner tasks T035 and T036 can start now.
- **Polish** after the stories chosen for the release. T039–T042 follow the
  deploy.

## Parallel Examples

- Foundational: T003 and T004 together, then T005 and T006.
- US1: T007, T008, T011, T012, T013 and T014 together after T006.
- US2: T020 and T021 together; T022 alongside T024.
- US4: T033 and T034 together.

## Implementation Strategy

1. **MVP = Phases 1–3 (US1)**: fixes the redirect and duplicate problem
   behind the falling rankings. Safe to deploy alone.
2. **Content release = Phase 4 (US2) plus T033 and T034 (US4 code)**: one
   deploy with US1 or right after it.
3. **Owner tasks (👤)** run in parallel from today. The Business Profile
   (T035) should match the T033 service areas on the same day.
4. **Measure** with T040–T042 against the recorded baseline.
