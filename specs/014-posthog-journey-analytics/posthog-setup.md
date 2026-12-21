# PostHog Setup Runbook: 014-posthog-journey-analytics

Project **833459** ("Black Begonia – Production"), US Cloud,
`https://us.posthog.com`. Settings below were applied on 2026-12-20 through the
PostHog MCP connection unless marked as a manual step.

## 1. Key and environment (T015)

- The project token (`phc_…`) is public by design and is not a secret. It is
  read at build time from `POSTHOG_PROJECT_KEY` by `set-env.cts`.
- **Netlify**: `POSTHOG_PROJECT_KEY` is set for the **Production** deploy
  context only (done by the product owner). Deploy previews, branch deploys
  and local builds get an empty key, so PostHog never loads there.
- The SDK also requires `environment.production` and the production origin
  (spec 010 checks), so a leaked key on another host still sends nothing.
- Never put a personal API key (`phx_…`) in the frontend or in Netlify build
  variables.

## 2. Reverse proxy and CSP

PostHog requests go through the site's own domain:

| Path | Target |
|---|---|
| `/ingest/static/*` | `https://us-assets.i.posthog.com/static/:splat` |
| `/ingest/*` | `https://us.i.posthog.com/:splat` |

**Where the proxy runs**: `src/posthog-proxy.ts`, called first by the SSR
handler in `src/server.ts`. The Angular runtime serves every path through a
Netlify Edge Function on `/*`, and Edge Functions run before any
`_redirects` or `netlify.toml` rule. A redirect-only proxy is never reached:
the first deploy answered `/ingest/*` with the site's HTML and a 200 status,
and nothing reached PostHog. The rules at the top of `public/_redirects` are
only a fallback in case SSR is ever turned off.

The proxy forwards the method, body, query string and the visitor's IP
(for PostHog's country lookup, as without a proxy). It drops the site's
cookies, and it answers 502 if PostHog can't be reached rather than
returning the page HTML.

**Check after any deploy**: in DevTools, the response of `/ingest/e/` must
be short JSON, not `<!doctype html>`.

The CSP allows `https://us.posthog.com` and `https://us-assets.i.posthog.com`
in `script-src`, `connect-src` and `style-src` (toolbar), plus
`worker-src 'self' blob:` for the recording worker.

## 3. Project settings (T037)

| Setting | Value |
|---|---|
| Name | Black Begonia – Production |
| Authorized URLs (toolbar, heatmaps) | `https://blackbegoniaflorals.com` |
| Session recording | On; sample rate 100%; minimum duration 5 s |
| Recording masking | All inputs masked (`maskAllInputs`); the SDK masks too |
| Network capture in recordings | Timing only; no headers, no bodies |
| Console log capture | On (the inquiry forms log only `safeErrorSummary`) |
| Heatmaps, dead clicks | On |
| Web vitals / performance | On |
| Exception autocapture | On (also scrubbed in `before_send`) |
| Surveys | On |
| Event retention | 12 months |
| Recording retention | 30 days |

**Console-capture decision**: kept on. The audit in this spec removed every
console line in the public inquiry flow that could print visitor data
(`safeErrorSummary` keeps only error name, code and status). Recordings only
start on eligible routes for consenting visitors.

## 4. Surveys (T040)

Created as **drafts** on 2026-12-20, per [surveys.md](./surveys.md):

| Survey | Link |
|---|---|
| D1a Find what you were looking for | https://us.posthog.com/project/833459/surveys/01a296e1-9fa1-0000-6a35-52f71686e6d0 |
| D1b How did you hear about us | https://us.posthog.com/project/833459/surveys/01a296e1-a11a-0000-0e55-4cc92f84cb61 |

**Launch steps (after the production deploy)**:

1. Visit the site with analytics on and complete a test inquiry. Confirm
   `inquiry_submitted` appears in PostHog Activity.
2. In each survey, click **Launch**.
3. Check D1a appears on a service page after about 12 seconds, bottom-left,
   and never on `/inquiries/*` form pages. Dismiss it and reload: it must not
   return.
4. Check D1b appears on the success page after a test inquiry.
5. With analytics turned off, confirm neither survey appears.

## 5. Billing guard (manual, product owner)

PostHog bills only what goes past the free tier, and only if a card is on
file. In **Organization settings → Billing**:

1. **Decision (2026-12-20)**: stay on the free plan with **no card on
   file**. Without a card PostHog can't bill; it stops ingesting past the
   free allowance instead. If a card is ever added, set every product's
   billing limit to **$0** first.
2. Turn on usage alerts at about **80%** of the free allowance for events,
   recordings, survey responses and exceptions (FR-035).

Free allowances (approx.): 1M events, 5,000 recordings, 1,500 survey
responses and 100K exceptions per month.

## 6. Netlify integration

Connected in PostHog by the product owner with a Netlify personal access
token. Supabase is intentionally not connected.

## 7. Turning PostHog off

- **Fast**: clear `POSTHOG_PROJECT_KEY` in Netlify production and redeploy.
  GA4 keeps working.
- **Data**: delete persons or recordings in PostHog if a visitor asks; no
  identifying data is stored against them.
