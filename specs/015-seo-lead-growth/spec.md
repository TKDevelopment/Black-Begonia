# Feature Specification: SEO and Lead Growth

**Feature Branch**: `015-seo-lead-growth`

**Created**: 2026-12-21

**Status**: Draft. Scope was set by the product owner on 2026-12-21 in
[checklists/seo-features.md](checklists/seo-features.md).
Copy, titles, featured galleries, alt text, service areas, templates and the
campaign tag convention were approved on 2026-12-21 in [drafts.md](drafts.md).
The general services offerings stay, and "based in Hope Valley" is approved.

**Input**: User description: "The current website strategy has not been
generating leads and we are very limited on clicks. Assess the SEO strategy:
address the recommended changes plus other ideas for site improvements for
SEO. Include the two PostHog charts for the Website journeys dashboard and
GA4 edits. We are a home studio floral business; we primarily do weddings and
events and do not take everyday orders."

## Context

Search Console, last 16 months: 243 clicks, 9.05k impressions, 2.7%
click-through, average position 29.5. 20 pages are indexed and 34 are not:

| Search Console status | Pages | Likely cause |
|---|---|---|
| Page with redirect | 19 | Confirmed: canonical tags and sitemap list `/page`, which Netlify 301s to `/page/`. Also `http://` variants and old-site URLs |
| Duplicate without user-selected canonical | 2 | Unknown URLs return HTTP 200 with the "not found" page |
| Duplicate, Google chose different canonical | 2 | Same as above, or slash variants |
| Excluded by noindex | 1 | Expected (workshop terms or a noindex workshop) |
| Crawled, currently not indexed | 2 | Low site authority, templated location copy |
| Discovered, currently not indexed | 8 | Low site authority, crawl spent on redirects |

- Brand and Westerly-area "florist" searches already rank on page 1. They
  bring everyday-florist intent the business does not serve.
- Wedding searches have demand but rank on pages 3–5: the Newport location
  page is at 27.7 with 1,409 impressions and 0 clicks; "rhode island wedding
  florist" is at 46. Boston is at 48 with 2 clicks.
- The Wedding Services page ranks at 7.9 but gets 1.2% click-through.

The goal is more qualified wedding and event inquiries, not more visits in
general.

## Scope

**In scope** (checklist IDs):
- **Site code**: A1 one address per page, A2 real 404, A3 old-URL
  redirects, A4 sitemap check, B1 titles and descriptions for low-click
  pages, B2 unique titles, B3 internal links, C3 distinct priority location
  pages, D1 home-studio business details, D2 breadcrumbs.
- **Code and owner together**: B4 descriptive image alt text, C3 copy.
- **Owner tasks with runbooks**: A7 Search Console cleanup, E1 service-area
  Business Profile, E3 weekly Business Profile activity, E4 venue outreach,
  E5 vendor credit requests, F2 GA4 setup, F3 campaign tag convention, F4
  Search Console baseline and monthly check.
- **Done**: F1 PostHog channel charts (2026-12-21).

**Decisions**:
- C4: keep all location pages, including Boston, but put no further work into
  Boston. No code change.
- C1 venue pages are deferred until the owner has gathered venue details.
  Because C2 is also out, galleries get no new database fields. B3 links
  galleries to towns through a list of featured galleries on each location
  page in the site code.

**Out of scope**: A5 prerendered galleries, A6 image speed pass, B5 FAQ, C1
venue pages, C2 gallery fields, C5 journal articles, C6 pricing, D3 venue
markup, D4 review stars, E2 review program, E6 directories, E7
publications, E8 Pinterest, F5 ad landing page, F6 Google Ads, G1 date-check
prompts, G2 form review.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Google sees one clean version of every page (Priority: P1)

A search engine crawling the site finds exactly one address for each page,
and a real 404 for addresses that do not exist, so ranking strength is not
split and crawl time is not wasted. (A1–A4, A7)

**Why this priority**: It is cheap, it blocks everything else, and the data
shows it is happening today.

**Independent Test**: Request each sitemap URL in its `http://`, `www.`,
with-slash and without-slash forms. Each should take one 301 hop to the
canonical address, which returns 200. Request an unknown path and get a 404
with noindex.

**Acceptance Scenarios**:

1. **Given** any public page, **When** it is requested over `http://`, on
   `www.`, or without its trailing slash, **Then** the server answers with a
   single 301 to the canonical `https://` address with a trailing slash.
2. **Given** an address that matches no page, **When** it is requested,
   **Then** the response is HTTP 404, carries `noindex`, and shows the
   existing "not found" design.
