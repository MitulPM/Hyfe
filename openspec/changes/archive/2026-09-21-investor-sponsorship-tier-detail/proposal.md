# Proposal

## Why

`docs/Problem Statement.md` found that what sponsorship actually buys is currently invisible/manual — organizers cold-email sponsors with ad hoc pitches rather than a standard, browsable offer. `docs/Page Specs - Investor.md` ("Sponsorship tier / package detail") already sketches this; it exists only as a router stub. This change makes precise what an investor sees and can do at this page.

## What Changes

- New page `/investor/events/:id/sponsor` showing an event's `sponsorshipTiers` (per `docs/Data Model.md`) as comparable packages.
- "Express interest" action per tier, writing an `Investment` record with `status: "interested"`.
- Already-expressed-interest state: re-visiting shows status instead of the action again.

## Capabilities

### New Capabilities
- `investor/sponsorship-tier-detail`: the tier-comparison page and the express-interest action.

### Modified Capabilities
(none)

## Impact

- New file: `src/pages/InvestorSponsorshipTierDetail.tsx` (or equivalent).
- Router: `src/router.tsx` — replace the `/investor/events/:id/sponsor` stub.
- Writes a new `Investment` entry (see `docs/Data Model.md`); this change defines the write shape other investor changes (`investment-tracking-dashboard`, `roi-report`, `portfolio-view`) read from — those specs should treat `Investment.status`/`expenseLedger`/`roiSnapshot` as already defined by `docs/Data Model.md`, this change only adds the UI that creates the initial `"interested"` record.
