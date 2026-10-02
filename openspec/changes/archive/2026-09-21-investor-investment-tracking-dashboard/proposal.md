# Proposal

## Why

The original concept ("Great feature list" conversation, captured in `docs/Features.md` and `docs/Decision Log.md`) asked for a way to prevent organizers from misusing or faking investment expenses. `docs/Decision Log.md` already resolved the scope of this honestly: real fraud prevention requires escrow, audited disbursement, and KYC — infrastructure this portfolio project explicitly does not build (see `docs/Product Idea.md`). What ships instead is a **designed UI concept** — a milestone-based spend visualization — framed truthfully as illustrative, never as a working financial control. This change specifies that page precisely, including the honesty constraint itself as a testable requirement so it can't quietly drift into an overclaim during implementation.

## What Changes

- New page `/investor/investments/:id` showing a specific `Investment`'s `expenseLedger` (per `docs/Data Model.md`) as a spend ledger and a milestone-based progress visualization.
- Explicit, visible UI copy on the page itself framing this as a transparency concept, not an audited guarantee — not just a footnote in documentation.

## Capabilities

### New Capabilities
- `investor/investment-tracking-dashboard`: the spend-ledger/milestone view for a single investment, including the mandatory honest-framing requirement.

### Modified Capabilities
(none — reads `Investment.expenseLedger` as already defined in `docs/Data Model.md` and written by `investor-sponsorship-tier-detail`)

## Impact

- New file: `src/pages/InvestorInvestmentTrackingDashboard.tsx` (or equivalent).
- Router: `src/router.tsx` — replace the `/investor/investments/:id` stub.
- Reads from the `useInvestmentsStore` introduced in `investor-sponsorship-tier-detail`'s design.md (do not read the static `investments` array directly — the store is the live source once that change lands).
