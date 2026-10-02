# Spec Delta

## Purpose

Gives an investor a single aggregate view across every event they've backed, so they don't have to revisit each investment individually to understand overall deployment.

## ADDED Requirements

### Requirement: Aggregate summary row
The system SHALL display a summary of total `amountMock` deployed and the count of `Investment` records for the current investor, computed by summing/counting all of that investor's records regardless of `status`.

#### Scenario: Investor has no investments yet
- **WHEN** the current investor has zero `Investment` records
- **THEN** the page SHALL show an explicit empty state, not a summary row showing "0" with no explanation

### Requirement: Per-event breakdown table
The system SHALL list one row per `Investment` record showing the associated event's title, the tier purchased, `amountMock`, `status`, and the associated `Event.status`.

#### Scenario: Row links to the right detail page
- **WHEN** the associated `Event.status` is `"past"`
- **THEN** that row SHALL link to `/investor/investments/:id/report`
- **WHEN** the associated `Event.status` is not `"past"`
- **THEN** that row SHALL link to `/investor/investments/:id` (the tracking dashboard) instead, since the ROI report is not yet available per `investor-roi-report`'s gating requirement
