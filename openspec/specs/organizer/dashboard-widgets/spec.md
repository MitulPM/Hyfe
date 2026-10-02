# organizer/dashboard-widgets

## Purpose

Defines the organizer-specific widget content rendered inside the shared dashboard shell, so an organizer sees their active event's health at a glance.

## Requirements

### Requirement: Active-event snapshot
When `OrganizerProfile.eventsRun` is non-empty, the dashboard SHALL show the first event in that list (title, `registeredCount` / `capacity`, and a chart of registrations building up to `registeredCount` across the period since `dates.regOpen`).

#### Scenario: Organizer with no events yet
- **WHEN** `OrganizerProfile.eventsRun` is empty
- **THEN** the dashboard SHALL show an empty state prompting the organizer to create their first event, linking to `/organizer/events/new`, instead of an empty or broken chart

### Requirement: Sponsor-interest count
The dashboard SHALL show the count of `Investment` records where `eventId` matches the active event and `status` is `"interested"` (not yet `"confirmed"`), labeled as pending responses.

#### Scenario: Zero pending interest
- **WHEN** no `Investment` records with `status: "interested"` exist for the active event
- **THEN** the widget SHALL show `0`, not be hidden

### Requirement: Teams-formed count
The dashboard SHALL show the count of `Team` records where `eventId` matches the active event, regardless of `status` (`"forming"` or `"complete"`).

#### Scenario: Event has no teams yet
- **WHEN** the active event's `teams` array is empty
- **THEN** the widget SHALL show `0`

### Requirement: Actionable organizer home
The organizer dashboard SHALL feature the organizer's soonest unfinished event with linked figures (registered, not on a full team, teams, sponsor replies due), plot cumulative registrations from real registration times, and list all their events. First-time organizers SHALL see the playbook with its progress.

#### Scenario: Registration chart
- **WHEN** an event has registrations on several days
- **THEN** the chart shows the running total on each of those days
