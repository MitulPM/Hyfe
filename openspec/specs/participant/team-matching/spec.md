# participant/team-matching

## Purpose

Suggests teammates for a given event, ranked by complementary-skill fit rather than raw similarity, so a participant forms a complete team instead of a "relevant buddy group" — the flagship differentiator identified in `docs/Problem Statement.md`.

## Requirements

### Requirement: Complementary-role weighted scoring
The system SHALL score each candidate teammate (another `ParticipantProfile` registered for the same event, per `docs/Data Model.md`, excluding the viewer and anyone already on the viewer's team) using a weighted formula where role complementarity contributes 90% of the score and same-role overlap contributes at most 10%, so candidates filling a skill gap rank above candidates who duplicate the viewer's own skills.

#### Scenario: Frontend participant is shown complementary roles first
- **WHEN** the viewer's `skills` includes "Frontend" and no other skill, and the candidate pool contains participants with "Backend", "Database", and "Frontend" skills in roughly equal numbers
- **THEN** candidates whose `skills` do not overlap with "Frontend" rank above candidates whose `skills` include "Frontend", for candidates of otherwise equal trust score and experience compatibility

#### Scenario: No eligible candidates for the event
- **WHEN** the viewer is the only participant registered for the event, or every other registrant is already on a `complete` team
- **THEN** the page SHALL show an explicit empty state ("check back soon" per `docs/Page Specs - Participant.md`) instead of an empty list with no explanation

### Requirement: Experience-tier compatibility
The system SHALL avoid ranking a candidate with `experienceLevel: "experienced"` above candidates with `experienceLevel: "newcomer"` (and vice versa) as a top suggestion for a viewer of the opposite extreme, unless no same-or-adjacent-tier candidate exists for that event; "adjacent" means `newcomer`↔`intermediate` or `intermediate`↔`experienced` are compatible pairs, `newcomer`↔`experienced` is not.

#### Scenario: Experienced viewer, newcomer-heavy pool
- **WHEN** the viewer's `experienceLevel` is "experienced" and the event's registrant pool is 80% "newcomer"
- **THEN** the top 3 ranked suggestions SHALL prioritize any "intermediate" or "experienced" candidates present over "newcomer" candidates, even if a "newcomer" candidate has a higher raw skill-complementarity score

#### Scenario: Only incompatible-tier candidates exist
- **WHEN** the viewer is "experienced" and every other registrant is "newcomer"
- **THEN** the system SHALL still show ranked "newcomer" suggestions rather than an empty list, since showing no suggestions is worse than showing tier-mismatched ones

### Requirement: Skill-gap summary
The page SHALL display a summary of which skills (from the fixed skill tag set in `docs/Data Model.md`) are present among the viewer's current team members (via `ParticipantProfile.currentTeamId` → `Team.members`) versus absent, so the viewer sees what their team still needs before reviewing suggestions.

#### Scenario: Viewer has no team yet
- **WHEN** `ParticipantProfile.currentTeamId` is `null`
- **THEN** the skill-gap summary SHALL treat the viewer's own `skills` as the only filled slot and show all other skill tags as gaps

### Requirement: Send invite
The viewer SHALL be able to send an invite to a suggested candidate from their card without leaving the page. Sending an invite SHALL NOT immediately form a team — team formation requires the recipient's acceptance (handled by `participant/my-team`).

#### Scenario: Invite sent
- **WHEN** the viewer clicks "Send invite" on a candidate card
- **THEN** the system SHALL record a pending invite associated with that candidate and event, show a confirmation (toast), and disable/relabel that card's action to reflect the pending state for the remainder of the session

#### Scenario: Duplicate invite prevented
- **WHEN** the viewer has already sent a pending invite to a candidate for this event
- **THEN** the candidate's card SHALL show the pending state on page reload within the same session rather than allowing a second invite to the same person for the same event

### Requirement: Eligibility and per-event scope
Team matching SHALL require an event. Without one, it SHALL list the viewer's registered events that are still forming teams. Only registrants SHALL see candidates, and only while the event is registration-open or registration-closed. The skill gap SHALL use the viewer's team at that event. Sending an invite SHALL be unavailable when the viewer's team has reached the event's maximum size.

#### Scenario: Not registered
- **WHEN** a participant opens matching for an event they aren't registered for
- **THEN** they are asked to register first, and no candidates are shown
