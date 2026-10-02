# Spec Delta

## Purpose

Shows a participant's record across past events, feeding the portable-reputation narrative in `docs/Product Idea.md`.

## ADDED Requirements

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
