# Quickstart and Runbooks: 015-seo-lead-growth

## 1. Developer checks (before deploy)

```bash
npm run test:sitemap
npx ng test --watch=false --browsers=ChromeHeadless
npx tsc -p tsconfig.app.json --noEmit
npm run build:prod   # with SUPABASE_URL / SUPABASE_ANON_KEY set, as on Netlify
```

In the build output:
- `dist/black-begonia/browser/about/index.html` has `<link rel="canonical"
  href="https://blackbegoniaflorals.com/about/">`, and its internal links end
  with `/`.
- `src/sitemap.xml`: every `<loc>` ends with `/`, and gallery URLs are
  present.

## 2. Post-deploy checks (browser, DevTools → Network, Preserve log, Doc filter)

Automated requests get a Cloudflare challenge, so do these in a browser.

| Visit | Expect |
|---|---|
| `/about` | 301 → `/about/` 200 (unchanged Netlify behavior) |
| `/portfolio/emily-tim` | 301 → `/portfolio/emily-tim/` 200 |
| `/portfolio/emily-tim/` | 200, canonical ends with `/` |
| `/portfolio/not-a-gallery/` | 404, page shows "This page is not available." |
| `/this-does-not-exist` | 301 → slash form, then 404 |
| `http://www.blackbegoniaflorals.com/about` | 301 → `https://blackbegoniaflorals.com/about`, then → `/about/` |
| Newport location page | New copy, 3 gallery cards; Glen Manor labeled as nearby |
| A featured gallery | "More Newport weddings" link at the bottom |
| `/admin` (signed in) | CRM navigation works normally |

Validate structured data at https://search.google.com/test/rich-results for
the homepage, the Newport page and one gallery. Expect a Florist with no
street address, and breadcrumbs.

## 3. Search Console (A7, F4)

1. **Baseline**: recorded 2026-12-21 in [validation.md](validation.md).
2. **Old-URL list (A3)**: checked 2026-12-21. None found, so no redirect map.
3. **After deploy**: Sitemaps → resubmit `sitemap.xml`. Pages → open each
   issue → **Validate fix**. URL inspection → **Request indexing** for the
   homepage, Wedding Services, Locations and the five priority location
   pages.
4. **Monthly (add to the reporting guide)**: compare clicks, impressions,
   Newport position and indexed pages with the baseline.

## 4. PostHog (after deploy)

- Update the insight "Paths to a sent inquiry": end point
  `https://blackbegoniaflorals.com/inquiries/success/` (now with a slash).
  The agent can do this over the PostHog connection.
- Expect `/about` and `/about/` as separate rows in page reports around the
  switch-over date. Annotate the deploy date on the dashboard.

## 5. Cloudflare rule (R6)

Rules → Redirect Rules → Create (Single Redirect):
- **When**: `(not ssl) or (http.host eq "www.blackbegoniaflorals.com")`
  (`http.request.scheme` is not a valid field; `not ssl` means plain http)
- **Then**: Dynamic, expression
  `concat("https://blackbegoniaflorals.com", http.request.uri.path)`, status
  301, preserve query string.

Check: `http://www.blackbegoniaflorals.com/about` goes to
`https://blackbegoniaflorals.com/about` in one hop.

## 6. Google Business Profile (E1, E3)

**Setup (once)**:
1. Business information → Location: remove or hide the address ("I deliver
   goods and services to my customers", no storefront).
2. Service areas: the 16 places in Draft 5, matching the site exactly.
3. Categories: primary **Florist**. Secondary: **Wedding service**, **Event
   planner** if it fits, **Flower designer** if offered in the list.
4. Website: `https://blackbegoniaflorals.com/?utm_source=google&utm_medium=organic&utm_campaign=gbp`.
5. Services: bridal bouquets, ceremony florals, reception centerpieces,
   installations, event flowers, workshops.

**Weekly (about 10 minutes)**: add 3–5 new photos with the venue name in the
caption; add one Post (a featured wedding or an upcoming workshop); reply to
any new review.

## 7. Outreach (E4, E5)

- Build a target list: 3–5 venues each in Newport County, Washington County
  and southeastern CT. Note each venue's events contact and whether it keeps a
  preferred-vendor list.
- Send the Draft 6 venue email. Follow up once after 2 weeks.
- After each wedding, send the Draft 6 vendor-credit email to the
  photographer and planner, linking the gallery page (with trailing slash).

## 8. GA4 (F2)

1. Admin → Product links → Search Console links → Link → choose the
   property. Reports → Library → publish the Search Console collection.
2. Reports → Acquisition → Traffic acquisition → set the event column to
   `generate_lead` → Save as "Traffic → inquiries".
3. Admin → Data display → Channel groups: confirm `paid_social` maps to Paid
   Social (default).

## 9. Campaign tags (F3)

Use the table in Draft 7 for every shared link. Update the Instagram bio,
Facebook button, Business Profile website, Meta ad URL parameters and email
signature.
