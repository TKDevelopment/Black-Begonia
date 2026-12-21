# SEO and Lead Growth Feature Selection: 015-seo-lead-growth

**Purpose**: The product owner checks each item that should be in scope for
this spec. Unchecked items become Out of Scope.
**Created**: 2026-12-21
**Feature**: [spec.md](../spec.md)

**How to use**: Change `[ ]` to `[x]` for anything you want. Where an item has
options, also check the one option you want. Add notes after `Notes:` as
needed.

**Legend**
- **Who**: 💻 code change in this repo · 🧑 owner task outside the site
  (PostHog, GA4, Google, social) that the spec tracks as a runbook step ·
  🤝 both.
- **Rec**: my recommendation for Black Begonia. ✅ include · ⚪ optional ·
  ❌ skip for now.

**What the data says (Search Console, last 16 months)**: 243 clicks, 9.05k
impressions, 2.7% click-through, average position 29.5.
- Brand and Westerly-area "florist" searches rank on page 1.
- Wedding searches have demand but rank on pages 3–5: Newport is at 27.7 with
  1,409 impressions and 0 clicks; "rhode island wedding florist" is at 46.
- The same pages are indexed at several addresses (`http://` and `https://`,
  with and without a trailing slash), so their ranking strength is split.
- Black Begonia is a home studio that does weddings and events only. Everyday
  "Westerly florist" traffic is not a lead source, so this spec aims at
  wedding searches.

---

## A. Technical foundation: one address per page

- [x] **A1. One address per page.** Every `http://` and `www.` address
  redirects permanently to `https://blackbegoniaflorals.com`. One
  trailing-slash style everywhere: redirects, canonical tags, sitemap and
  internal links. Fixes most of the 19 "Page with redirect" entries and
  merges the split rankings. 💻 *Rec ✅*
  *Confirmed 2026-12-21: `/about` returns a 301 to `/about/`, so the
  canonical form will use a trailing slash.*
- [x] **A2. Real 404 for missing pages.** Unknown addresses return HTTP 404
  with noindex instead of a 200 "not found" page. Fixes the "duplicate
  without user-selected canonical" entries. 💻 *Rec ✅*
- [x] **A3. Redirects for old-site addresses.** Map URLs from the previous
  website, and any that Search Console still lists, to the closest current
  page. 💻 *Rec ✅*
- [x] **A4. Production sitemap check.** Includes every active portfolio
  gallery and workshop, has accurate last-modified dates, and leaves out
  noindex pages. Fails the build loudly if galleries cannot be fetched,
  instead of only warning. 💻 *Rec ✅*
- [ ] **A5. Prerender portfolio galleries.** Build each active gallery as a
  static page, as location pages already are, for faster loads and easier
  crawling. 💻 *Rec ⚪*
- [ ] **A6. Image speed pass.** Modern formats (WebP or AVIF), responsive
  sizes, a priority hint for the hero image, and lazy loading below the
  fold. Helps Core Web Vitals on photo-heavy pages. 💻 *Rec ⚪*
- [x] **A7. Search Console cleanup.** After A1–A3 ship: resubmit the sitemap,
  click "Validate fix" on each indexing issue, and request indexing for the
  key pages. 🧑 *Rec ✅*

Notes:

## B. Page titles, descriptions and on-page basics

- [x] **B1. Rewrite titles and descriptions for pages that rank but rarely
  get clicked.** Starts with Wedding Services (position 7.9, 1.2%
  click-through) and the Locations hub (798 impressions, 0.3%). Name the
  place, for example "Rhode Island & Newport Wedding Florist", and give a
  reason to click. 💻 *Rec ✅*
- [x] **B2. Unique titles.** `/services` and `/services/weddings` currently
  share one title. Audit every page for duplicates. 💻 *Rec ✅*
- [x] **B3. Internal links.** Link location pages to matching portfolio
  galleries and venues, link galleries back to their town's page, and link
  the homepage and services pages to the priority towns. 💻 *Rec ✅*
- [x] **B4. Descriptive image alt text.** Portfolio images currently fall
  back to the couple's names. Use descriptions like "Garden rose bridal
  bouquet at Ocean House, Watch Hill" (venue, town, flowers). 🤝 *Rec ✅*
- [ ] **B5. FAQ section on Wedding Services.** Real questions: minimums,
  travel area, booking timeline, what is included. Answers long-tail
  searches. 🤝 *Rec ⚪*

Notes:

## C. Wedding and Newport content (the main ranking lever)

- [ ] **C1. Venue / real-wedding pages.** A new public page type, "[Venue]
  wedding flowers", built from a portfolio gallery. Shows venue, town,
  season, palette, photos, and vendor credits that link to the photographer
  and planner. Couples search venue names, and venues and photographers
  link to these pages. 💻 *Rec ✅*
- [ ] **C2. More gallery details in the admin.** Venue, town, season,
  photographer credit and palette on each portfolio gallery. C1, B3, B4 and
  structured data all use them. 💻 *Rec ✅ (needed for C1)*
- [x] **C3. Make priority location pages distinct.** Unique copy and real
  local weddings on Newport, Watch Hill, Narragansett, South Kingstown and
  Westerly, instead of one shared template. 🤝 *Rec ✅*
- [ ] **C4. Weak location pages.** Boston ranks at position 48 with 2 clicks
  in 16 months. Choose one:
  - [ ] Keep all 11 pages as they are
  - [x] Keep Boston but stop investing in it
  - [ ] Noindex Boston (still visible to visitors, hidden from Google)
  - [ ] Remove Boston and redirect it to the Locations hub

  Also review Providence, Bristol, Mystic and Stonington the same way.
  *Rec: remove Boston and redirect it, unless you actively want Boston
  weddings.* 💻
