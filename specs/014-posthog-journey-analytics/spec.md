# Feature Specification: PostHog Journey Analytics

**Feature Branch**: `014-posthog-journey-analytics`

**Created**: 2026-12-20

**Status**: Draft — scope selected; clarification in progress

**Input**: User description: "Integrate PostHog on the public website to understand how visitors move through and interact with the site (user journeys, session replay, heatmaps), staying within PostHog's free monthly allowances, with a feature checklist the product owner uses to select which PostHog capabilities are in scope." Later addition: "Revamp the privacy-restricted analytics popup to be sleeker, cleaner and narrower horizontally, and revamp the Analytics Preferences modal to be cleaner."

## Clarifications

### Session 2026-12-20

- Q: Which PostHog capabilities are in scope? → A: As selected in
  [checklists/posthog-features.md](checklists/posthog-features.md): US Cloud
  hosting; first-party reverse proxy; autocapture; custom events; paths;
  funnels; trends and dashboards; Web Analytics dashboard; Web Vitals;
  retention, lifecycle and stickiness; cohorts; alerts and scheduled reports;
  session replay (inputs masked, minimum duration, console logs, network
  timing; no full-text masking, no sampling); heatmaps; rage/dead clicks;
  surveys (exit/"did you find it" and post-inquiry "how did you hear about
  us"); error tracking; GA4 kept alongside PostHog; UTM attribution;
  notebooks. Out: cookieless mode, feature flags, experiments, data warehouse,
  data pipelines.
- Q: How should journeys that end in an inquiry be identified (G2)? → A:
  Anonymous conversion analysis plus non-identifying inquiry attributes on the
  conversion event (e.g., inquiry type, broad region). Linking a journey to
  the CRM lead is deferred to a later spec.
- Q: Visitor profiles: none, or anonymous? → A: Create a visitor profile keyed
  only to a random identifier, with no personal data, so retention, cohort and
  lifecycle reports work while visitors stay anonymous.
- Q: Any related UI changes? → A: Redesign the first-visit analytics notice to
  be sleeker, cleaner and noticeably narrower, and redesign the Analytics
  Preferences modal to be cleaner.
- Q: Should session recordings have their own on/off choice? → A: No. One
  switch covers all analytics (GA4 and PostHog, including session
  recordings); the notice and modal state that recordings are included.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See which journeys lead to inquiries (Priority: P1)

As the florist, I can see the common paths visitors take from their entry page
to a submitted inquiry (or to leaving), where they drop off, and how wedding,
general and workshop inquirers differ, so I can improve the pages and calls to
action that matter most.

**Why this priority**: Journey-to-inquiry insight is the main reason for adding
PostHog; GA4 already covers aggregate acquisition and conversion counts.

**Independent Test**: With consent granted, browse several public pages and
submit a test inquiry of each type; confirm the journeys appear in path and
funnel reports in the correct order, the conversion event carries its inquiry
type, and no personal data appears anywhere.

**Acceptance Scenarios**:

1. **Given** a consenting visitor browses home → services → portfolio →
   inquiry and submits, **When** the florist opens the journey report filtered
   to journeys ending in an inquiry, **Then** that sequence appears with step
   counts and drop-off.
2. **Given** the saved inquiry funnel, **When** the florist views it for a date
   range and breaks it down by inquiry type, **Then** conversion and drop-off
   rates are shown per step and per type.
3. **Given** visitors who did and did not submit inquiries, **When** the
   florist compares the two groups, **Then** differences in pages viewed and
   engagement are visible without any visitor being named.
4. **Given** a visitor navigates into the CRM, client portal, login, proposal,
   or payment pages, **When** that navigation happens, **Then** no PostHog data
   is captured for those pages.

---

### User Story 2 - Watch real visits and see where people click (Priority: P2)

As the florist, I can watch privacy-masked replays of public visits, including
only those that ended in an inquiry, and view click, scroll and movement
heatmaps, so I can spot confusing layouts, ignored calls to action and
frustration (rage clicks, dead clicks).

**Why this priority**: Explains *why* journeys drop off; depends on the P1
foundation and consent handling.

**Independent Test**: With consent granted, complete a visit that includes
typing into the inquiry form; confirm the replay plays back, form input is
masked, very short visits are not recorded, and the page heatmap reflects the
clicks.

**Acceptance Scenarios**:

1. **Given** a consenting visitor fills in the inquiry form, **When** the
   replay is viewed, **Then** typed values are masked.
2. **Given** a visit shorter than the minimum recording length, **When** it
   ends, **Then** no replay is kept.
3. **Given** a visitor declines analytics, **When** they browse, **Then** no
   replay, heatmap or event data is recorded.
4. **Given** a public page, **When** the florist opens its heatmap, **Then**
   click, scroll-depth and movement data from consenting visits is shown.

---

### User Story 3 - Ask visitors quick questions (Priority: P3)

As the florist, I can ask a short on-site question on key pages ("Were you
able to find what you were looking for?") and a "How did you hear about us?"
question after an inquiry, so I learn what visitors could not find and which
channels bring inquiries.

**Why this priority**: Useful context, but adds visible UI and needs approved
copy.

**Independent Test**: Trigger each survey as a consenting visitor; dismiss one
and answer the other; confirm responses appear in PostHog, dismissal is
remembered, and inquiry submission is unaffected.

**Acceptance Scenarios**:

1. **Given** a consenting visitor on an eligible page, **When** the survey
   conditions are met, **Then** a dismissible survey appears without covering
   the inquiry form or primary calls to action.
2. **Given** a visitor has just submitted an inquiry, **When** the confirmation
   is shown, **Then** the optional "How did you hear about us?" question is
   offered and skipping it has no effect on the inquiry.
3. **Given** a visitor dismissed or answered a survey, **When** they return,
   **Then** the same survey is not shown again.

---

### User Story 4 - Visitor privacy choices are honored, in a cleaner UI (Priority: P1)

As a visitor, my Analytics Preferences choice and Global Privacy Control
signal apply to PostHog exactly as they apply to GA4, and the notice and
preferences screens are compact, clear and easy to use.

**Why this priority**: Session replay is more invasive than GA4; the consent
model from spec 010 is a hard prerequisite, and its wording must now describe
recordings and surveys.

**Independent Test**: Repeat spec 010's consent-state test matrix (U.S.
default, non-U.S./unknown opt-in, GPC, opt-out, opt-in, expiry, corruption)
and confirm PostHog follows each outcome; review the redesigned notice and
modal on desktop and mobile, by keyboard and with a screen reader.

**Acceptance Scenarios**:

1. **Given** GPC is detected or the visitor opted out, **When** they browse,
   **Then** PostHog sends no requests.
2. **Given** an opted-out visitor opts in, **When** they continue browsing,
   **Then** capture begins without backfilling earlier activity.
3. **Given** a first-time visitor on desktop, **When** the analytics notice
   appears, **Then** it is a compact card no wider than 24rem (384px) that
   does not cover the main navigation or primary calls to action.
4. **Given** the same visitor on a phone, **When** the notice appears, **Then**
   it fits the screen width without horizontal scrolling and leaves most of
   the page visible.
5. **Given** a visitor opens Analytics Preferences, **When** the modal
   appears, **Then** the current choice, the on/off control, what is measured
   (including recordings) and the privacy policy link are clear at a glance,
   and the staff-browser option is visually secondary.

### Edge Cases

- Ad blockers or tracking prevention block PostHog (even through the proxy):
  the site works normally; data is simply incomplete.
- PostHog or the proxy is slow or unavailable: no effect on page load,
  navigation or inquiry submission.
- Consent changes mid-session: capture starts or stops immediately, including
  any replay in progress and any open survey.
- Server-rendered or prerendered entry: nothing is captured and no notice
  flashes incorrectly until consent is resolved in the browser.
- Very low traffic: reports may be too sparse to draw conclusions; reporting
  guidance must say so.
- A free allowance is reached mid-month: capture pauses; the site is
  unaffected.
- Console messages or errors contain personal data: they are scrubbed before
  sending.
- A visitor submits two inquiries: each conversion counts; inquiry attributes
  never include free text.
- Staff-marked browsers: excluded from PostHog as they are from GA4.

## Requirements *(mandatory)*

### Functional Requirements — Foundation

- **FR-001**: PostHog MUST load and capture only on public marketing routes
  already eligible for analytics under spec 010; CRM admin, client portal,
  authentication, proposal, payment and checkout routes MUST be excluded.
- **FR-002**: PostHog MUST obey the existing Analytics Preferences consent
  model (regional defaults, GPC, opt-in/opt-out, 12-month validity) and the
  staff-browser exclusion, with no separate or weaker consent path. A single
  analytics choice governs GA4 and every PostHog capability, including
  session recordings, heatmaps and surveys; there is no separate recordings
  toggle.
- **FR-003**: Before consent is granted, PostHog MUST NOT send requests or set
  cookies or similar storage.
- **FR-004**: Captured data MUST NOT include form-field values, email
  addresses, phone numbers, names, payment data, passcodes or authentication
  tokens; URLs MUST be stripped of sensitive query parameters.
- **FR-005**: Each consenting visitor MUST have a profile keyed only to a
  random identifier, with no personal data, so retention, lifecycle and
  cohort reports work. Visitors MUST NOT be linked to a CRM lead or named
  person.
- **FR-006**: PostHog or proxy failure, delay or blocking MUST NOT affect
  public content, navigation, portfolio viewing, contact actions or inquiry
  submission.
- **FR-007**: The PostHog project MUST use the free plan with billing limits
  and usage alerts on every product so usage cannot generate charges; any
  paid add-on requires a later approved spec.
- **FR-008**: Development and preview environments MUST NOT send data to the
  production PostHog project.
- **FR-009**: The public privacy policy MUST be updated before production
  activation to describe PostHog, what it collects (events, session
  recordings, heatmaps, surveys, errors), US hosting, retention and visitor
  choices.
- **FR-010**: Advertising, remarketing and data-sale/sharing integrations MUST
  remain disabled.
- **FR-011**: Page experience (Core Web Vitals) MUST NOT regress beyond spec
  010's thresholds (FR-054) after PostHog is added.
- **FR-012**: GA4 MUST remain in place. GA4 is the source of truth for
  acquisition, Search Console and headline conversion counts; PostHog is the
  source of truth for journeys, replays, heatmaps, surveys and front-end
  errors. This split MUST be documented for the florist.
- **FR-013**: Data MUST be hosted in PostHog's US region.
- **FR-014**: PostHog traffic MUST be routed through a first-party path on the
  website's own domain.

### Functional Requirements — Journey analytics

- **FR-020**: Pageviews, page leaves, clicks and form submissions on eligible
  pages MUST be captured automatically, without form values.
- **FR-021**: Named custom events MUST cover at least inquiry submitted,
  gallery/portfolio image opened, phone/email link tapped and workshop
  checkout clicked, reusing spec 010's event dictionary names where they
  overlap.
- **FR-022**: The inquiry-submitted event MUST carry only approved,
  non-identifying attributes: inquiry type (wedding, general, workshop) and
  broad region if available. Names, contact details, dates, budgets and
  free-text fields MUST NOT be attached.
- **FR-023**: The florist MUST have saved reports for: paths ending in an
  inquiry; an inquiry funnel broken down by inquiry type; converters vs
  non-converters comparison; trends of key interactions; a "Website
  journeys" dashboard; the Web Analytics overview; Web Vitals by page; and
  retention/lifecycle/stickiness.
- **FR-024**: The florist MUST be able to create cohorts (e.g., "viewed
  weddings 2+ times", "submitted an inquiry") and use them in reports and
  replay filters.
- **FR-025**: The florist MUST receive alerts or scheduled email summaries for
  at least the inquiry funnel and free-plan usage.
- **FR-026**: UTM and referrer attribution MUST be captured using spec 010's
  campaign naming convention.

### Functional Requirements — Behavior visualization

- **FR-030**: Session replay MUST be enabled for consenting visitors on
  eligible pages only, MUST mask all text inputs, and MUST skip visits shorter
  than a minimum length (default 5 seconds). On-page text is not masked.
  Recording is not sampled.
- **FR-031**: Replays MUST include console logs and network request timing,
  but no request or response bodies or headers; console content MUST be
  scrubbed of personal data.
- **FR-032**: The florist MUST be able to filter replays to visits that ended
  in an inquiry, by inquiry type, and by frustration signals.
- **FR-033**: Click, scroll-depth and movement heatmaps MUST be available for
  eligible pages from consenting visits only.
- **FR-034**: Rage clicks and dead clicks MUST be detected and searchable.
- **FR-035**: If replay volume approaches the free allowance, the owner MUST
  be alerted; sampling may then be enabled without a new spec.

### Functional Requirements — Surveys and errors

- **FR-040**: An optional "Were you able to find what you were looking for?"
  survey MAY run on product-owner-approved pages; it MUST be dismissible, MUST
  NOT cover the inquiry form or primary calls to action, and MUST NOT appear
  again once dismissed or answered.
- **FR-041**: An optional "How did you hear about us?" question MUST be
  offered only after a successful inquiry submission and MUST NOT delay or
  affect the inquiry.
- **FR-042**: Survey questions and answer options MUST be approved by the
  product owner; surveys MUST NOT request personal data.
- **FR-043**: Front-end errors on eligible pages MUST be captured, linked to
  the replay where one exists, and scrubbed of personal data.

### Functional Requirements — Consent UI redesign

- **FR-050**: The first-visit analytics notice MUST be redesigned as a compact
  card no wider than 24rem (384px) on desktop, with shorter copy, one clear
  primary and one secondary action, and a link to open Analytics
  Preferences.
- **FR-051**: On screens narrower than 640px, the notice MUST fit within the
  viewport with no horizontal scrolling and MUST NOT cover more than about a
  third of the screen height.
- **FR-052**: The Analytics Preferences modal MUST be redesigned to be cleaner
  and narrower than today. It MUST show the current state and a single clear
  on/off choice, a brief plain-language summary of what is measured that
  explicitly states session recordings and surveys are included, the GPC status when active,
  the staff-browser option as a visually secondary section, and a privacy
  policy link.
- **FR-053**: Notice and modal wording MUST be updated to cover both GA4 and
  PostHog (no longer Google-only) and approved by the product owner before
  implementation.
- **FR-054**: The redesigned notice and modal MUST keep or improve current
  accessibility: keyboard operable, focus trapped in the modal and returned on
  close, Escape closes, screen-reader labels, WCAG AA contrast, and visible
  focus states.
- **FR-055**: The redesign MUST match the public site's existing visual style
  (typography, palette, radii) and MUST NOT change consent logic or stored
  preference behavior.
- **FR-056**: Product-owner approval of the redesigned notice and modal
  (mockup or preview build) MUST be recorded before release.

### Constitution Alignment *(mandatory)*

- **Surface**: Public website (Angular, SSR/prerender), the shared analytics
  notice/preferences component, privacy-policy content, and Netlify
  configuration (first-party proxy, content security policy). No CRM admin
  portal, client portal or Supabase changes.
- **Product Owner Approval**: Required and recorded for feature selection
  (done: checklist), notice/modal design and copy, survey copy, and
  privacy-policy text before implementation/release.
- **Brownfield Preservation**: Preserve all GA4 behavior, consent logic and
  stored preferences, SEO metadata, sitemap, SSR/prerendering, inquiry
  submission, CRM, auth, proposal, workshop and payment flows. Authorized
  changes: PostHog integration, consent-UI visual redesign and copy,
  privacy-policy content, Netlify proxy/CSP.
- **Supabase Security**: No tables, RLS, storage or Edge Functions affected.
- **Schema Migration**: None.
- **Standalone Edge Functions**: None.
- **Testing Expectations**: Angular unit tests for the PostHog service
  covering consent gating, route exclusion, staff-browser exclusion, SSR
  safety, failure handling and the inquiry-event attribute allow-list;
  updated unit tests for the redesigned notice/modal (states, actions,
  focus, Escape). No PostgreSQL integration tests. Manual validation record
  against production PostHog for consent states, masking, survey behavior
  and proxy.
- **Sensitive Data**: Inquiry form values, emails, phone numbers, names,
  budgets, dates and any payment or authentication data are never captured;
  replay masks inputs; console content is scrubbed; CRM/payment routes are
  excluded entirely.
- **Proposal Workflow**: Not affected.
- **Git Publication**: AI agents MUST NOT run `git commit`, `git push`, or
  commit/push-capable automation.

### Key Entities

- **Anonymous visitor profile**: random identifier only; holds first-touch
  attribution and behavioral history; no personal data.
- **Event**: a pageview, page leave, click, form submit or named interaction
  on an eligible public page.
- **Inquiry conversion event**: "inquiry submitted" with inquiry type and
  broad region only.
- **Session recording**: a masked reconstruction of one visit, kept about one
  month on the free plan.
- **Survey response**: an answer to an approved question, not linked to a
  named person.
- **Saved report / cohort / dashboard**: definitions owned by the florist.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The florist can answer "what do visitors typically view before
  submitting a wedding inquiry, and where do most drop off?" in under 5
  minutes without developer help.
- **SC-002**: 100% of tested consent states produce the same capture/no-capture
  outcome for PostHog as for GA4.
- **SC-003**: 0 instances of form values or personal data found in a review of
  at least 20 recordings and 50 events, including inquiry conversion events.
- **SC-004**: $0 PostHog charges in each of the first 3 months.
- **SC-005**: No Core Web Vital moves out of its "good" classification after
  release.
- **SC-006**: 0 captured events or recordings from excluded routes during
  validation.
- **SC-007**: The redesigned notice is at most 24rem wide on desktop (down
  from about 34rem) and has no horizontal overflow at 320px width.
- **SC-008**: A first-time visitor can find and change their analytics choice
  in 2 clicks or fewer from any public page.
- **SC-009**: Survey display never blocks inquiry submission in validation
  (0 failures across desktop and mobile).

## Assumptions

- Monthly traffic is well below PostHog's free allowances (per 2026 pricing
  guides: about 1M events, 5,000 web recordings, 1,500 survey responses and
  100k exceptions per month; verify on PostHog's pricing page).
- Anonymous visitor profiles fit inside the free event allowance at current
  traffic.
- The spec 010 consent system, route-exclusion rules and staff-browser flag
  are reused; only their visual design and wording change.
- One production PostHog project; dev/preview are disabled or use a separate
  project.
- Spec 010 FR-056 (which put session replay and heatmaps out of scope) is
  superseded for PostHog by this spec once approved.

## Out of Scope

- Linking a visitor journey to a CRM lead or named person (possible later
  spec, alongside income/expense reporting).
- Cookieless mode, feature flags, A/B experiments, data warehouse sources,
  data pipelines/destinations.
- Tracking in the CRM admin portal, client portal, login, proposal or payment
  pages.
- Paid PostHog plans or add-ons (e.g., group analytics).
- Advertising, remarketing, or selling/sharing visitor data.
- Mobile app analytics.
- Changes to consent logic, regional defaults or preference storage.
