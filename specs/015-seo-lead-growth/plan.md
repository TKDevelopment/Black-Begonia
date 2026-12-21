# Implementation Plan: SEO and Lead Growth

**Branch**: `015-seo-lead-growth` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/015-seo-lead-growth/spec.md`,
scope from [checklists/seo-features.md](checklists/seo-features.md), and
approved copy in [drafts.md](drafts.md).

## Summary

Make Google see one clean address per page, and make the wedding pages worth
ranking and clicking.

1. **One address per page.** Trailing slash everywhere: a custom Angular
   `UrlSerializer` for internal links, a `siteUrl()` helper for canonical and
   structured-data URLs, slash `<loc>`s in the sitemap, and one 301 in the SSR
   edge handler for pages rendered on request. Also a real 404 status through
   an HTML marker read in `server.ts`, and a Cloudflare rule for `http://`
   and `www.`. Search Console shows no old-site URLs, so no redirect map is
   needed (R7).
2. **Content and on-page work.** The approved titles and descriptions, the
   approved copy on five location pages, featured gallery cards with links
   back from galleries, an alt-text fallback plus approved cover alt text, the
   home-studio business details, and breadcrumbs on the portfolio list page.
3. **Owner runbooks.** Search Console cleanup and baseline, Business Profile
   service-area setup and weekly routine, venue and vendor outreach, GA4
   steps, the campaign tag convention, and a PostHog insight update.

No database schema, RLS or Edge Function changes.

## Technical Context

**Language/Version**: Angular 19.2.20, TypeScript 5.8. Node CommonJS for the
sitemap script.

**Primary Dependencies**: Angular Router (custom `UrlSerializer`),
`@netlify/angular-runtime` 3.0.1 (`CommonEngine` render in an Edge Function),
the existing `SeoService`, `SeoRouteListenerService` and `JsonLdService`, the
Supabase client (existing portfolio queries), Karma/Jasmine. No new libraries.

**Storage**: Supabase `portfolio_galleries` and `portfolio_images`, read only
from code. Owner-approved data updates: `portfolio_galleries.venue`
capitalization (done 2026-12-21), and `portfolio_images.alt_text` for 8 cover
images (Draft 4).

**Testing**: Karma/Jasmine for the serializer, `siteUrl`, SEO listener,
not-found marker, location featured galleries, gallery back-link and alt-text
fallback, JSON-LD output and title uniqueness. Specs for `server.ts` helpers
(trailing-slash redirect, 404 wrap), following `src/posthog-proxy.spec.ts`.
`scripts/generate-sitemap.spec.cjs` for the sitemap. No PostgreSQL tests (no
schema or RLS change). No Edge Function tests (none affected; `server.ts` is
the Netlify SSR edge handler, not a Supabase Edge Function).

**Target Platform**: Netlify (prerendered static pages plus the Angular SSR
Edge Function on `/*`) behind Cloudflare DNS proxy.

**Project Type**: Brownfield web application; public website surface only.

**Performance Goals**: No added latency on prerendered pages (handled by
Netlify static serving). SSR pages: the redirect checks are string and map
lookups that run before rendering. Featured gallery cards load with the
existing portfolio query, active galleries only, at most 3 per page.

**Constraints**: Public-site changes are approved (checklist and drafts,
2026-12-21). All existing routes and slugs stay. `/ingest` proxy and
analytics consent behavior are untouched. No agent commits or pushes.

**Scale/Scope**:
- About 25 prerendered routes and 10 active galleries, plus the workshop
  pages.
- About 60 public `routerLink`s, 27 hard-coded page URLs and 1 sitemap
  script.
- 5 location pages of copy, 7 page titles and descriptions, 8 cover alt
  texts.

## Constitution Check

*Gate before Phase 0: passed. Re-checked after Phase 1: passed.*

- **Surface classification**: Public website (routing output, server status
  codes and redirects, SEO metadata, copy, structured data, sitemap). The
  serializer is app-wide, so CRM links also gain a trailing slash. That is a
  cosmetic, cross-cutting effect, covered by an admin navigation smoke check.
  Product owner approval is recorded in the checklist, the drafts and the
  spec status.
- **Brownfield preservation**:
  - Unchanged: every route and location slug (including Boston); the
    prerender list; the portfolio, workshop and inquiry flows; workshop
    `seoStatus` redirects and noindex rules; the `/ingest` PostHog proxy and
    `/api/analytics-region`; GA4 and PostHog consent and route policies; CRM
    and proposal-access behavior; general services offerings and copy.
  - Changed by approval: page titles and descriptions (Draft 1), five
    location pages' text fields (Draft 3), the gallery-not-found behavior
    (now a 404 page instead of a client redirect to `/portfolio`), and
    removal of the street address from `JsonLdService.setLocalBusiness`.
