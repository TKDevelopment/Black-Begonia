# Consent UI Mockup: 014-posthog-journey-analytics (T023)

Text wireframes of the implemented design in
`src/app/shared/components/public/analytics-preferences/`. Palette: white
surface, ink `#292524`, line `#e7e5e4`, accent `#b8615d`, primary button and
focus ring `#9f4f4b`.

## Notice: desktop (≥ 640px)

Fixed bottom-right, 1rem from the edges, width `min(24rem, 100vw - 2rem)`
(was a wide banner).

```
                                   ┌────────────────────────────────┐
                                   │ Privacy-restricted analytics   │
                                   │ We measure how our public pages│
                                   │ are used, including privacy-   │
                                   │ masked session recordings. No  │
                                   │ advertising, and you can opt   │
                                   │ out anytime.                   │
                                   │                                │
                                   │ [Keep enabled] [Disable analytics]
                                   │                   Preferences  │
                                   └────────────────────────────────┘
```

- In opt-in regions the title is **Your analytics choice**, the body says
  analytics is off and typed text is always hidden in recordings, and the
  buttons read **Enable analytics** and **Keep analytics off** (spec 010
  wording kept).
- **Preferences** is a text link that opens the dialog.

## Notice: mobile (< 640px)

An inset bottom sheet, 0.75rem from the left, right and bottom edges, at most
33vh tall and scrollable if the text wraps.

```
┌──────────────────────────────┐
│ Privacy-restricted analytics │
│ We measure how our public    │
│ pages are used, including …  │
│ [Keep enabled] [Disable …]   │
│                 Preferences  │
└──────────────────────────────┘
```

## Preferences dialog

Centered modal, width `min(30rem, 100%)`, dimmed backdrop.

```
┌──────────────────────────────────────────┐
│ PRIVACY CHOICES                       ✕  │
│ Analytics Preferences                    │
├──────────────────────────────────────────┤
│ Website analytics            [On] (●──)  │
│ One choice covers everything listed      │
│ below.                                   │
│                                          │
│ ┌ Global Privacy Control is active ──┐   │  (only when GPC is on;
│ │ in this browser, so analytics stays│   │   the switch is disabled)
│ └ off regardless of this setting. ───┘   │
│                                          │
│ Helps Black Begonia see which public     │
│ pages lead to inquiries. CRM, payment,   │
│ login and password pages are never       │
│ measured.                                │
│                                          │
│ What's measured                          │
│ • Pages visited and clicks               │
│ • Session recordings, with anything      │
│   you type hidden                        │
│ • Optional short surveys                 │
│ • Website errors                         │
│                                          │
│ Measured with Google Analytics and       │
│ PostHog (U.S.-hosted). Advertising       │
│ features are permanently off.            │
│                                          │
│ ▸ Black Begonia staff                    │  (collapsed <details>)
├──────────────────────────────────────────┤
│ Privacy Policy                           │
└──────────────────────────────────────────┘
```

- The single switch is Option A from the clarify session: one choice covers
  GA4, PostHog events, recordings, heatmaps and surveys.
- The status pill repeats the switch state as text ("On" / "Off").
