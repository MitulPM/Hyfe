# organizer/post-event-report

## Purpose

Closes the sponsor-reporting loop `docs/Problem Statement.md` found no existing platform addresses, by generating a summary of an event's outcome and value delivered to sponsors from already-available data.

## Requirements

### Requirement: Only available post-event
The report page SHALL only be accessible (rendering real content, not a placeholder) when `Event.status` is `"past"`.

#### Scenario: Organizer visits before the event ends
- **WHEN** `Event.status` is anything other than `"past"`
- **THEN** the page SHALL show a "available after the event concludes" state instead of a report with incomplete or misleading data

### Requirement: Report content sourced from existing fields only
The report SHALL show: attendance (`registeredCount` / `capacity`), the top 3 entries from `Event.leaderboard`, and aggregated `impressions`/`engagement`/`leadsMock` summed across the event's `Investment` records with `status: "confirmed"`. It SHALL NOT claim any metric not derivable from `docs/Data Model.md`'s existing fields.

#### Scenario: Event with no confirmed sponsors
- **WHEN** the event has zero `Investment` records with `status: "confirmed"`
- **THEN** the sponsor-value section SHALL show zeroes/empty state rather than omitting the section entirely, so the report's shape stays consistent across events

### Requirement: Sponsor-facing shareable framing
The page SHALL offer a distinct, shareable version of the same data framed for an external sponsor audience (e.g., emphasizing reach/ROI over internal organizer metrics), reachable from `organizer/sponsor-investor-matching`'s confirmed-sponsors section.

#### Scenario: Sharing the report
- **WHEN** the organizer clicks "share with sponsors" from this page or from the sponsor-matching page
- **THEN** the system SHALL provide the shareable version (a distinct view/route or a toggle on the same page — implementer's choice, documented in design if a design.md is added) rather than sharing the organizer-internal view verbatim

### Requirement: One derived report
The organizer report, the public sponsor link and the investor ROI page SHALL read one model derived from Hyfe's records:
- builders registered, and the share from tier-3+ cities
- teams, and how many were auto-grouped
- projects shipped
- skills in the room
- the published top three with projects
- talent leads (finalists or better)
- updates posted

Organizer-reported impressions SHALL be labelled as estimates.

#### Scenario: Labelled estimate
- **WHEN** a confirmed sponsorship carries reported impressions
- **THEN** the report shows them as "estimated (organizer-reported, not measured by Hyfe)"