- **Supabase security**: No new tables, columns, policies or storage. Reads
  use the existing public anon queries for active galleries. Data updates are
  owner-approved and logged in [validation.md](validation.md).
- **Schema migration**: None needed. Alt-text updates are data, not schema.
  They are given to the owner as a reviewed SQL snippet and logged in
  validation.md.
- **Standalone edge functions**: No Supabase Edge Function is touched. No
  automated test targets an Edge Function.
- **Testing plan**: Covered in Technical Context. All new logic is in small
  pure functions (serializer, `siteUrl`, redirect decisions, 404 wrapper) for
  focused tests that add to coverage of the SEO and server code.
- **Frontend boundary plan**: The serializer is registered once in the shared
  `app.config.ts`. Future frontend separation would carry it into the public
  app only.
- **Proposal workflow rule**: Not touched.
- **Security and privacy**: Removes the home street address from public
  structured data. No secrets. The trailing-slash redirect keeps the same
  origin and path (no open redirect). The 404 marker carries no data.
- **Git publication boundary**: The agent will not commit or push. A
  suggested commit message is handed off.

## Project Structure

### Documentation (this feature)

```text
specs/015-seo-lead-growth/
  spec.md
  plan.md              # this file
  research.md          # R1–R11 decisions
  data-model.md        # location data, business details, URL rules
  quickstart.md        # owner runbooks and post-deploy checks
  contracts/
    seo-urls.md        # URL, redirect, status and metadata contract
  drafts.md            # approved copy
  checklists/seo-features.md
  validation.md
  tasks.md             # next: /speckit-tasks
```

### Source Code (repository root)

```text
src/
  server.ts                         # order: ingest → api → workshop → slash → render+404
  server-seo.ts                     # NEW pure helpers: trailingSlashRedirect, withNotFoundStatus
  server-seo.spec.ts                # NEW
  app/
    app.config.ts                   # + { provide: UrlSerializer, useClass: TrailingSlashUrlSerializer }
    core/seo/
      trailing-slash-url-serializer.ts (+ .spec)   # NEW
      site-url.ts (+ .spec)                        # NEW siteUrl(path)
      seo-route-listener.service.ts                # canonical via siteUrl
      seo.routes-meta.ts                           # Draft 1 titles/descriptions; drop orphan 'services'
      jsonld.service.ts                            # siteUrl; service-area business (Draft 5)
    components/public/
      not-found/not-found.component.ts             # noindex + bb-status marker
      locations/locations.data.ts                  # Draft 3 copy, featuredGallerySlugs, featuredLabel
      locations/locations.component.*              # featured gallery cards; unknown slug → in-place 404
      portfolio-detail/portfolio-detail.component.*  # alt fallback, "More [Town] weddings", unknown → 404
      portfolio/portfolio.component.ts             # breadcrumbs
      workshop-detail/workshop-detail.component.ts # notFound → 404 marker
      (11 components)                              # hard-coded URLs → siteUrl
scripts/
  generate-sitemap.cjs (+ .spec.cjs)  # slash <loc>, fail on fetch error in prod, exclude noindex
```

**Structure Decision**: Keep the single Angular app and its existing SEO
services. New logic lives in small, testable modules next to the code that
uses it. `src/server-seo.ts` mirrors the `posthog-proxy.ts` pattern from
spec 014.

## Phased Delivery

1. **Foundation (P1, ship first)**: serializer, `siteUrl`, canonical,
   sitemap, SSR slash redirect, 404 marker, Cloudflare rule. Then Search Console "Validate fix" (A7).
2. **Content (P1)**: Draft 1 metadata, Draft 3 copy, featured galleries and
   back-links, alt-text fallback and cover alt text, D1 business details,
   portfolio breadcrumbs.
3. **Owner runbooks (P2, in parallel)**: Business Profile, outreach, GA4,
   campaign tags, Search Console baseline. All in [quickstart.md](quickstart.md).

Phases 1 and 2 can ship as one deploy. Phase 1 alone is safe to ship first.

## Rollback

All changes are code or config, except two data updates (venues, done; cover
alt text). Revert the deploy in Netlify to restore the previous behavior. The
Cloudflare rule can be disabled independently. Data updates have their
previous values recorded in validation.md.

## Complexity Tracking

No constitution violations.
