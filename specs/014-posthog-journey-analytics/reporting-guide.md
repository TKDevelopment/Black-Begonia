# Website Reporting Guide

How to read what visitors do on blackbegoniaflorals.com, and which tool to
open for which question. Everything in PostHog is anonymous: a visitor is a
random ID, never a name or email.

## Which tool answers which question

| Question | Open |
|---|---|
| How many people visit? Where do they come from (Google, Instagram, ads)? | **Google Analytics** |
| Which campaigns bring inquiries? | **Google Analytics** |
| What path did visitors take before they inquired? | **PostHog** → Website journeys |
| Where do people give up on the way to an inquiry? | **PostHog** → Website journeys (funnel) |
| What did a visitor actually see and click? | **PostHog** → Session replay |
| Which parts of a page get clicked or ignored? | **PostHog** → Heatmaps (toolbar) |
| What do visitors say? | **PostHog** → Surveys |

Google Analytics stays the source for traffic and campaign totals. The two
tools count slightly differently, so their visitor numbers won't match
exactly. That's expected.

## The "Website journeys" dashboard

[Open the dashboard](https://us.posthog.com/project/833459/dashboard/2537063)

1. **Inquiry funnel by type**: out of the visitors who reached the site,
   how many looked at services or the portfolio, started an inquiry form,
   and sent it, split into wedding and general inquiries. The biggest drop
   between two steps is where to look first.
2. **Weekly visitors and inquiries**: visitors, forms started and
   inquiries sent, per week.
3. **Key clicks per week**: "Inquire" and "Book" buttons, phone and email
   taps, and social links.
4. **Pages viewed: inquirers vs. everyone else**: which kinds of pages
   people who inquired looked at, next to visitors who didn't. Pages that
   stand out for inquirers are the ones worth improving and linking to.
5. **Paths to a sent inquiry**: the pages visitors went through before
   reaching the inquiry success page.

## Saved groups and recordings

- **Cohorts** (People → Cohorts):
  - *Submitted an inquiry*: sent an inquiry in the last 180 days.
  - *Viewed weddings 2+ times*: opened the wedding services page at least
    twice in 90 days. These are serious wedding shoppers. Compare how many
    of them go on to inquire.
- **Saved recordings** (Session replay, pinned):
  - *Ended in inquiry*: watch a few each month to see what convinced people.
  - *Rage clicks*: someone clicked the same spot again and again. It
    usually means something looked clickable and wasn't, or was slow.
  - Typed text in forms is always hidden in recordings.

## Surveys

- *Find what you were looking for*: on content pages. "Partly" and "No"
  answers come with a short note on what was missing. Read those first.
- *How did you hear about us*: after an inquiry is sent. This is the most
  direct word-of-mouth and wedding-directory signal you have (The Knot,
  WeddingWire and others).

Results: Surveys → pick a survey → Results.

## Emails you'll get

- **Every Monday morning** (14:00 UTC): a snapshot of the "Website journeys"
  dashboard goes to both owners. To change the people or the day, open the
  dashboard in PostHog and choose **Subscribe**.
- **"Tracking health: no visitors last week"**: if a whole week passes with
  no visitors recorded, Tristan gets an email. On a live site that almost
  always means tracking broke, not that nobody visited. Check the site's
  `/ingest` requests and the latest deploy.

## Read the numbers with care

- **Small numbers swing.** With a few inquiries a week, one more or one less
  looks like a big change. Compare months, not days, and look for patterns
  over 6–8 weeks before changing the site.
- **Not every visitor is counted.** Visitors who turn analytics off, use
  Global Privacy Control, or block trackers are not in PostHog. The share
  you see is real behavior, but not a full head count.
- **Weddings are planned slowly.** Someone may visit several times over
  weeks before inquiring. The funnel allows 30 days between steps, and a
  visitor who switches phone or browser looks like two people.
- **Seasons matter.** Compare the same season year to year rather than
  month to month.

## Monthly 15-minute routine

1. Open **Website journeys**. Note the funnel's biggest drop.
2. Watch 3–5 recordings from **Ended in inquiry** and 3–5 from
   **Rage clicks**.
3. Read new survey answers.
4. Write down one change to try (a clearer button, a missing link, better
   photos on a page), make it, and check the same numbers next month.
