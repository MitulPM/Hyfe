# Spec Delta

## Purpose

Turns rubric-based judging input into the ranked leaderboard that surfaces on the public Event Detail page and to recruiters browsing cross-event performance.

## ADDED Requirements

### Requirement: Score submission recomputes rank
Submitting or editing a score for a team SHALL update that team's entry in `Event.leaderboard` and SHALL recompute `rank` for every entry by descending `score` (ties broken by earliest `Team` creation order, for determinism).

#### Scenario: Editing an already-scored team
- **WHEN** the organizer changes a previously submitted score
- **THEN** the leaderboard SHALL re-sort immediately, and any team whose relative rank changes as a result SHALL reflect the new rank without requiring a page reload

### Requirement: Draft vs. published leaderboard
The system SHALL distinguish a leaderboard still being judged (visible only on this page) from a published one (visible on the public Event Detail page and to recruiters); publishing SHALL be an explicit action, not automatic on first score entry.

#### Scenario: Public page before publish
- **WHEN** the organizer has entered some scores but has not clicked "publish"
- **THEN** the public Event Detail page SHALL show a "judging in progress" state, not a partial leaderboard

#### Scenario: After publish, further edits
- **WHEN** the organizer edits a score after already publishing
- **THEN** the public leaderboard SHALL update to match (publishing is not a one-way lock in this mocked flow — there's no real judging-integrity concern to protect against in a demo)

### Requirement: Score distribution chart
The page SHALL show a chart of the score distribution across judged teams, updating as scores are entered.

#### Scenario: No teams judged yet
- **WHEN** zero teams have a score entered
- **THEN** the chart area SHALL show an empty/zero state rather than a broken or misleading chart
