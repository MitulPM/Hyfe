# Proposal

## Why

The investor role's dashboard widgets already have a working Phase 1 implementation (`InvestorDashboard` in `src/pages/Dashboard.tsx`), but were never formalized as an OpenSpec capability and currently read the static seed `investments` array rather than the `useInvestmentsStore` introduced later in this batch (`investor-sponsorship-tier-detail`). This change specifies the correct target behavior precisely and closes that staleness gap.

## What Changes

- Formalize the investor dashboard widget set: portfolio summary (total deployed, event count) and new-matching-events list (underserved-region events).
- Widgets SHALL read from `useInvestmentsStore` (live, session-mutable) instead of the static `investments` array, so an investment expressed via `investor-sponsorship-tier-detail` is immediately reflected on the dashboard without a refresh.

## Capabilities

### New Capabilities
- `investor/dashboard-widgets`: the investor-specific widget content rendered inside the shared dashboard shell (`common/dashboard-shell`, a different capability — this one covers only the widget content, not the nav/shell chrome around it).

### Modified Capabilities
(none — `common/dashboard-shell` is a separate capability owned by a different batch; this change does not alter the shell itself)

## Impact

- Modifies `src/pages/Dashboard.tsx`'s existing `InvestorDashboard` function (or extracts it to its own file) to read from `useInvestmentsStore`.
- Depends on `investor-sponsorship-tier-detail`'s `useInvestmentsStore` — implement that change first, or this one's store dependency doesn't exist yet.
