# participant/event-feed

## Purpose

Ranks and surfaces relevant hackathons to a participant without requiring them to search, per `docs/Problem Statement.md`'s fragmentation finding.

## Requirements

### Requirement: Location and skill ranking
The system SHALL rank `Event`s with `status` of `"upcoming"` or `"registration-open"` for the viewer using: online events included regardless of the viewer's `city`; offline/hybrid events ranked higher when the event's `city` matches the viewer's `city`, next-highest when `cityTier` matches; events whose `theme` textually relates to any of the viewer's `ParticipantProfile.skills` ranked higher within their location tier.

#### Scenario: Online event shown to a distant viewer
- **WHEN** an event has `mode: "online"` and the viewer's `city` differs from the event's `city`
- **THEN** the event SHALL still appear in the viewer's feed, not be filtered out by location

#### Scenario: Skill match reason shown
- **WHEN** an event's `theme` matches one of the viewer's `skills` (e.g., theme "AI for Good" and viewer skill "ML/AI")
- **THEN** the event's card SHALL show a match-reason chip indicating the skill match, distinct from a pure-location match reason

### Requirement: Empty feed fallback
The system SHALL NOT render a blank feed. If no events rank above a minimal relevance threshold for the viewer, the system SHALL fall back to showing all `mode: "online"` events with `status` `"registration-open"`.

#### Scenario: Viewer in a city with no local or matching events
- **WHEN** no offline/hybrid event matches the viewer's city or tier, and no event theme matches the viewer's skills
- **THEN** the feed SHALL show online, registration-open events rather than an empty list

### Requirement: Decision facts on every card
Each event card SHALL show the dates, the registration deadline (or opening date for upcoming events), the top prize, the match reason, and whether the viewer is already registered.

#### Scenario: Already registered
- **WHEN** the participant is registered for a listed event
- **THEN** its card is marked Registered
