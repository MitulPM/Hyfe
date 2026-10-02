# Proposal

## Why

`docs/Features.md` names this an "outright innovation" — an outbound channel for organizers to bring in sponsors themselves, rather than only waiting to be discovered. `docs/Page Specs - Organizer.md` ("Investor signup landing") specifies the route `/invest/:eventId?ref=organizer` and its behavior at a high level; this change specifies the exact QR/link generation and the landing page's auto-signup logic precisely, since it's the one flow in the app entered from *outside* an existing session.

## What Changes

- A "Generate investor QR/link" control on `organizer/sponsor-investor-matching`'s page, producing a shareable URL `/invest/:eventId?ref=organizer` rendered as both a copyable link and a QR code image.
- New landing page at that route: shows event context ("You've been invited to back [Event]"), a minimal signup form (firm name, focus areas), and on submit either creates a new `InvestorProfile` + `Investment` (status `"interested"`) or recognizes a returning mock session.
- On submit, redirects into that event's sponsorship-tier page (`investor/sponsorship-tier-detail`, a separate capability).

## Capabilities

### New Capabilities
- `organizer/investor-qr-signup-link`: QR/link generation plus the outside-entry landing page and its auto-signup behavior.

### Modified Capabilities
(none)

## Impact

- New file: `src/pages/InvestorSignupLanding.tsx`, rendered under `BareLayout` (no dashboard chrome, since the visitor has no session yet) per `docs/Page Specs - Organizer.md`.
- Router: `src/router.tsx` — replace the `/invest/:eventId` stub.
- New dependency: `qrcode.react` (already selected and installed per `docs/Tech Stack.md` — not a new addition, just the first change to actually use it).
- Writes new `InvestorProfile` and `Investment` records per `docs/Data Model.md`.
