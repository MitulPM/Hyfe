# Proposal

## Why

`docs/Problem Statement.md` confirms this is the sharpest validated white-space feature: sponsor discovery today is a fully manual cold-email grind (MLH's own guide: "email the CEO, wait 1-2 weeks, follow up 3 times"). `docs/Page Specs - Organizer.md` ("Sponsor / investor matching page") describes the organizer-side needs editor and interested-parties list; this change specifies exactly what "needs" means as data and the accept/decline interaction precisely.

## What Changes

- New page `/organizer/events/:id/sponsors` with a needs editor (which `sponsorshipTiers` to promote, described in terms of visibility/mentor-access framing already captured per-tier in `Event.sponsorshipTiers.perks`).
- Interested-parties list: every `Investment` record for the event with `status: "interested"`, with accept (→ `status: "confirmed"`) / decline actions.
- Entry point to the shareable QR/link generator (built as a separate capability, `organizer/investor-qr-signup-link` — this page links to it, does not duplicate it).

## Capabilities

### New Capabilities
- `organizer/sponsor-investor-matching`: the interested-parties review/respond flow for a given event.

### Modified Capabilities
(none)

## Impact

- New file: `src/pages/OrganizerSponsorMatching.tsx`.
- Reads/writes `Investment` records per `docs/Data Model.md`.
- Router: `src/router.tsx` — replace the `/organizer/events/:id/sponsors` stub.
- No new dependencies.
