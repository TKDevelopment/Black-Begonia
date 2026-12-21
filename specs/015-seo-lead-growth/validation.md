# Validation Log: 015-seo-lead-growth

## 2026-12-21: Venue names capitalized in Supabase (approved)

`portfolio_galleries.venue`, production. Previous values, for rollback:

| slug | previous venue | new venue |
|---|---|---|
| emily-tim | margin street inn, westerly ri | Margin Street Inn, Westerly RI |
| fizz-frites | ladyfingers tea lounge, garrison inn, newburyport ma | Ladyfingers Tea Lounge, Garrison Inn, Newburyport MA |
| julianne-james | newport harbor island resort, newport ri | Newport Harbor Island Resort, Newport RI |
| kaeli-chuck | the haversham tavern, westerly ri | The Haversham Tavern, Westerly RI |
| lindsay-matt | ocean house, watch hill ri | Ocean House, Watch Hill RI |
| marie-brandon | glen manor house, portsmouth ri | Glen Manor House, Portsmouth RI |
| nathan-kirsten | ocean cliff, newport | Ocean Cliff, Newport RI |
| virginia-eddy | branford house mansion, groton ct | Branford House Mansion, Groton CT |

`madison-patrick` and `melanie-robert` were already capitalized.

## 2026-12-21: Search Console baseline (F4), last 3 months (2026-09-20 to 2026-12-19)

Source: Performance export, web search. Indexed counts are from the
16-month review the same day.

| Metric | Value |
|---|---|
| Clicks | 83 (desktop 41, mobile 40, tablet 2) |
| Impressions | 2,952 |
| Click-through | 2.81% |
| Average position (impression-weighted) | 33.2 |
| Indexed / not indexed | 20 / 34 |
| "Page with redirect" | 19 (up from 17 on 2026-10-03) |

Daily average position drifted from about 20–30 in late September to about
30–45 in December.

| Page (as reported) | Clicks | Impr. | CTR | Pos. |
|---|---|---|---|---|
| `https://…/` | 47 | 224 | 21.0% | 10.2 |
| `http://…/` | 27 | 550 | 4.9% | 7.1 |
| `http://…/services/weddings` | 2 | 154 | 1.3% | 6.6 |
| `/locations/boston-ma-wedding-florist/` | 1 | 662 | 0.15% | 52.4 |
| `/locations/providence-ri-wedding-florist/` | 0 | 525 | 0% | 47.3 |
| `/locations/newport-ri-wedding-florist/` + no-slash | 0 | 456 + 68 | 0% | 28.3 / 34.5 |
| `/locations/` | 1 | 251 | 0.4% | 19.8 |
| `/locations/narragansett-ri-wedding-florist/` | 0 | 191 | 0% | 28.4 |
| `/locations/westerly-ri-wedding-florist/` + no-slash | 0 | 111 + 31 | 0% | 29.6 / 23.5 |

| Query | Impr. | Pos. |
|---|---|---|
| newport wedding florist | 130 | 25.8 |
| elegant wedding flowers in newport and narragansett | 110 | 11.4 |
| coastal wedding florist ri | 80 | 23.5 |
| newport ri wedding florist | 66 | 27.1 |
| luxury wedding florist rhode island | 60 | 27.0 |
| wedding flowers in westerly | 24 | 16.8 |
| wedding flowers in bristol | 18 | 15.9 |
| black begonia floral design (brand) | 13 | 8.5, 61.5% CTR |

**"Page with redirect" list (19)**: all current pages, no old-site URLs:
- No-slash forms: `/locations` and 10 `/locations/*` pages, `/workshops`,
  `/inquiries`.
- `/about/` and `/inquiries/general/`.
- Homepage variants: `http://`, `http://www.`, `https://www.`.

A3 therefore needs no redirect map.

Venue-name searches already appear: Chanler, Cliff Walk, Ocean Cliff,
Gardiner House, Rosecliff and Belle Mer, at positions 21–30. Useful input for
the deferred venue pages (C1).

## 2026-12-21: Search Console page indexing baseline (A7, F4)

Source: Pages report export ("All known pages"), as of 2026-12-17.

| Date | Indexed | Not indexed |
|---|---|---|
| 2026-10-03 | 18 | 31 |
| 2026-10-23 | 24 | 27 (best so far) |
| 2026-11-06 | 18 | 33 |
| 2026-11-16 | 21 | 30 |
| 2026-12-17 | 20 | 34 |

| Reason | Source | Validation | Pages |
|---|---|---|---|
| Page with redirect | Website | Started (before the fix, expected to fail; re-run after deploy) | 19 |
| Duplicate without user-selected canonical | Website | Not started | 2 |
| Duplicate, Google chose different canonical | Google | Not started | 2 |
| Crawled – currently not indexed | Google | Not started | 2 |
| Discovered – currently not indexed | Google | Passed | 8 |
| Excluded by noindex | Website | Not started | 1 |
| Soft 404 | Website | — | 0 |

