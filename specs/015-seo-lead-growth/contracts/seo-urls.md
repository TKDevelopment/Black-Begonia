# Contract: Public URLs, Redirects, Status Codes and Metadata

What the public site promises to search engines and visitors after spec 015.
Each row is a testable rule.

## 1. Canonical address

| Rule | Example |
|---|---|
| Origin is `https://blackbegoniaflorals.com` | — |
| Path ends with `/`; the root is `/` | `/locations/newport-ri-wedding-florist/` |
| No query string or fragment in canonical, `og:url`, breadcrumbs, structured data or sitemap | — |
| Every page URL the app emits comes from `siteUrl(path)` | `siteUrl('/about') === 'https://blackbegoniaflorals.com/about/'` |
| Internal `href`s from `routerLink` end with `/` before any `?` or `#` | `/workshops/spring-series/2027-04-10/reserve/?x=1` |

## 2. Responses by request

| Request | Response | Hops |
|---|---|---|
| `https://…/<prerendered>/` | 200 (Netlify static) | 0 |
| `https://…/<prerendered>` | 301 → `/<prerendered>/` (Netlify) | 1 |
| `https://…/portfolio/<active-slug>/` | 200 (SSR) | 0 |
| `https://…/portfolio/<active-slug>` | 301 → slash form (SSR) | 1 |
| `https://…/portfolio/<unknown-or-inactive>/` | 404 + `noindex,nofollow`, not-found design | 0 |
| `https://…/locations/<unknown>/` | 404 + `noindex,nofollow` | 0 |
| `https://…/workshops/<slug>/` with `seoStatus=redirect` | 308 → target with slash (existing behavior, now slash-terminated) | 1 |
| `https://…/<any unknown path>/` | 404 + `noindex,nofollow` | 0 |
| `http://` or `www.` + path | 301 → `https://blackbegoniaflorals.com` + path (Cloudflare), then the rows above | ≤ 2 |
| `/ingest/*`, `/api/*` | Unchanged (spec 014 proxy, region API) | — |
| `/admin*`, `/pay*`, `/login`, `/password-recovery`, `/change-password`, `/workshop-booking/*` | No slash redirect from the server | — |
| Non-GET/HEAD requests | No slash redirect | — |
| Any redirect | Keeps the query string (campaign tags) | — |

Handler order in `src/server.ts`: ingest → region API → workshop
`seoStatus` → trailing slash → render (with 404 wrap).

## 3. 404 marker

- The not-found view writes `<meta name="robots" content="noindex,nofollow">`
  and `<meta name="bb-status" content="404">` during server rendering.
- `withNotFoundStatus(response)`: if the HTML contains the marker, it returns
  the same body and headers with status 404. Otherwise it returns the
  response unchanged.
- In the browser (client-side navigation), the marker has no effect.

## 4. Metadata

- Every indexable route has a unique `<title>` (≤ 60 characters) and meta
  description (≤ 160 characters). A unit test over `ROUTE_META` and
  `LOCATION_PAGES` fails on a duplicate or an over-length value.
- Values come from [drafts.md](../drafts.md) Draft 1 (approved).

## 5. Structured data

- `Florist` business: no `streetAddress` or `postalCode`. `areaServed` lists
  the 16 approved places.
- `BreadcrumbList` on location pages, the locations hub, the portfolio list,
  gallery pages and general services. Every `item` URL comes from
  `siteUrl()`.

## 6. Sitemap (`/sitemap.xml`)

- Every `<loc>` is a canonical address (section 1).
- Includes all prerendered indexable routes, active galleries and indexable
  workshops.
- Excludes noindex and redirecting URLs.
- A production build (Supabase environment present) fails if galleries or
  workshops cannot be fetched.
