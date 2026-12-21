# Research: 015-seo-lead-growth

All findings were checked against the repository and the live site on
2026-12-21. Live HTTPS pages answer automated requests with a Cloudflare bot
challenge (403), so page behavior over HTTPS was confirmed by the product
owner in a browser.

## R1. Canonical URL form

- **Decision**: Every public page's canonical address is
  `https://blackbegoniaflorals.com/<path>/`, with a trailing slash (the root
  is `/`).
- **Rationale**: Prerendered pages are built as `<route>/index.html`, and
  Netlify answers `/<route>` with a 301 to `/<route>/`. Confirmed in the
  browser on `/about`, `/testimonials`, `/services/*`, `/portfolio`,
  `/workshops` and every `/locations/*` page. The slash form is the one
  Netlify serves directly, so making it canonical removes the redirect
  without fighting the host.
- **Alternatives considered**:
  - No-slash canonical: would need Netlify to stop adding slashes to
    prerendered pages. Netlify's static file serving does not offer that, and
    adding `/about/` → `/about` rules would loop against its own redirect.
  - Prerendering as `about.html` files: not supported by Angular's
    prerenderer output layout.

## R2. Pages rendered on request (galleries, workshops, unknown paths)

- **Decision**: In `src/server.ts`, before rendering, a GET or HEAD request
  for a public path without a trailing slash and without a file extension gets
  a single 301 to the same path plus `/`, keeping the query string. Excluded:
  `/ingest/*`, `/api/*`, `/admin*`, `/pay*`, `/login`, `/password-recovery`,
  `/change-password`, `/workshop-booking/*`.
- **Rationale**: The SSR edge function handles every path that is not a
  prerendered or static file, including galleries, workshops and unknown
  URLs. Gallery pages currently answer 200 at the no-slash address. The
  excluded paths are private, transactional or non-page endpoints, where an
  extra hop has no SEO value and could disturb emailed payment links or
  POSTs.
- **Order in the handler**: `/ingest` proxy → `/api/analytics-region` →
  workshop `seoStatus` redirect (target emitted with a trailing slash, so it
  stays one hop) → trailing-slash redirect → render (with the 404 status
  fix, R5).
- **Alternatives considered**: Netlify `_redirects` rules. Edge functions run
  before redirects (learned in spec 014), so those rules would never fire for
  SSR paths.

## R3. Internal links with a trailing slash in Angular 19.2

- **Decision**: Provide a custom `UrlSerializer` that extends
  `DefaultUrlSerializer`. `serialize()` appends `/` to the path of every
  non-root URL, before any `?` or `#`. `parse()` is unchanged. Registered in
  `app.config.ts`.
- **Rationale**: Angular 19.2.20 (installed) has no trailing-slash location
  strategy; that was added in a later major version. `routerLink` hrefs, the
  address bar after navigation, and `Router.serializeUrl` all go through the
  serializer, so one provider fixes every `routerLink` (about 60 public links)
  and the prerendered HTML. Route matching works on the parsed tree, so routes,
  guards and `routerLinkActive` are unaffected.
- **Risks and tests**: Unit tests cover the root, nested paths, query strings,
  fragments, `routerLink` arrays (workshop reserve links), and parsing a
  slashed URL into the same route. CRM and admin links also gain a slash.
  Harmless, but covered by a smoke check of admin navigation.
- **Alternatives considered**: Editing every `routerLink`. Angular strips
  trailing slashes from string links, so it would not work, and it is
  error-prone.

## R4. Hard-coded absolute URLs

- **Decision**: Add `siteUrl(path)` in `src/app/core/seo/site-url.ts`. It
  returns `https://blackbegoniaflorals.com` + a normalized path with a trailing
  slash. Replace the 27 hard-coded page URLs: 13 in `jsonld.service.ts` and
  14 across public components (canonical, `og:url`, breadcrumbs, structured
  data). `seo-route-listener.service.ts` builds the canonical through it.
  Asset URLs (`/assets/...`) are untouched.
- **Rationale**: One function makes the rule testable. A unit test fails if
  any page URL set by the site lacks the slash.

## R5. Real 404 status (soft-404 fix)

- **Decision**: `NotFoundComponent` sets `robots: noindex,nofollow` and adds a
  marker meta tag `<meta name="bb-status" content="404">` during server
  rendering. `server.ts` wraps the Netlify `render()` result. If the HTML
  contains the marker, it returns the same HTML with status 404. Pages that
  render "not found" in place use the same marker: an unknown location slug
  (today it navigates to `/not-found`), an inactive or unknown gallery (today
  it navigates to `/portfolio`, a soft 404), and an unknown workshop (today a
  `notFound` signal).
