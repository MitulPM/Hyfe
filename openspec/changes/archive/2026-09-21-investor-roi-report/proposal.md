# Proposal

## Why

`docs/Problem Statement.md` found that $9 of every $10 sponsorship dollars goes unmeasured, and no platform surveyed closes the loop on reporting value back to sponsors post-event — a confirmed gap. `docs/Page Specs - Investor.md` ("ROI / visibility report") sketches this; it exists only as a router stub.

## What Changes

- New page `/investor/investments/:id/report` showing an `Investment.roiSnapshot` (per `docs/Data Model.md`: `impressions`, `engagement`, `leadsMock`) once the associated event has concluded.
- Comparison of the actual snapshot against the tier the investor purchased.

## Capabilities

### New Capabilities
- `investor/roi-report`: the post-event ROI/visibility report for a single investment.

### Modified Capabilities
(none)

## Impact

- New file: `src/pages/InvestorRoiReport.tsx` (or equivalent).
- Router: `src/router.tsx` — replace the `/investor/investments/:id/report` stub.
- Reads `Investment` (via `useInvestmentsStore` from `investor-sponsorship-tier-detail`) and the associated `Event`.
