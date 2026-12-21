# Surveys: 014-posthog-journey-analytics (T039)

Both surveys are PostHog popover surveys rendered by the SDK. They only reach
visitors whose analytics is on and who are on an eligible route: the client
sets `disable_surveys_automatic_display` whenever consent is off or the route
is excluded (FR-040, FR-041, research.md R12).

Neither survey asks for personal data (FR-042). Open-text fields carry a
"please don't include contact details" hint, and `before_send` scrubs emails,
phone numbers and tokens from every event, including survey responses.

## D1a: "Were you able to find what you were looking for?"

| Setting | Value |
|---|---|
| Name | Find what you were looking for |
| Type | Popover, position `left` (the consent notice is bottom-right) |
| Pages | URL regex: about, portfolio (incl. project pages), locations (incl. location pages), services, testimonials, workshops listing |
| Never on | `/inquiries*`, workshop reserve and terms pages, checkout, home, admin |
| Delay | 12 seconds after the page loads |
| Frequency | Once per visitor (default `once`): it is not shown again after it is answered or dismissed |
| Partial responses | On |

URL regex (matched against the browser URL):

```
blackbegoniaflorals\.com/(about|portfolio|locations|services|testimonials)(/[^?#]*)?([?#].*)?$|blackbegoniaflorals\.com/workshops/?([?#].*)?$
```

Questions:

1. **Were you able to find what you were looking for?** (single choice)
   - Yes
   - Partly
   - No
   - "Yes" ends the survey; "Partly" and "No" go to question 2.
2. **What were you looking for?** (open text, optional)
   - Hint: "A few words is plenty. Please don't include contact details."

Thank-you message: "Thank you, this helps us improve the site."

## D1b: "How did you hear about us?"

| Setting | Value |
|---|---|
| Name | How did you hear about us |
| Type | Popover, position `left` |
| Pages | URL contains `/inquiries/success` |
| Trigger | `inquiry_submitted` event (fires just before the success page loads) |
| Delay | 2 seconds, so the confirmation message is read first |
| Frequency | Once per visitor |
| Partial responses | On |

Question:

1. **How did you hear about us?** (single choice, with an open "Other")
   - Instagram
   - Facebook
   - Pinterest
   - Google search
   - The Knot
   - WeddingWire
   - Yelp
   - A friend or family member
   - A wedding venue or vendor
   - A workshop or event
   - Other (free text, hint: "Please don't include contact details.")

Thank-you message: "Thank you!"

The inquiry is already saved before the survey can appear, so the survey
cannot delay or affect it (FR-041, SC-009).

> `inquiry_submitted` reaches PostHog only after this branch is deployed. If
> the event trigger stops the draft from being saved or launched before then,
> D1b relies on the success-page URL alone, and the event trigger is added
> after the first real `inquiry_submitted` event arrives.

## Appearance (both)

| Token | Value |
|---|---|
| Background | `#ffffff` |
| Text | `#292524` |
| Border | `#e7e5e4` |
| Submit button | `#9f4f4b` with white text (about 5.7:1 contrast) |
| Rating/choice active | `#9f4f4b` |
| Font | `inherit` (site font) |
| Max width | `22rem` |

## Status

- Both surveys are created as **drafts** in PostHog project 833459. They are
  launched after the production deploy and a check that they appear only
  when analytics is on.
- **Approval**: the product owner approved the wording and placement in
  advance (validation.md). On 2026-12-20 they confirmed the D1a follow-up
  question and the D1b answer list, adding Pinterest, The Knot, WeddingWire
  and Yelp.
