# organizer/participant-roster

## Purpose

Gives an organizer a full, searchable view of everyone registered for their event, with a manual team-assignment escape hatch for cases auto-grouping and self-forming don't cover.

## Requirements

### Requirement: Full roster table
The page SHALL list every `ParticipantProfile` registered for the event, showing name, `skills`, `experienceLevel`, current team status (team name + `"forming"`/`"complete"`, or "unteamed"), and `trustScore.overallScore`.

#### Scenario: Pre-launch event with zero registrants
- **WHEN** `Event.registeredCount` is 0
- **THEN** the page SHALL show an empty state, not an empty table with headers only

### Requirement: Fuzzy search/filter
The roster SHALL be filterable via a `fuse.js`-powered search over name and skills, matching the pattern already used in `common/search-discovery`.

#### Scenario: Search narrows the visible rows
- **WHEN** the organizer types a skill name into the search box
- **THEN** only participants whose `skills` or `name` fuzzy-match the query SHALL remain visible, consistent with the threshold/scoring approach already established in the app's other search UIs

### Requirement: Manual team assignment
The organizer SHALL be able to manually add an unteamed participant to an existing `"forming"` team from this page, without going through `organizer/auto-grouping` or waiting for the participant to self-organize.

#### Scenario: Assigning to a full/complete team
- **WHEN** the organizer attempts to assign a participant to a team already at `"complete"` status
- **THEN** the system SHALL warn before allowing it, since this bypasses the size expectations `docs/Data Model.md`'s seeding guidance implies (typical team size ~3), but SHALL NOT hard-block it — organizer judgment call

### Requirement: Find and place people without a team
The roster SHALL filter by team status, experience and skill, sort by registration time, name or trust, link each person to their profile, and assign people without a team to teams with room, following the event's team-size rules and notifying them.

#### Scenario: Who needs a team
- **WHEN** the organizer filters to "No team"
- **THEN** only registrants without a team at this event are listed, with an assign control
