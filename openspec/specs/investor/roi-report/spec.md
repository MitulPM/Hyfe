# investor/roi-report

## Purpose

Closes the post-event value-reporting loop for investors/sponsors that `docs/Problem Statement.md` found no existing platform provides.

## Requirements

### Requirement: ROI snapshot display
The system SHALL display the `Investment.roiSnapshot` fields (`impressions`, `engagement`, `leadsMock`) for the investment matching the route's `:id`.

#### Scenario: Report requested for a live/upcoming event's investment
- **WHEN** the associated `Event.status` is not `"past"`
- **THEN** the page SHALL show a "not yet available" state instead of a zeroed or fabricated report, per the requirement below

### Requirement: Report availability gated to concluded events
The system SHALL only present the ROI report as available once the associated `Event.status` is `"past"`.

#### Scenario: Event has concluded
- **WHEN** the associated `Event.status` is `"past"`
- **THEN** the page SHALL render the full `roiSnapshot` display

### Requirement: Tier comparison
The report SHALL show the investment's purchased `tier` (name and `amountMock`) alongside the `roiSnapshot`, so the investor can judge value received against what was paid.

#### Scenario: Tier context shown
- **WHEN** the report renders for a concluded event
- **THEN** the page SHALL display the tier name and `amountMock` in the same view as the `roiSnapshot` numbers, not on a separate page requiring navigation

### Requirement: The organizer's report, plus your numbers
The ROI page SHALL show the same report model as the organizer's report and public link, plus the sponsor's package, cost per builder reached, and cost per talent lead (finalists or better). It SHALL be available only for the owner's confirmed sponsorships.

#### Scenario: Same numbers
- **WHEN** the organizer's report says 18 builders registered
- **THEN** the sponsor's ROI page for that event also says 18
