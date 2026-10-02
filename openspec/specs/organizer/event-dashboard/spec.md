# organizer/event-dashboard

## Purpose

The per-event organizer hub: event health at a glance, and the single place every per-event organizer tool is reached from.

## Requirements

### Requirement: Event health stat row
The page SHALL show, for the event: registered count vs. `capacity`; the count of registrants on a `complete` team at this event vs. those who are not (derived from `Team` records for this event, never from `ParticipantProfile.currentTeamId`); and the days remaining until `dates.regDeadline`, or "Registration closed" once it has passed.

#### Scenario: Pre-launch event
- **WHEN** the event has zero registrants
- **THEN** the stat row SHALL show 0 registered and the page SHALL show a pre-launch note pointing the organizer at sharing the event, instead of an empty chart

#### Scenario: Deadline passed
- **WHEN** `dates.regDeadline` is earlier than now
- **THEN** the deadline stat SHALL read "Registration closed" rather than a negative day count

### Requirement: Composition chart from real data only
The page SHALL chart the event's actual composition — teamed registrants, unteamed registrants, and open seats (`capacity − registered`, floored at 0) — and SHALL NOT render a registrations-over-time series, since no per-registration timestamps exist to back one.

#### Scenario: Active event
- **WHEN** the event has registrants
- **THEN** the chart's three values SHALL sum to `max(capacity, registered)`

### Requirement: Links to every per-event tool
The page SHALL link to the event's edit form, broadcast composer, auto-grouping, sponsor matching, participant roster, judging, post-event report, and public event page. The post-event report link SHALL be marked unavailable until the event's `status` is `"past"`.

#### Scenario: Event not yet past
- **WHEN** the event's `status` is not `"past"`
- **THEN** the post-event report entry SHALL be shown but disabled, with its availability condition stated

### Requirement: Owner-only access
The page SHALL only render for the event's organizer.

#### Scenario: Non-owner visits
- **WHEN** the viewing organizer is not the event's `organizerId`
- **THEN** the page SHALL redirect to the public event page `/events/:id`

#### Scenario: Unknown event
- **WHEN** `:id` matches no event
- **THEN** the page SHALL show an "Event not found" state

### Requirement: Up next
The event overview SHALL lead with up to three next actions derived from the event's state: sponsor replies due, people without a full team (while teams can form), no updates posted, teams left to score or results to publish, sharing the report, or landing a first sponsor. Each SHALL link to the tool that does it.

#### Scenario: Sponsor waiting
- **WHEN** an investor has expressed interest and the organizer hasn't replied
- **THEN** "Reply to 1 sponsor waiting on you" is the first item and opens Sponsors
