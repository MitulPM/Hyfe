# conversations/request-model

## Purpose

Requests must be stateful objects, the source of truth. This capability records the requirement that resolves it.

## Requirements

### Requirement: Stateful requests
Interview, sponsorship, team-invite and judge-invite requests SHALL be stored as request objects with a state and a timestamped history of transitions.

#### Scenario: Stateful requests
- **WHEN** a candidate picks an interview time
- **THEN** the request's state becomes Scheduled and the transition is in its history
