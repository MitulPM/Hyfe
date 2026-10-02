# participant/hackathon-history

## Purpose

Shows a participant's record across past events, feeding the portable-reputation narrative in `docs/Product Idea.md`.

## Requirements

### Requirement: Timeline display
The page SHALL render `ParticipantProfile.pastHackathons` as a reverse-chronological timeline, each entry showing the linked `Event.title`, the `Team.name`, and the `outcome` string.

#### Scenario: Entry links to the event
- **WHEN** the viewer clicks a timeline entry
- **THEN** the system SHALL navigate to that entry's `Event` detail page

### Requirement: Empty state
When `pastHackathons` is empty, the page SHALL show a message indicating no history yet rather than an empty timeline with no explanation.

#### Scenario: New participant
- **WHEN** `pastHackathons.length === 0`
- **THEN** the page SHALL show the empty state with a link to the event feed

### Requirement: Chronological record with projects
History SHALL list hackathons newest first by the event's dates, each with team, role, outcome (or "In progress") and a link to the team's project, plus counts of hackathons, placements and wins.

#### Scenario: Ordering
- **WHEN** a participant has hackathons at three events
- **THEN** the one that ended most recently is listed first