3. **Given** the production sitemap, **When** it is read, **Then** every
   entry returns 200 without a redirect and matches the page's canonical tag.
4. **Given** an internal link on any public page, **When** a crawler follows
   it, **Then** it lands on a 200 without a redirect.

---

### User Story 2 - A couple searching for a Newport wedding florist finds a convincing page (Priority: P1)

A couple searches for "Newport wedding florist" and finds a Black Begonia
location page that is clearly about Newport. It shows real local weddings,
links to those galleries, and has a search result title worth clicking.
(B1–B4, C3)

**Why this priority**: This is where the search demand and the leads are, and
where the site currently ranks on pages 3–5.

**Independent Test**: Open the Newport location page and confirm its copy is
unique to Newport, it shows its featured galleries, each of those galleries
links back to it, and every image has descriptive alt text.

**Acceptance Scenarios**:

1. **Given** a priority location page (Newport, Watch Hill, Narragansett,
   South Kingstown, Westerly), **When** it is viewed, **Then** its main copy
   is unique to that town and it shows the galleries featured for that town.
2. **Given** a gallery featured on a location page, **When** it is viewed,
   **Then** it links back to that location page.
3. **Given** any indexable page, **When** its title and description are
   compared with every other page, **Then** none are duplicated.
4. **Given** a portfolio image with owner-written alt text, **When** the
   gallery renders, **Then** that text is used instead of the couple's names.

---

### User Story 3 - The owners can see which sources bring inquiries (Priority: P2)

Each week the owners see visitors and inquiries by channel. Each month they
see Search Console progress against a recorded baseline. (F1–F4)

**Why this priority**: Without it, the SEO and off-site work cannot be judged.

**Independent Test**: A visit through a tagged Instagram link appears as
Social / instagram in PostHog and GA4.

**Acceptance Scenarios**:

1. **Given** the Website journeys dashboard, **When** the Monday email is
   sent, **Then** it includes "Visitors by channel per week" and "Inquiry
   funnel by channel". *(Done 2026-12-21.)*
2. **Given** the campaign tag convention, **When** an owner shares a link,
   **Then** the tag values come from the agreed list.

---

### User Story 4 - Google trusts the business details (Priority: P2)

The Business Profile is a service-area business, and the site's structured
data matches it exactly, without the home address. Google shows breadcrumbs
for location and portfolio pages. (D1, D2, E1, E3–E5)

**Independent Test**: Google's Rich Results Test shows valid business and
breadcrumb data, with the same name, phone and service area as the Business
Profile and no street address.

---

### Edge Cases

- A gallery featured on a location page is deactivated: the location page
  skips it, and the gallery's address returns 404 rather than an empty 200.
- A featured gallery slug is mistyped in the site code: a unit test fails
  rather than the page rendering a broken card.