SC-002 target: 30 or more indexed within 90 days of deploy (baseline 20).

## 2026-12-21: Implementation baseline (T001, T002)

- `ng test` before any spec 015 code: 1,067 run, 4 failed (pre-existing;
  spec 014 recorded 5 in the same areas: CalendarComponent,
  CalendarMiniComponent, FloralProposalWorkflowService). The final run must
  show no new failures.
- `npm run test:sitemap`: passed.
- T002: this branch is cut from `014-posthog-journey-analytics`, which is not
  yet merged into `develop`. The human operator merges 014 first, or both
  together.

## 2026-12-21: US1 implementation (T003–T017)

- Code: `site-url.ts`, `trailing-slash-url-serializer.ts` (registered in
  `app.config.ts`), `server-seo.ts` wired into `server.ts`, not-found marker
  and noindex, in-place not-found on location, gallery and workshop pages,
  `siteUrl()` for every page URL, slash sitemap.
- Deviation from T004: the serializer also overrides `parse()`. The default
  parser turns `/about/` into an extra empty segment, so
  `router.navigateByUrl('/about/')` matched no route. `parse()` now drops the
  trailing slash first; `serialize()` adds it back.
- Gallery page: only a missing row (`PGRST116` or no data) renders 404. Other
  Supabase errors show the error state, so an outage never answers 404.
- Footer "Book your date" plain `href`s changed to `/inquiries/`.
- `ng test`: 1,095 run, 5 failed. All 5 are the known pre-existing ones
  (CalendarComponent ×2, CalendarMiniComponent ×1,
  FloralProposalWorkflowService ×2). No new failures.
- `npm run test:sitemap`: passed (slash `<loc>`s, fail-on-fetch-error with
  `SUPABASE_URL`, noindex workshops excluded).
- `tsc` app and spec configs: clean.
- T017 build (`ng build --configuration prod` to a scratch path): passed,
  budget warnings only (pre-existing). `about/index.html`,
  `locations/newport-ri-wedding-florist/index.html` and `index.html` have
  slash canonical, `og:url`, breadcrumb items and routerLink `href`s.
- Open: T018 (CRM smoke test, needs sign-in) and T019 (Cloudflare rule, needs
  owner approval).

## 2026-12-21: US2 implementation (T020–T026)

- Draft 1 titles and descriptions applied in `seo.routes-meta.ts`; the orphan
  `services` entry is removed. `routeMeta()` / `requiredRouteMeta()` added;
  wedding services, general services, locations hub and workshops now read
  their title and description from it.
- The 11 location entries were also removed from `ROUTE_META`: they repeated
  `LOCATION_PAGES`, which the location component applies anyway. No visible
  change.
- Draft 3 copy and Draft 1 descriptions applied to Newport, Watch Hill,
  Westerly, Narragansett and South Kingstown. Featured galleries and labels
  from data-model.md; `locationForGallery()` added.
- Watch Hill FAQ placeholder: "[Becca: typical lead time]" was dropped. The
  answer now reads "Summer Saturdays in Watch Hill fill early. Reach out as
  soon as your venue is set." Becca can add a lead time later.
- Location pages show up to 3 gallery cards as real `<a>` links with alt text.
  Load errors and inactive galleries are skipped silently.
- Gallery pages: "More [City] weddings →" link; alt-text rule applied to
  images and the hero (hero alt was "Wedding floral gallery hero").
- T020 found 3 existing descriptions over 160 characters that Draft 1 did not
  cover: portfolio (163), Providence (161), Boston (171). The spec tracks them
  in a pending list until trimmed copy is approved.
- `ng test`: 1,110 run, 4 failed. All are known pre-existing failures
  (CalendarComponent ×2, FloralProposalWorkflowService ×2); the flaky
  CalendarMini test passed this run.
