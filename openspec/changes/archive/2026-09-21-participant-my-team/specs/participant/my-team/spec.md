# Spec Delta

## Purpose

Shows the viewer's current team status and resolves pending invites (sent via `participant/team-matching`) into formed teams.

## ADDED Requirements

### Requirement: Pending invite accept/decline
When the viewer has a pending invite (from the store defined in `participant/team-matching`'s design), the page SHALL show it with accept/decline actions.

#### Scenario: Invite accepted
- **WHEN** the viewer accepts a pending invite
- **THEN** the system SHALL add the viewer to the inviting team's `Team.members` (or create a new `Team` with `formedVia: "self-formed"` if the sender had none), set the viewer's `ParticipantProfile.currentTeamId` accordingly, mark the invite resolved, and remove it from the pending list

#### Scenario: Invite declined
- **WHEN** the viewer declines a pending invite
- **THEN** the system SHALL remove it from the pending list without modifying any `Team` record

### Requirement: Team roster and status
When the viewer has a `currentTeamId`, the page SHALL display that `Team`'s roster (member names, their `role`, their `experienceLevel`) and its `status` (`"forming"` or `"complete"`).

#### Scenario: Team reaches complete status
- **WHEN** a `Team`'s member count reaches the threshold that flips its `status` from `"forming"` to `"complete"`
- **THEN** the page SHALL fire a one-time `canvas-confetti` celebration on the transition, not on every subsequent visit to the page

### Requirement: YOUR GROUP broadcast card
The page SHALL render any `BroadcastItem` with `type: "group"` whose `teamId` matches the viewer's `currentTeamId`, visually tagged "YOUR GROUP" per `docs/Data Model.md`.

#### Scenario: Viewer not yet on the team referenced by a group card
- **WHEN** a `BroadcastItem` of type `"group"` exists for the event but its `teamId` does not match the viewer's `currentTeamId`
- **THEN** that card SHALL NOT show the "YOUR GROUP" tag for this viewer

### Requirement: No-team state
When the viewer has no `currentTeamId` and no pending invites, the page SHALL show a call to action linking to `participant/team-matching`, not a blank state.

#### Scenario: Brand-new participant
- **WHEN** `currentTeamId` is `null` and no invites are pending
- **THEN** the page SHALL show the "find teammates" call to action
