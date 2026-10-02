# investor/dashboard-widgets

## Purpose

Defines the investor-specific widgets rendered inside the shared dashboard shell, so an investor sees a relevant at-a-glance summary immediately after landing on `/dashboard`.

## Requirements

### Requirement: Portfolio summary widget
The dashboard SHALL show a widget summarizing the current investor's total `amountMock` deployed across all their `Investment` records (from `useInvestmentsStore`) and the count of those records.

#### Scenario: Investor with no investments
- **WHEN** the current investor has zero `Investment` records
- **THEN** the widget SHALL show a designed empty/zero state (e.g. "No investments yet — discover events") rather than a bare "₹0"

### Requirement: New matching events widget
The dashboard SHALL show up to 3 events where `isUnderservedRegion` is `true` and `status` is not `"past"`, as a quick link list into `/events/:id`.

#### Scenario: Fewer than 3 matching events exist
- **WHEN** fewer than 3 underserved-region, non-past events exist in the seed data
- **THEN** the widget SHALL show however many exist (including zero, with an empty state) rather than erroring or padding with unrelated events

### Requirement: Widgets reflect live store state
Both widgets SHALL re-render to reflect a new `Investment` created via `investor-sponsorship-tier-detail`'s `expressInterest` action without requiring a page reload, since both read from `useInvestmentsStore` rather than the static seed array.

#### Scenario: Investor expresses interest then returns to dashboard
- **WHEN** the investor expresses interest in a tier on `investor-sponsorship-tier-detail` and then navigates to `/dashboard` via client-side routing (no full page reload)
- **THEN** the portfolio summary widget SHALL reflect the new investment's `amountMock` and incremented count

### Requirement: Honest investor home
The investor dashboard SHALL show committed and pending totals and reports ready. It SHALL list open events matching the investor's focus areas, labelled as such, or say there are none and fall back to underserved-region events. It SHALL list the investor's sponsorships with status.

#### Scenario: No focus match
- **WHEN** no open event matches the investor's focus areas
- **THEN** the section says so and shows open tier-3/4/5 city events instead