- T027 lookup (read-only): cover rows found for 7 galleries. Nate & Kirsten's
  cover (`kirsten-nate/thumb/0598-OLAS-E89A9379.jpg`) is not among that
  gallery's 35 images, so it has no row to update. All 7 rows have
  `alt_text` null except Melanie & Robert ("Melanie and Robert wedding floral
  gallery image 11"). UPDATE awaiting owner approval.

## 2026-12-21: Owner steps

- T018: owner confirmed CRM navigation works under the new serializer
  (dashboard, leads, lead detail, reload, back button).
- T027: owner ran the approved cover alt-text UPDATE. Checked afterwards: all
  7 rows hold the Draft 4 text. Previous values: `null` for six; Melanie &
  Robert "Melanie and Robert wedding floral gallery image 11". Nate & Kirsten
  has no cover row (see above).
- T019: owner approved the Cloudflare rule. Zone `blackbegoniaflorals.com`
  (Free plan) had no redirect rules; `www` (A) and the apex (CNAME) are both
  proxied; Always Use HTTPS is on. Creating the rule over the Cloudflare
  connection failed: the connection lacks `dynamic-redirect.write`, and nothing
  was changed. Still open.
- Draft 1b (trimmed descriptions for portfolio, Providence, Boston) added to
  drafts.md, awaiting approval.
- Draft 1b approved and applied; the test's pending list for long
  descriptions is removed, so every page is now held to 160 characters.
  `ng test`: 1,109 run, only the 4 known pre-existing failures.

## 2026-12-21: US3 and US4 code, full checks (T030, T033, T034, T037, T038)

- T030: reporting-guide.md (spec 014) gains "Search Console, monthly" with
  the baseline and goals, the campaign tag table, and a Search Console row in
  "Which tool answers which question".
- T033: `setLocalBusiness()` has no street address or ZIP; `areaServed` is the
  16 Draft 5 places as `City` with `State`, from the exported
  `SERVICE_AREAS` list. The address remains on the payment page
  (`payment-options`), where clients need it to mail checks; that is out of
  scope.
- T034: portfolio list publishes Home → Portfolio breadcrumbs.
- T019 (Cloudflare rule) deferred: Cloudflare was down; the owner asked to
  continue without it.
- T037 full checks:
  - `tsc -p tsconfig.app.json`: clean. `npm run test:sitemap`: passed.
  - `ng test`, 1,111 tests, three runs: 6, 4 and 6 failures. The steady 4
    are the known ones (CalendarComponent ×2, FloralProposalWorkflowService
    ×2). CalendarMiniComponent and "CalendarComponent uses distinct pastel
    colors … in light mode" pass on some runs and fail on others; neither
    touches code changed here (no changes under `components/private`).
  - Production build to a scratch folder: passed (budget warnings only).
    Pre-rendered pages carry the new titles, slash canonicals, the 16
    service areas, no street address, and portfolio breadcrumbs.
- T038: handoff and suggested commit message given in chat. The agent did
  not commit or push.

## 2026-12-21: Cloudflare redirect rule (T019)

- Owner approved the rule and granted write access to the Cloudflare
  connection.
- Previous state: no ruleset in the `http_request_dynamic_redirect` phase
  (nothing replaced).
- Created ruleset `37ccb4477e424f04aa66763ad3d2a85e` (version 1), rule
  `2e9b3409208040c0812465d560b6ad6d`, "Spec 015 R6: http and www to https
  apex in one hop", enabled:
  - when `(not ssl) or (http.host eq "www.blackbegoniaflorals.com")`
  - redirect 301 to `concat("https://blackbegoniaflorals.com", http.request.uri.path)`,
    query string preserved.
- The planned expression used `http.request.scheme`, which Cloudflare rejects
  as an unknown field; `not ssl` is the equivalent and the meaning is
  unchanged. quickstart.md §5 corrected.
- Rollback: delete that rule in Rules → Redirect Rules (or delete the
  ruleset over the API).
- One-hop browser check: pending (owner, after deploy).
- One-hop check (owner, browser, 2026-12-21): no-slash and `http`/`www`
  requests end at the slash address; `/about/` and `/testimonials/` answer
  200 with no further redirect.

## 2026-12-21: Cloudflare settings review (owner-approved changes)

- Browser Cache TTL: 14400 (4 hours) → 0 ("Respect Existing Headers"), so
  Netlify's headers decide (year-long for `/assets/`, no-cache for sitemap
  and robots.txt). Rollback: set it back to 4 hours.
- Crawler Hints: approved, but the API refuses it for token access (HTTP 405,
  "Method not allowed for this authentication scheme"). Owner to enable in
  the dashboard: Caching → Configuration → Crawler Hints.
- AI search crawlers: no change needed. Block AI bots is off; the zone's AI
  policies (`ai_search: disabled` = no restriction, `ai_training: disallow`,
  `ai_user: only_on_ad_pages`) only apply to a Cloudflare-managed robots.txt,
  which is off. The site's own robots.txt allows all crawlers except
  `/admin`.
- Bot Fight Mode: owner chose to keep it on.
- Crawler Hints: owner enabled it in the dashboard; confirmed over the API
  (`crawlhints_enabled: true`).

## 2026-12-21: Bot visits to `/$direct` and PostHog cleanup (T040)

