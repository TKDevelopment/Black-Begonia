# Public access lockdown

Written 2026-12-31 from live policies, grants and function ACLs. No customer
records were read.

Status: both steps were applied to production on 2026-12-31, with the Angular
release deployed between them.

## Cause

Supabase default privileges grant `anon` full access to every new table and
`EXECUTE` on every new function in `public`. Tables without RLS were therefore
open to anyone with the public key. Function migrations ran
`revoke all ... from public`, which does not remove the separate `anon` grant.

## Findings

| Object | Exposure to `anon` | After |
| --- | --- | --- |
| `leads`, `lead_inspiration_urls` | Read every row | Insert only, limited columns |
| `canva_connections`, `canva_oauth_sessions` | Read/write, including the OAuth `access_token` and `refresh_token` columns | Service role only |
| `email_messages`, `email_events` | Read/write | Service role only |
| `catalog_items`, `tax_regions`, `document_templates` | Read/write | Active staff only |
| `floral_proposals` and its line item, component and shopping list tables | Read/write | Active staff only |
| `portfolio_galleries`, `portfolio_images` | Read/write (policies existed, RLS was off) | Read active and visible rows |
| `portfolio_images_duplicate` (unused copy) | Read/write | No browser access |
| Other CRM tables | Grants present, but RLS returned no rows | No grants |
| About 60 functions | Executable. Service-only functions such as `reconcile_workshop_stripe_event`, `create_workshop_seat_hold` and `finalize_project_proposal_revision` have no caller check | Four public workshop reads only |

## What each surface needs

| Surface | Role | Access |
| --- | --- | --- |
| Inquiry forms | `anon` | Insert `leads` and `lead_inspiration_urls` |
| Portfolio, locations, sitemap | `anon` | Select `portfolio_galleries`, `portfolio_images` |
| Workshop pages, server 404 check, sitemap | `anon` | `get_public_workshop_listing`, `_occurrence`, `_occurrence_route`, `_sitemap` |
| CRM | `authenticated` + staff role | Its tables through RLS; staff RPCs (unchanged) |
| Edge Functions | `service_role` | Bypasses RLS. Caller-token clients only run RPCs as signed-in staff |

Public sign-up is disabled in Supabase Auth. Keep it disabled: several
service-only functions can still be executed by any signed-in account.

## Deploy order

1. **Apply `20261231000000_lock_down_anon_access.sql`.** It does not depend on the
   Angular release and closes everything except lead reads.
   Check: portfolio, workshop pages, a test inquiry, and CRM catalog, tax regions
   and proposal builder.
2. **Deploy the Angular release.** It works before and after step 3.
   Check: submit one general and one wedding inquiry with an inspiration link.
   Both must appear in the CRM and send both emails.
3. **Apply `20261231010000_close_anon_lead_reads.sql`** once step 2 is live. Pages
   opened before step 2 cannot submit until refreshed; they show the existing
   error message and save nothing. Leads stay readable until this step, so keep
   the gap short, ideally a quiet hour the same day.
   Check: repeat the step 2 submissions and create a lead from the CRM.
4. **Confirm with the public key.** Expect `401` or `403`, never rows:

   ```sh
   curl -i "$SUPABASE_URL/rest/v1/leads?select=lead_id&limit=1" -H "apikey: $SUPABASE_ANON_KEY"
   ```

5. **Canva:** `canva_connections` was empty on 2026-12-31, so there are no stored
   tokens to revoke. If an earlier connection was removed, revoke it in Canva too.
6. **Review Supabase API logs** for unexpected reads of `leads`, `email_messages`
   and `canva_connections`, to decide whether anyone must be notified.

## Inspiration photos (not applied yet)

The `lead-inspiration-photos` bucket is public and its read policy covers everyone,
so anyone can list and open the photos. Only the CRM uploads and shows them.

1. Deploy the Angular release that opens photos through 10-minute signed URLs.
   Check that existing and newly uploaded photos open from a lead.
2. Apply `20261231020000_private_lead_inspiration_photos.sql`. It makes the bucket
   private and limits it to active staff. Files and saved links are not changed.
   Check the photos again, then confirm an old public link no longer opens. Cached
   copies can last about an hour.

If photos stop opening after step 2, confirm the release from step 1 is live and
refresh the CRM. Do not make the bucket public again.

## Rollback

Do not restore the old policies. If the forms fail after step 3, roll the site
forward to the step 2 release. If a CRM screen fails after step 1, add the missing
`authenticated` policy for that table.

## Adding public tables or functions later

New objects are no longer granted to `anon`. A migration for something public must
enable RLS and grant `anon` explicitly. For functions, keep
`revoke all ... from public`, because PostgreSQL still grants `PUBLIC` by default.
Then update the expected lists in `supabase/tests/public_access_boundaries.sql`.

## Tests

```sh
PGBIN="C:/Program Files/PostgreSQL/18/bin" node scripts/test-public-access-migrations.cjs
```

The script builds a disposable local cluster, reproduces the exposure, applies
both steps in order, and runs `supabase/tests/public_access_boundaries.sql`.