- [ ] **C5. Journal / planning articles.** For example: "What wedding flowers
  cost in Rhode Island", "Seasonal New England wedding flowers by month",
  "Newport mansion wedding florals". A simple admin-managed article page type.
  Brings long-tail traffic and gives other sites something to link to.
  Needs Becca's time for about one article a month. 🤝 *Rec ⚪*
- [ ] **C6. "Investment" or starting-price section.** Couples search for
  costs, and a starting price filters out leads that are a poor fit. A
  business decision first. 🤝 *Rec ⚪*

Notes:

## D. Structured data

- [x] **D1. Business details for a home studio.** The site's structured data
  currently publishes the home street address. Switch to a service-area
  business: no street address, and an `areaServed` that matches the towns
  you actually serve. Drop New York, Maine, New Hampshire and Vermont unless
  you serve them. Must match the Business Profile exactly (E1). 💻
  *Rec ✅*
- [x] **D2. Breadcrumbs.** Breadcrumb structured data on location, portfolio
  and venue pages, so Google shows a cleaner result. 💻 *Rec ⚪*
- [ ] **D3. Gallery and venue page markup.** Image and place details on C1
  pages. 💻 *Rec ⚪ (only if C1)*
- [ ] **D4. Review stars from your own testimonials.** Google does not show
  stars for reviews a business publishes about itself. 💻 *Rec ❌*

Notes:

## E. Google Business Profile and off-site presence

- [x] **E1. Service-area setup.** Hide the home address, list service areas
  that match the location pages, and set the primary category to "Florist"
  plus wedding-related secondary categories. 🧑 *Rec ✅*
- [ ] **E2. Review program.** A short review link sent after every wedding,
  plus a reply to every review. Choose one:
  - [ ] Manual: Becca sends the link
  - [ ] Automated: the CRM emails a review request a set number of days
    after the event date 💻

  *Rec: automated. Reviews are the biggest map-ranking factor you
  control.* 🤝
- [x] **E3. Weekly Business Profile activity.** New photos, a Post for each
  workshop and featured wedding, and a list of services. 🧑 *Rec ✅*
- [x] **E4. Venue preferred-vendor outreach.** A target list of venues in
  priority towns and an outreach email template. 🧑 *Rec ✅*
- [x] **E5. Vendor credit requests.** Ask photographers and planners to
  credit and link Black Begonia in their blog posts, ideally to the matching
  C1 page. 🧑 *Rec ✅*
- [ ] **E6. Wedding directory profiles.** Free listings on The Knot,
  WeddingWire and Zola. Decide on paid tiers later, using the "How did you
  hear about us" survey. 🧑 *Rec ⚪*
- [ ] **E7. Publication submissions.** Styled shoots and real weddings to
  Rhode Island Monthly Weddings, Junebug, Style Me Pretty and similar. 🧑
  *Rec ⚪*
- [ ] **E8. Pinterest business account.** Claim the website and pin every
  gallery, with pins linking to the gallery page. 🧑 *Rec ⚪*

Notes:

## F. Measurement and paid traffic

- [x] **F1. PostHog channel charts.** "Visitors by channel per week" and
  "Inquiry funnel by channel" on the Website journeys dashboard and in the
  Monday email. *Done 2026-12-21.*
- [x] **F2. GA4 setup.** Link Search Console, use the Traffic acquisition
  report with `generate_lead`, and check the channel groups. 🧑 *Approved;
  steps in the runbook.*
- [x] **F3. Campaign tag (UTM) convention and tagged links.** A written
  naming convention, and tagged links for the Business Profile, Instagram
  bio, Facebook, Meta ads, Pinterest, directories and email. 🧑 *Rec ✅*
- [x] **F4. Search Console baseline and monthly check.** Record today's
  numbers (clicks, impressions, Newport position, indexed pages), and add a
  monthly Search Console step to the reporting guide. 🧑 *Rec ✅*
- [ ] **F5. Ad landing page.** A focused page for Meta ads, and later Google
  Ads, such as "Newport & Rhode Island wedding flowers: check your date",
  with campaign tags. 💻 *Rec ⚪*
- [ ] **F6. Small Google Search Ads test.** "Wedding florist Newport RI" and
  similar searches, with a capped monthly budget, sent to F5. Measured with
  GA4 `generate_lead`. 🧑 *Rec ⚪ (costs money)*

Notes:

## G. Turning visits into inquiries

- [ ] **G1. Date-check prompts.** "Planning a Newport wedding? Check your
  date" on location, venue and gallery pages, linking to the wedding
  inquiry. 💻 *Rec ⚪*
- [ ] **G2. Inquiry form review.** Once the PostHog funnel has about 4–6
  weeks of data, review where people drop off and shorten the form if
  needed. 💻 *Rec ⚪ (later)*

Notes:
- One thing to note, I'd like to not implement venue level pages right now (C1) as I will need to gather some iinformation about that. For now it is out of scope.

---

**Scope recorded 2026-12-21** in [spec.md](../spec.md#scope). With C1 and
C2 out:
- B3 and D2 cover location, portfolio and gallery pages only (no venue
  pages).
- Galleries are tied to towns by a list of featured galleries on each
  location page in the site code, not by new database fields.
- E5 credit requests link to the gallery page.
- C4 is recorded as "keep Boston, no further work": no code change.
