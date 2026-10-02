# Spec Delta

## Purpose

Bulk-triggers the same complementary-role matching engine participants use individually, across every unteamed registrant, so an organizer can close the gap for participants who didn't self-form a team before the event starts.

## ADDED Requirements

### Requirement: Pool summary before running
The system SHALL show the count of registered participants for the event with `currentTeamId: null` or membership only on a `"forming"` (not `"complete"`) team, plus a chart of the skill distribution across that pool, before the organizer runs grouping.

#### Scenario: No unteamed participants
- **WHEN** every registrant already has `currentTeamId` pointing at a `"complete"` team
- **THEN** the system SHALL show an explicit "nothing to do" empty state instead of an actionable but empty pool summary

### Requirement: Grouping uses the shared scoring engine
Running auto-grouping SHALL produce proposed teams using the same scoring function `participant/team-matching` defines (complementary-role weighted, experience-tier aware), applied pairwise/greedily across the unteamed pool rather than a separate or simplified algorithm.

#### Scenario: Proposed team composition
- **WHEN** auto-grouping runs against a pool with a mix of skills and experience tiers
- **THEN** each proposed team SHALL avoid grouping only same-skill participants together when complementary-skill participants are available in the pool, consistent with `participant/team-matching`'s complementary-role requirement

### Requirement: Organizer can reshuffle before confirming
The review screen SHALL let the organizer move a participant from one proposed team to another before confirming, and SHALL NOT write any `Team` or `BroadcastItem` record until the organizer explicitly confirms.

#### Scenario: Organizer cancels without confirming
- **WHEN** the organizer navigates away from the review screen without clicking confirm
- **THEN** no `Team` or `BroadcastItem` records SHALL have been written

### Requirement: Confirm writes teams and posts group items
Confirming SHALL create one `Team` record per proposed team (`formedVia: "auto-grouped"`, `status: "complete"` if it meets minimum size, else `"forming"`) and one `BroadcastItem` of `type: "group"` per team, and SHALL update each included participant's `currentTeamId`.

#### Scenario: Confirm posts to the same feed the composer writes to
- **WHEN** the organizer confirms grouping
- **THEN** the resulting group `BroadcastItem`s SHALL appear in the same event feed that `organizer/broadcast-feed-composer` posts to and that the participant read-side viewer renders, using the identical `BroadcastItem` shape