- A portfolio image has no alt text: it falls back to the current behavior
  (the couple's names) until the owner fills it in.
- The sitemap build cannot reach Supabase: the build fails rather than
  shipping a sitemap without galleries.
- A Boston visitor: the page stays as it is. No redirect, no noindex.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001 (A1)**: The site MUST serve each public page at exactly one
  canonical address: `https://blackbegoniaflorals.com`, with a trailing
  slash. It MUST 301-redirect `http://`, `www.` and no-slash forms in a
  single hop, including pages rendered on request (galleries, workshops).
- **FR-002 (A1)**: Canonical tags, `og:url`, sitemap entries and internal
  links MUST use the canonical form.
- **FR-003 (A2)**: Unmatched routes MUST return HTTP 404 with
  `noindex,nofollow` during server rendering.
- **FR-004 (A3)**: Old-site URLs MUST 301 to the closest current page. The
  Search Console export of 2026-12-21 lists none, so this requirement is met
  by FR-001 until one appears.
- **FR-005 (A4)**: The production sitemap MUST list every indexable page,
  including active galleries and workshops, and no noindex or redirecting
  URL. The build MUST fail if galleries cannot be fetched.
- **FR-006 (B1, B2)**: Every indexable page MUST have a unique title and
  description. The new Wedding Services and Locations hub titles and
  descriptions MUST be approved by the product owner.
- **FR-007 (B3, C3)**: Each location page MUST be able to list featured
  galleries by slug in the site code. Featured galleries MUST link back to
  their location page.
- **FR-008 (B4)**: Gallery images MUST use owner-written alt text where it
  exists. The owner fills it in on existing images (`portfolio_images.alt_text`).
  The spec supplies the writing guidance and a way to apply it.
- **FR-009 (C3)**: The five priority location pages MUST have unique main
  copy, approved by the product owner.
- **FR-010 (D1)**: Business structured data MUST NOT publish the home street
  address. Its `areaServed` MUST match the Business Profile's service areas.
- **FR-011 (D2)**: Location, portfolio and gallery pages MUST publish valid
  breadcrumb structured data.
- **FR-012 (A7, E1, E3–E5, F2–F4)**: The spec MUST supply runbooks for the
  owner tasks: the Search Console cleanup, Business Profile setup and weekly
  routine, venue outreach and vendor credit templates, GA4 steps, the campaign
  tag convention, and a Search Console baseline plus a monthly check in the
  reporting guide.

### Constitution Alignment *(mandatory)*

- **Surface**: Public website (routing, server response status and
  redirects, SEO metadata, page copy, structured data, sitemap). No CRM,
  client portal or Edge Function changes.
- **Product Owner Approval**: Scope approved 2026-12-21 in the checklist. New
  titles, descriptions and location page copy need approval before release.
- **Brownfield Preservation**: All existing routes and location slugs,
  including Boston, stay. The portfolio and workshop flows, GA4 and PostHog
  consent behavior, and the `/ingest` proxy in `server.ts` are preserved.
  Workshop `seoStatus` redirects and noindex behavior are preserved.
- **Supabase Security**: No schema or RLS changes. B4 updates existing
  `portfolio_images.alt_text` values only.
- **Schema Migration**: None expected. If alt text is applied by SQL, it is a
  data update that the owner runs, not a schema migration.
- **Standalone Edge Functions**: Not affected.
- **Testing Expectations**: Angular unit tests for the 404 status, canonical
  and trailing-slash generation, the redirect handling in the SSR handler,
  the sitemap generator, featured-gallery links, breadcrumb and business
  structured data, and title uniqueness.
- **Sensitive Data**: Removes the home street address from public
  structured data. No customer data in URLs or analytics.
- **Proposal Workflow**: Not affected.
- **Git Publication**: AI agents MUST NOT run `git commit` or `git push`.

### Key Entities

- **Location page (extended)**: existing location data plus unique copy and a
  list of featured gallery slugs.

## Success Criteria *(mandatory)*

Baseline: the Search Console figures in Context, recorded 2026-12-21.

- **SC-001**: Within 4 weeks of deploy, "Page with redirect" and duplicate
  issues for current pages drop to 0 after Search Console validation.
- **SC-002**: Within 90 days, indexed pages rise from 20 to at least 30.
- **SC-003**: Within 6 months, the Newport location page reaches an average
  position of 15 or better.
- **SC-004**: Within 6 months, Search Console clicks on non-brand wedding
  searches reach at least 3× the baseline monthly rate.
- **SC-005**: Within 60 days, Wedding Services click-through rises from 1.2%
  to at least 3% at a similar position.
- **SC-006**: Wedding inquiries are measurable by channel each month in
  PostHog ("Inquiry funnel by channel") and GA4 (`generate_lead`).

## Assumptions

- The business serves weddings and events only, from a home studio, mainly
  in Newport County, Washington County RI and southeastern Connecticut.
- Owner tasks are done by the owners. The spec supplies runbooks and
  templates.
- Rankings respond over months. Success criteria are long-horizon on purpose.
- Confirmed 2026-12-21 in the browser:
  - Prerendered pages: Netlify answers the no-slash form with a 301 to the
    slash form (200), because they are built as `<route>/index.html`.
    Checked on `/about`, `/testimonials`, `/services/weddings`,
    `/services/general`, `/portfolio`, `/workshops` and every `/locations/*`
    page. The canonical tags and sitemap list the no-slash form, so every
    page Google is told to index redirects first.
  - Portfolio gallery pages (rendered on request by the SSR edge function):
    the no-slash form returns 200 directly, with no redirect. The slash form
    is not yet checked; the plan verifies it.
  - Decision: the canonical form is **with a trailing slash** on every page,
    matching how Netlify serves prerendered pages. The SSR edge handler adds
    a single no-slash → slash 301 for pages it renders (galleries,
    workshops), and internal links use the slash form so crawlers do not
    hit a redirect on every link.
- Portfolio galleries have no admin screen; they are managed in Supabase
  directly. Alt text is written there or applied from an owner-approved list.
- Spec 014 (PostHog) is merged before or with this spec. This branch is cut
  from `014-posthog-journey-analytics`.