- **Rationale**: `@netlify/angular-runtime`'s `render()` always builds a 200
  `Response` from the HTML string (`src/common-engine.mjs`). Angular's
  `RESPONSE_INIT` token works only with `AngularAppEngine`, not with the
  `CommonEngine` this project uses. A marker in the HTML is simple, testable
  in `server.ts`, and needs no engine change.
- **Alternatives considered**: Migrating to `AngularAppEngine`. That is a
  framework-level change to SSR the constitution requires to be justified
  separately. Out of proportion for this fix.

## R6. `http://` and `www.`

- **Finding**: Cloudflare proxies the domain in front of Netlify. Today:
  - `http://…/about` → 301 to `https://…/about` (Cloudflare), then 301 to
    `/about/` (Netlify): 2 hops.
  - `http://www.…/about` → 301 to `https://www.…/about`, and then onward:
    3 hops.
- **Decision**: Add one Cloudflare Single Redirect rule: if the scheme is
  `http` or the host is `www.blackbegoniaflorals.com`, return a 301 to
  `https://blackbegoniaflorals.com${path}` plus the query string. The site
  code still adds the slash where needed, so there are at most 2 hops and
  usually 1, because internal links and the sitemap already use the slash
  form. This is a runbook step, applied with the owner's approval, via the
  Cloudflare dashboard or the Cloudflare connection.
- **Rationale**: Search Console already reports most `http://` entries as
  "Page with redirect", which is the correct outcome. The goal is fewer hops,
  not a code change.

## R7. Old-site URLs (A3)

- **Finding (Search Console export, 2026-12-21)**: all 19 "Page with
  redirect" URLs are current pages in no-slash, `http://` or `www.` form.
  There are no old-site URLs and no "Not found (404)" report.
- **Decision**: No redirect map. A1 (trailing slash), R6 (Cloudflare rule)
  and R5 (real 404s) cover every listed URL. If Search Console later reports
  old URLs, add a small typed map in `server.ts` then.

## R8. Sitemap

- **Decision**: `scripts/generate-sitemap.cjs`:
  - every `<loc>` ends with `/`;
  - when `SUPABASE_URL` is set (the production build), a failed gallery or
    workshop fetch exits non-zero instead of warning;
  - workshops with `seoStatus` `noindex` are excluded (redirects already
    are).
  `scripts/generate-sitemap.spec.cjs` gains matching cases.
- **Finding**: The local build's sitemap had no gallery URLs because local
  builds have no Supabase environment. Production behavior is checked after
  deploy (quickstart §3).

## R9. Breadcrumbs (D2)

- **Finding**: `JsonLdService.setBreadcrumbs` already exists. It is used on
  location pages, the locations hub, gallery pages and general services.
- **Decision**: Add breadcrumbs to the portfolio list page. Route all
  breadcrumb URLs through `siteUrl()` (R4), and confirm with Google's Rich
  Results Test after deploy. D2 is therefore small.

## R10. Featured galleries and alt text (B3, B4, C3)

- **Decision**:
  - `LocationPageData` gains `featuredGallerySlugs: string[]` and an optional
    `featuredLabel`. The two values are "Recent weddings" and "Nearby South
    County weddings".
  - The location page loads those galleries (active only) from Supabase with
    the existing portfolio query pattern and shows them as cards.
  - The gallery page gains a "More [Town] weddings" link. A static reverse
    lookup in `locations.data.ts` finds the first location that features its
    slug.
  - Alt text fallback in `portfolio-detail.component.ts`: when an image has
    no alt text, or a placeholder matching `/gallery image \d+$/`, use
    `Wedding flowers at ${venue} by Black Begonia Florals`. Covers use the
    approved alt text (Draft 4), written into `portfolio_images.alt_text` for
    each cover image by an owner-approved data update.
- **Finding**: Galleries already store `venue` (capitalized 2026-12-21), so no
  schema change is needed.

## R11. Analytics side effects

- **Finding**: `AnalyticsRoutePolicyService.normalizedPath` already strips
  trailing slashes, so excluded-route rules and page categories keep working.
- **Impact**:
  - PostHog `$current_url` and GA4 `page_location` will show slash URLs after
    deploy, so GA4 page reports will list `/about` and `/about/` separately
    around the switch-over.
  - The PostHog "Paths to a sent inquiry" insight ends at
    `https://blackbegoniaflorals.com/inquiries/success`. It must be updated to
    `…/inquiries/success/` after deploy (quickstart §4).
  - The cohort "Viewed weddings 2+ times" uses `contains '/services/weddings'`
    and still matches.
