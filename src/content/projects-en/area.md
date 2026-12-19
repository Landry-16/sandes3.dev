---
summary: "An “Action → REAction” automation platform: when an event happens on one service, AREA triggers a response on another."
role: Android app (Kotlin, Jetpack Compose)
coverAlt: "Three screens of the AREA Android app: the workflow list in light and dark, and a workflow's detail with its condition"
galleryAlts:
  - "A failed run: Discord refused the message, the next reaction stays pending"
---

AREA connects services together, like IFTTT or Zapier: a GitHub issue being opened (the Action) can send a Discord message (the REAction). A workflow is a versioned graph, run node by node.

## Architecture

- A single Spring Boot server started under three roles: `api`, `scheduler` and `worker`. They only talk through PostgreSQL, which also serves as the job queue.
- A worker that crashes loses its lease and another one takes the job over without replaying the nodes that already succeeded.
- The whole stack starts with Docker Compose, behind an HTTPS reverse proxy (Caddy).

## My part: the Android app

- Written in Kotlin with Jetpack Compose. It lists, enables, disables and monitors workflows, following the server's OpenAPI contract.
- The APK builds entirely inside Docker, with no Android SDK on the machine.
- Every screen is rendered and tested in light, dark and French (Robolectric), with ktlint and Android lint in CI.
