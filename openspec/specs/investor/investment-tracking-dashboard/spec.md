# investor/investment-tracking-dashboard

## Purpose

Gives an investor a designed, honestly-framed transparency view into how their expressed/confirmed investment's funds are represented as spent — explicitly a UI concept per `docs/Decision Log.md`, not a real audited fund-tracking system.

## Requirements

### Requirement: Spend ledger display
The system SHALL display every entry in the `Investment.expenseLedger` array (per `docs/Data Model.md`: `label`, `amountMock`, `milestoneReached`) for the investment matching the route's `:id`.

#### Scenario: Ledger with mixed milestone states
- **WHEN** an `Investment`'s `expenseLedger` has entries with `milestoneReached: true` and `false`
- **THEN** the page SHALL visually distinguish reached from not-yet-reached entries (e.g. a completed vs. pending visual state on each line item)

### Requirement: Milestone progress visualization
The system SHALL render a milestone-based progress visualization (a stepped timeline or equivalent) summarizing how many of the `expenseLedger` entries have `milestoneReached: true` out of the total.

#### Scenario: No spend yet
- **WHEN** every `expenseLedger` entry has `milestoneReached: false` (pre-event investment)
- **THEN** the visualization SHALL show 0 of N milestones reached, not an empty or broken state

### Requirement: Explicit non-audited framing
The page SHALL display, in visible UI copy (not only in code comments or documentation), text that this spend ledger is a designed transparency concept and is not an audited or verified guarantee of fund usage. This framing SHALL be present regardless of the investment's state — it is a constant disclosure, not conditional on anything going wrong.

#### Scenario: Framing copy is present
- **WHEN** the page renders for any `Investment`
- **THEN** the rendered page SHALL contain visible text conveying that this view is illustrative/conceptual, not an audited financial record — a reviewer reading only the rendered page (not the source) must be able to see this claim

### Requirement: Only confirmed sponsorships are tracked
Tracking SHALL be available only to the owning investor. For interest that's pending or declined, it SHALL explain that nothing is committed yet. Confirming a sponsorship SHALL create its spend plan. Milestones SHALL be reached as the event progresses (venue deposit when registration opens, kits before kickoff, prizes at results). The page SHALL show released vs committed and keep the disclosure that this is a designed concept.

#### Scenario: Just confirmed
- **WHEN** an organizer confirms a sponsorship for an event whose registration is open
- **THEN** the investor's tracking shows the venue deposit as reached and the other milestones pending
