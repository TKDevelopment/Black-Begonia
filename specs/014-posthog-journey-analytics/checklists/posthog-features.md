# PostHog Feature Selection: 014-posthog-journey-analytics

**Purpose**: The product owner checks each PostHog capability that should be
in scope for this spec. Unchecked items become Out of Scope.
**Created**: 2026-12-20
**Feature**: [spec.md](../spec.md)

**How to use**: Change `[ ]` to `[x]` for anything you want. Where an item has
options, also check the one option you want. Add notes after `Notes:` as
needed.

**Legend**
- **Free**: the monthly free allowance, from 2026 third-party pricing guides.
  Verify on posthog.com/pricing before relying on it.
- **Rec**: my recommendation for Black Begonia. ✅ include · ⚪ optional ·
  ❌ skip for now.

---

## A. Foundation (required for any PostHog use; pre-checked)

- [x] **A1. PostHog Cloud on public marketing pages only.** Uses the same
  route rules as GA4. CRM, client portal, login, proposal and payment pages
  are excluded. *Rec ✅ required*
- [x] **A2. Reuse the existing Analytics Preferences consent.** U.S.
  default-on with opt-out, opt-in elsewhere, GPC honored, 12-month validity.
  *Rec ✅ required*
- [x] **A3. Anonymous visitors only.** No person profiles for anonymous
  traffic, so nothing links a visitor to a name. *Rec ✅*
- [x] **A4. Free-plan billing guardrails.** Billing limits and usage alerts on
  each product. *Rec ✅ required*
- [x] **A5. Privacy policy update** for PostHog. *Rec ✅ required*
- [ ] **A6. Hosting region.** Choose one:
  - [X] US Cloud
  - [ ] EU Cloud (Frankfurt)

  *Rec: US Cloud, since the audience is mostly U.S.*
- [X] **A7. Reverse proxy through Netlify.** PostHog requests are sent through
  your own domain, so ad blockers drop less data. It is a small Netlify
  config change. *Rec ⚪*
- [ ] **A8. Cookieless mode.** No cookies or local storage; visitor counts
  are less accurate, and some features (replay, journeys across visits) are
  weaker. *Rec ❌, because consent already covers storage*

## B. Journey and product analytics
*Free: about 1M events per month, shared by everything in this section.*

- [X] **B1. Autocapture.** Automatically records pageviews, page leaves,
  clicks and form submits, with no form values. It powers most of the items
  below. *Rec ✅*
- [X] **B2. Custom named events.** For example "Inquiry submitted", "Gallery
  image opened", "Phone link tapped" and "Workshop checkout clicked". These
  can reuse the GA4 event dictionary from spec 010. *Rec ✅*
- [X] **B3. User paths.** Shows the routes visitors take before and after a
  given page; this is the core "user journey" view. *Rec ✅*
- [X] **B4. Funnels.** Step-by-step conversion and drop-off, e.g. landing →
  services → inquiry → submitted. *Rec ✅*
- [X] **B5. Trends and dashboards.** Charts over time, plus a saved
  "Website journeys" dashboard. *Rec ✅*
- [X] **B6. PostHog Web Analytics dashboard.** A GA4-style overview
  (visitors, sources, top pages, devices, bounce). *Rec ⚪, as it overlaps
  GA4*
- [X] **B7. Web Vitals monitoring.** Real-visitor page speed (LCP, INP, CLS)
  for each page. *Rec ⚪*
- [X] **B8. Retention, lifecycle and stickiness.** Shows how often visitors
  return. *Rec ⚪; of limited value for a low-frequency purchase like wedding
  flowers*
- [X] **B9. Cohorts.** Saved visitor groups, e.g. "viewed weddings 2+ times".
  *Rec ⚪*
- [X] **B10. Alerts and scheduled report emails.** *Rec ⚪*

## C. Behavior visualization

