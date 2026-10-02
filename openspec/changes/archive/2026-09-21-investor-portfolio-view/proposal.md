# Proposal

## Why

`docs/Page Specs - Investor.md` ("Portfolio view") calls for an aggregate view across every event an investor has backed — the natural landing point after multiple `investor-sponsorship-tier-detail` interactions. It exists only as a router stub.

## What Changes

- New page `/investor/portfolio` showing an aggregate stats row plus a per-event breakdown table across all of the investor's `Investment` records.
- Each row links into that investment's `investor-roi-report` (when available) or `investor-investment-tracking-dashboard`.

## Capabilities

### New Capabilities
- `investor/portfolio-view`: the aggregate cross-investment view.

### Modified Capabilities
(none)

## Impact

- New file: `src/pages/InvestorPortfolioView.tsx` (or equivalent).
- Router: `src/router.tsx` — replace the `/investor/portfolio` stub.
- Reads all `Investment` records for the current investor from `useInvestmentsStore` (from `investor-sponsorship-tier-detail`).
