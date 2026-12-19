---
summary: "A reading club where people read one book together, a chapter a day, without spoilers: a PWA and a native iPhone app."
role: Design and development
coverAlt: "Three screens of the Amers PWA: the club's welcome, today's chapter, and an amer revealed after reading"
galleryAlts:
  - "The reading ritual: the chapter's closed door, the feeling, then leaving an amer"
---

Readers leave “amers” (a note, a quote, a prediction, a photo) at the spot in the book where they stopped. Other people's only open once you have read that far.

The first circle, **Misérables 365**, reads one chapter of *Les Misérables* a day for a year.

## Two apps, one backend

- **The PWA** (React, Vite) installs and works offline, with a demo mode that runs without any service.
- **The iPhone app** (SwiftUI) follows the same journey, the same rules and the Figma mockups: several circles, invite code or link, sign-in with a code sent by email.
- A shared Supabase backend that can run locally, with access rules in the database.

## Quality

- Reader, host and onboarding journeys tested end to end with Playwright, with axe accessibility audits.
- Data wiped from the device on sign-out and account deletion.
