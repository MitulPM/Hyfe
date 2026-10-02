# recruiter/candidate-detail

## Purpose

Gives a recruiter the full picture on one candidate — verified signal, history, and role pattern — before shortlisting or requesting an interview.

## Requirements

### Requirement: Full candidate profile display
The page SHALL display, for the `ParticipantProfile` matching the `:id` route param: name/avatar/city (via `User`), `skills`, `trustScore` breakdown (overall score plus GitHub/LinkedIn/hackathon-history sub-scores per `docs/Data Model.md`), and `experienceLevel`.

#### Scenario: Candidate not found
- **WHEN** `:id` does not match any seeded `ParticipantProfile`
- **THEN** the page SHALL show an explicit "candidate not found" message rather than a blank or broken layout

### Requirement: Hackathon history and team-role pattern
The page SHALL list every entry in the candidate's `pastHackathons` (event title via `getEvent`, `outcome`), and SHALL summarize the role(s) the candidate played across their teams by resolving each `pastHackathons[].teamId` to the matching `Team.members[].role` entry for that candidate, aggregated into a frequency summary (e.g., "played Backend in 3 of 5 hackathons").

#### Scenario: Candidate with no hackathon history
- **WHEN** `pastHackathons` is empty
- **THEN** the page SHALL show an explicit empty state for that section rather than an empty list with no label

### Requirement: Shortlist and interview actions
The page SHALL surface a "Shortlist" action (delegates to the `recruiter/shortlist` capability) and a "Request interview" action (delegates to the `recruiter/interview-requests` capability) scoped to this specific candidate.

#### Scenario: Already shortlisted
- **WHEN** the candidate's `userId` is already in the viewing recruiter's `RecruiterProfile.shortlist`
- **THEN** the action SHALL reflect that state (e.g., "Remove from shortlist") rather than offering to add a duplicate

### Requirement: Projects inline, one set of actions
Candidate Detail SHALL show the candidate's published projects inline (name, event, description, tech, demo link) next to the trust breakdown and history. It SHALL use the same Shortlist and Request interview actions as the public profile. The request SHALL name an event and propose up to three future times.

#### Scenario: Requesting an interview
- **WHEN** the recruiter sends a request with two proposed times
- **THEN** the candidate is notified and sees both times in their inbox

## Notes

Submission/showcase content referenced in `docs/Page Specs - Recruiter.md` depends on the submission data shape defined by the `participant/submission-showcase` capability (owned separately). This spec does not define that shape; once that capability exists, this page embeds its read view for the candidate's submissions without redefining the data model.
