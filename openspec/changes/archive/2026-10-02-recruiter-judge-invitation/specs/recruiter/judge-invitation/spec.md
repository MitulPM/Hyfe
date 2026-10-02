# Spec Delta

## Purpose

Gates the shared judging interface behind an explicit invitation, so a recruiter only sees scoring access for events they've actually been invited to judge.

## ADDED Requirements

### Requirement: Invitation-gated access
The page SHALL check whether a `judgeInvitations` entry exists matching the route's `:eventId` and the viewing recruiter's `userId`. If no match exists, the page SHALL show a "not yet invited" state and SHALL NOT render the judging/scoring interface.

#### Scenario: Invited recruiter
- **WHEN** a `judgeInvitations` entry exists for this recruiter and event
- **THEN** the page SHALL render the same judging/scoring interface defined by `organizer/judging-leaderboard`, scoped read/write only to that one event

#### Scenario: Not invited
- **WHEN** no matching `judgeInvitations` entry exists
- **THEN** the page SHALL show an explicit "not yet invited" message rather than an empty or broken judging form, and SHALL NOT expose scoring controls

### Requirement: Invalid event
The page SHALL show an explicit "event not found" state when `:eventId` does not match any seeded `Event`, distinct from the "not yet invited" state.

#### Scenario: Nonexistent event id
- **WHEN** `:eventId` matches no seeded `Event`
- **THEN** the page SHALL show "event not found" rather than silently falling through to the not-invited state