- Finding: 4 visitors on 2026-12-21 (05:34–11:03 UTC, Dallas, Chicago,
  Portland) requested `/$direct` or `/$direct/` and landed on not-found. All
  four are bots: impossible or outdated browser versions (Chrome 117, 109,
  "154", "12.246") and viewports larger than their screens. They pulled the
  `"$direct"` string (PostHog's no-referrer label) out of the JS bundle and
  requested it as a URL. The server answers it with a 404, so there is no
  SEO effect.
- The first two requests (no slash) predate the deploy and the later two
  (with slash) follow it, which brackets the deploy between 06:34 and 09:39
  UTC.
- Owner approved excluding them from reports. Project 833459
  `test_account_filters` now has two rules:
  - cohort 845487 "Internal / Test users" not in (unchanged);
  - person `$initial_current_url` does not contain `$direct` (new).
  Checked: it removes exactly those 4 of 6 visitors in the last 30 days; no
  person lacks `$initial_current_url`, so no real visitor is dropped.
  Rollback: remove that rule in Project settings → Filter out internal and
  test users.
- "Filter out internal and test users" switched on for all 7 report insights
  (15775230–15775234, 15776360, 15776362); previously off on every one, so
  the filter had no effect on the Monday email. Settings otherwise unchanged.
- T040: "Paths to a sent inquiry" (4Lt8wzGf) end point is now
  `https://blackbegoniaflorals.com/inquiries/success/`. Annotation 706638
  added to dashboard 2537063 at 2026-12-21T09:00Z (deploy time approximate).
- Note: the alert "Tracking health: no visitors last week" fired at
  2026-12-21T13:00Z with 0. Expected: the project began collecting on
  2026-12-21, so the previous full week was empty. Next check 2026-12-28.

## 2026-12-21: Netlify review (owner-approved changes)

- Noindex for private and utility pages, in code (seo-route-listener):
  `/login/`, `/password-recovery/`, `/change-password/`,
  `/inquiries/success/`, `/pay/*`, `/admin/*`, `/workshop-booking/*` get
  `robots: noindex,nofollow`. None of these components set their own
  metadata, so nothing overrides it. Done in code rather than as a Netlify
  `X-Robots-Tag` header because Netlify does not apply `netlify.toml`
  headers to edge-function (SSR) responses (Netlify docs, Custom headers →
  Limitations).
- `netlify.toml`: `/*.js` and `/*.css` now `Cache-Control: public,
  max-age=31536000, immutable`. Checked the build: all 99 root scripts and
  stylesheets carry a content hash; no unhashed .js/.css outside `/assets/`.
  Any future unhashed script at the root (for example a service worker) needs
  its own no-cache rule.
- Finding, not fixed (out of scope): for the same reason, the security
  headers in `netlify.toml` (CSP, X-Frame-Options, HSTS) do not reach pages
  rendered by the edge function. Suggested as a separate follow-up.
- `ng test`: 1,112 run; failures only the known 4 plus the 2 flaky calendar
  tests. `tsc`: clean.

## 2026-12-21: Security headers on SSR pages (owner-requested follow-up)

- Problem: `netlify.toml` `[[headers]] for "/*"` reaches static files and
  the prerendered pages only. Pages the edge function renders (galleries
  `/portfolio/:slug/`, workshop detail and reserve pages,
  `/inquiries/success/`, `/pay/*`, `/admin/*`, `/login/`, recovery pages,
  404s) were sent with no CSP, X-Frame-Options, HSTS, nosniff,
  Referrer-Policy, COOP or X-Robots-Tag.
- Fix: one definition, `src/security-headers.json`. `src/security-headers.ts`
  (`withSecurityHeaders`) adds it to every response from `src/server.ts`
  (pages, 404s, the trailing-slash 301, the workshop 308,
  `/api/analytics-region`). A header the handler already set is kept.
  PostHog `/ingest` proxy responses are returned before the wrapper and are
  unchanged.
- Drift guard: `scripts/check-security-headers.cjs` compares netlify.toml's
  `/*` block with the JSON (whitespace-insensitive, CRLF-safe) and exits 1 on
  any missing, extra or different header. It runs first in the Netlify build
  command and as `npm run test:headers`. Checked that it catches a changed
  CSP source, a removed header and an extra header.
- Header values unchanged; the CSP is the one already live on prerendered
  pages. New exposure: admin CRM, `/pay/*` and galleries now run under that
  CSP for the first time.
- `src/security-headers.spec.ts`: 6 tests. `ng test`: 1,118 run, 6 failed
  (the known 4 plus the 2 flaky calendar tests). `tsc` app and spec: clean.
  Production build: passes; headers bundled in `server/server.mjs`.
- To verify after deploy (owner, browser DevTools → Network → document
  request → Response headers): `/portfolio/emily-tim/` and a 404 path show
  `Content-Security-Policy` and `Strict-Transport-Security`. Then use the
  admin CRM (Google Calendar sync, proposals), open a `/pay/` link (Stripe)
  and the PostHog toolbar, watching the Console for "Refused to ... Content
  Security Policy" errors.