- [X] **C1. Session replay.** Masked playback of real visits.
  *Free: about 5,000 web recordings per month; 1-month retention on the free
  plan.* *Rec ✅*
  - [X] C1a. Mask **all** text inputs. *Rec ✅*
  - [ ] C1b. Also mask all on-page text, not just inputs. *Rec ❌, as it makes
    replays hard to read; inputs-only is usually enough*
  - [X] C1c. Minimum recording length, to skip sessions under a few seconds.
    *Rec ✅*
  - [ ] C1d. Sampling, to record only a percentage of sessions. *Rec ❌ at
    current traffic; revisit if you get near 5k per month*
  - [X] C1e. Record console logs in replays, to help debugging. *Rec ⚪*
  - [X] C1f. Record network request timing in replays (no bodies or headers).
    *Rec ⚪*
- [X] **C2. Heatmaps.** Click maps, scroll-depth maps and movement maps,
  viewed with the PostHog toolbar on the live site. *Rec ✅*
- [X] **C3. Rage-click and dead-click detection.** Frustration signals that
  you can filter and search. *Rec ✅; it comes with autocapture*

## D. Visitor feedback

- [X] **D1. Surveys.** On-site pop-up or embedded questions, e.g. "Did you
  find what you were looking for?". *Free: about 1,500 responses per month.*
  *Rec ⚪; it adds UI on the public site and needs copy approval*
  - [X] D1a. Exit or "were you able to find…" survey on key pages
  - [X] D1b. Post-inquiry "How did you hear about us?" question

## E. Experimentation

- [ ] **E1. Feature flags.** Turn public-site features on or off without a
  deploy. *Free: about 1M requests per month.* *Rec ❌ for now*
- [ ] **E2. A/B experiments.** Compare page or CTA variants against
  conversion. *Rec ❌ for now; low traffic makes results slow to become
  reliable*

## F. Reliability

- [X] **F1. Error tracking.** Captures front-end JavaScript errors from real
  visitors, linked to replays. *Free: about 100k exceptions per month.*
  *Rec ⚪; useful, and it can overlap with any existing error tooling*

## G. Data and integrations

- [X] **G1. GA4 relationship.** Choose one:
  - [X] Keep GA4 and add PostHog (GA4 for acquisition and Search Console;
    PostHog for journeys and replay). *Rec ✅*
  - [ ] Replace GA4 with PostHog. *This would remove spec 010's work; not
    recommended*
- [X] **G2. Identify visitors who submit an inquiry.** Links the anonymous
  journey to the CRM lead, so you could see "this lead looked at X before
  inquiring". *Rec ❌ for now; it is a significant privacy change that needs
  privacy review and a stronger disclosure*
- [] **G3. Data warehouse sources.** Syncs Supabase or Stripe data into
  PostHog for joined reporting. *Rec ❌; it touches CRM and payment data*
- [ ] **G4. Data pipelines and destinations.** Forwards events to other tools.
  *Rec ❌*
- [X] **G5. UTM and campaign attribution** in PostHog, using spec 010's
  campaign naming convention. *Rec ✅; it comes with autocapture*
- [X] **G6. Notebooks.** Write-ups in PostHog that mix charts and replays.
  *Rec ⚪; free and no implementation effort*

## H. Explicitly out of scope (confirm)

- [x] Tracking in the CRM admin portal, client portal, login, proposal and
  payment pages
- [x] Paid add-ons (group analytics, extra retention, etc.)
- [x] Advertising or remarketing integrations
- [x] Mobile app analytics

---

## Notes

**Resolved 2026-12-20**: G2 is limited to anonymous conversion analysis plus
non-identifying inquiry attributes; CRM lead linking is deferred. A3 is
amended: visitors get anonymous profiles keyed only to a random ID. See
spec.md → Clarifications.

Notes:
- A note regarding G2, I would like to identify journeys which leads to an inquiry. That is impactful data to acquire to see how users are engaging and seeing how typical engagements lead to submitted inquiries. Maybe if we can not attribute identifiable data to the user journey that ends in inquiry? That might be better? I'd like to get your thoughts on it. 

