# investor/event-discovery

## Purpose

Lets an investor/sponsor discover hackathons open for backing across independent organizers, with an explicit path to surface events in underserved (tier-3/4/5) cities — the confirmed white-space gap in `docs/Problem Statement.md`.

## Requirements

### Requirement: Filterable event feed
The system SHALL list `Event` records (per `docs/Data Model.md`) with `status` of `"upcoming"`, `"registration-open"`, or `"live"` (a past event cannot be sponsored), filterable by `mode`, `city`, `theme`, and a size range derived from `capacity`.

#### Scenario: Default view excludes past events
- **WHEN** the investor lands on `/investor/discover` with no filters applied
- **THEN** the result list SHALL contain only events whose `status` is not `"past"` or `"judging"`

#### Scenario: No results for the current filter combination
- **WHEN** the applied filters match zero events
- **THEN** the page SHALL show an explicit empty state suggesting the investor loosen filters, not a blank list

### Requirement: Underserved-region filter is prominent
The system SHALL provide a filter toggle for `Event.isUnderservedRegion` that is visually distinct and positioned separately from the other filter controls (size/theme/location/mode), not nested inside a generic "more filters" collapse.

#### Scenario: Underserved-region toggle applied
- **WHEN** the investor enables the underserved-region toggle
- **THEN** the result list SHALL contain only events where `isUnderservedRegion` is `true`, and the toggle's on-state SHALL remain visibly distinguishable from the other filters (not just another checkbox in the same visual group)

### Requirement: Result card reach summary
Each result card SHALL display the event's city, `cityTier`, mode, and a reach indicator derived from `capacity`/`registeredCount` (e.g. "163 registered of 200 capacity"), so an investor can gauge audience size without opening the event.

#### Scenario: Card shows registration fill
- **WHEN** a result card renders for an event with `capacity: 200` and `registeredCount: 163`
- **THEN** the card SHALL display both numbers (or an equivalent fill indicator) directly on the card, not only after navigating into the event

### Requirement: Backable events, ranked by fit
Discovery SHALL list only events that can still be sponsored (upcoming, registration open or closed) and rank them by how many of the investor's focus areas their theme falls under, then by date. Filters (tier-3/4/5 cities, mode, city, theme) SHALL live in the URL. Each card SHALL show dates, registrations, price-from, sponsors so far and the investor's own status, and SHALL open the packages.

#### Scenario: Running event
- **WHEN** an event is live
- **THEN** it does not appear in discovery
