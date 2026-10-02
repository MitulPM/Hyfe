# investor/sponsorship-tier-detail

## Purpose

Shows an investor/sponsor exactly what a given event's sponsorship tiers buy, and lets them express interest in one — replacing the ad hoc, cold-email-driven process described in `docs/Problem Statement.md`.

## Requirements

### Requirement: Tier comparison display
The system SHALL display every entry in the event's `sponsorshipTiers` array (per `docs/Data Model.md`: `name`, `price`, `perks`) as a distinct, comparable card, ordered by ascending `price`.

#### Scenario: Event has three tiers
- **WHEN** an event has `sponsorshipTiers` of length 3
- **THEN** the page SHALL render exactly 3 tier cards in ascending price order, each listing its own `perks`

### Requirement: Express interest
An investor SHALL be able to express interest in exactly one tier per event by taking an explicit action on that tier's card, which creates an `Investment` record (per `docs/Data Model.md`) with `status: "interested"`, the selected tier's `name`, and `amountMock` equal to that tier's `price`.

#### Scenario: First-time interest
- **WHEN** the investor has no existing `Investment` for this event and clicks "Express interest" on a tier
- **THEN** the system SHALL create the `Investment` record and show a confirmation (toast)

#### Scenario: Interest already expressed
- **WHEN** the investor already has an `Investment` record for this event (any `status`)
- **THEN** the page SHALL show that record's status (e.g. "Interest sent" or "Confirmed") on the relevant tier instead of showing the "Express interest" action again, and SHALL NOT allow creating a second `Investment` for the same event

#### Scenario: Switching tier before confirmation
- **WHEN** the investor's existing `Investment` for this event has `status: "interested"` (not yet `"confirmed"`)
- **THEN** the page MAY allow expressing interest in a different tier instead, which SHALL update the existing record's `tier`/`amountMock` rather than creating a second record

### Requirement: Decide with reach and status
The packages page SHALL show who the event reaches (registrants, the share from tier-3+ cities, top skills), the organizer and how many events they run, and the organizer's needs. Each package SHALL show its price per registered builder and slots left. The investor's status SHALL be explained with a next step: interest sent (they can switch packages), confirmed (link to tracking), or declined (they can ask again). Taken packages and events already underway SHALL not accept new interest.

#### Scenario: Declined, asks again
- **WHEN** the organizer declined Growth and the investor expresses interest in Community
- **THEN** the interest is pending again at Community and the organizer is notified
