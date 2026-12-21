# Data Model: 015-seo-lead-growth

No database schema changes. The entities below are code-side types and
existing Supabase rows read by the site.

## LocationPageData (extended, `locations.data.ts`)

Existing fields are unchanged in shape. Text fields for Newport, Watch Hill,
Westerly, Narragansett and South Kingstown take the approved copy (Draft 3).
The meta description comes from Draft 1.

| Field | Type | Rule |
|---|---|---|
| `featuredGallerySlugs` | `string[]` | New. 0–3 gallery slugs, in display order. Every slug must exist in the known gallery list (unit test). Inactive galleries are skipped at runtime. |
| `featuredLabel` | `'Recent weddings' \| 'Nearby South County weddings' \| 'Nearby weddings'` | New, optional. Defaults to "Recent weddings". |

Values (Draft 2):

| Location slug | `featuredGallerySlugs` | `featuredLabel` |
|---|---|---|
| newport-ri-wedding-florist | julianne-james, nathan-kirsten, marie-brandon | Recent weddings |
| watch-hill-ri-wedding-florist | lindsay-matt | Recent weddings |
| westerly-ri-wedding-florist | emily-tim, kaeli-chuck, lindsay-matt | Recent weddings |
| narragansett-ri-wedding-florist | kaeli-chuck, emily-tim | Nearby South County weddings |
| south-kingstown-ri-wedding-florist | kaeli-chuck, lindsay-matt | Nearby South County weddings |
| bristol-ri-wedding-florist | melanie-robert | Recent weddings |
| mystic-ct-wedding-florist | virginia-eddy | Nearby weddings |
| stonington-ct-wedding-florist | virginia-eddy | Nearby weddings |
| others | `[]` | — |

**Gallery → location (reverse lookup)**: the gallery page's "More [Town]
weddings" link goes to the location whose `featuredLabel` is "Recent
weddings" (the default) and whose list contains the slug. "Nearby" lists are
ignored, so a Westerly wedding never links to South Kingstown. If more than
one location qualifies, the first in `LOCATION_PAGES` order wins: Lindsay &
Matt → Watch Hill (before Westerly). Results: Emily & Tim and Kaeli & Chuck →
Westerly; Julianne & James, Nate & Kirsten and Marie & Brandon → Newport;
Melanie & Robert → Bristol. Virginia & Eddy and the MA galleries show no
link. A unit test asserts these results.

## Portfolio gallery (existing Supabase row, read only)

`portfolio_galleries`: `slug`, `couple_names`, `venue` (e.g. "Ocean House,
Watch Hill RI"), `cover_image_url`, `is_active`, `description`.
`portfolio_images`: `alt_text`, `view_order`, `is_visible`.

**Alt-text rule** (display only):
`alt = isPlaceholder(alt_text) ? \`Wedding flowers at ${venue} by Black Begonia Florals\` : alt_text`,
where `isPlaceholder` is empty or matches `/gallery image \d+$/i`. If `venue`
is empty, fall back to `${couple_names} wedding flowers by Black Begonia
Florals`.

## ServiceAreaBusiness (`JsonLdService.setLocalBusiness`)

- `@type` `Florist`. Keep `name`, `url` (via `siteUrl('/')`), `telephone`,
  `image` and `sameAs`.
- `address`: only `addressLocality: 'Hope Valley'`, `addressRegion: 'RI'` and
  `addressCountry: 'US'`. No `streetAddress`, and no `postalCode`, since the
  ZIP would point to the home.
- `areaServed`: the 16 approved places (Draft 5) as `City` objects with
  their state. Must match the Business Profile.

## URL rules

See [contracts/seo-urls.md](contracts/seo-urls.md).
