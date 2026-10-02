# Spec Delta

## Purpose

Defines the four participant-specific widgets rendered inside the shared dashboard shell (`common/dashboard-shell`).

## ADDED Requirements

### Requirement: Next deadline widget
The widget SHALL show the soonest `Event` by `dates.regDeadline` among events with `status: "registration-open"`, or an explicit "no open registrations" state if none exist.

#### Scenario: No open registrations
- **WHEN** no event has `status: "registration-open"`
- **THEN** the widget SHALL show that explicit state, not a blank card

### Requirement: Team status widget
The widget SHALL show the viewer's current team (name, member count, status) when `currentTeamId` is set, or a "find teammates" link to `participant/team-matching` when it is `null`.

#### Scenario: Viewer has a team
- **WHEN** `currentTeamId` references an existing `Team`
- **THEN** the widget SHALL link to `participant/my-team`, not just display static text

### Requirement: Trust score summary widget
The widget SHALL show `trustScore.overallScore` and link to `participant/trust-score`.

#### Scenario: Score of zero (nothing connected)
- **WHEN** `overallScore` is 0
- **THEN** the widget SHALL still render (not hide itself), inviting the viewer to connect a source

### Requirement: Suggested events widget
The widget SHALL show up to 3 events from `participant/event-feed`'s ranking for this viewer.

#### Scenario: Fewer than 3 relevant events exist
- **WHEN** the ranked feed has fewer than 3 events
- **THEN** the widget SHALL show as many as are available rather than padding with unrelated events
