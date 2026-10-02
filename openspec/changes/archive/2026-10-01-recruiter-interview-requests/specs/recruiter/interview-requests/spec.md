# Spec Delta

## Purpose

Lets a recruiter fast-track any top performer platform-wide to an interview, and track the status of every request they've sent — not limited to their own sponsored events.

## ADDED Requirements

### Requirement: Send an interview request
The recruiter SHALL be able to create a new `InterviewRequest` (per `docs/Data Model.md`: `recruiterId`, `participantId`, `eventId`, `status: "requested"`) either from this page's own form or from the Candidate Detail page's "Request interview" action, and both entry points SHALL write to the same underlying list so a request created from either place is visible on this page.

#### Scenario: Request created from Candidate Detail appears here
- **WHEN** the recruiter sends a request from `/recruiter/talent/:id`
- **THEN** navigating to `/recruiter/interviews` SHALL show that request in the list without a page reload being required

#### Scenario: Duplicate request prevented
- **WHEN** the recruiter already has a non-`declined` request for the same `participantId`
- **THEN** the system SHALL NOT create a second request for that candidate; the UI SHALL reflect the existing request's status instead of offering to send again

### Requirement: Status list and transitions
The page SHALL list all of the viewing recruiter's `InterviewRequest`s grouped or sortable by `status` (`requested`, `scheduled`, `declined`), and SHALL let the recruiter transition a `requested` request to `scheduled` or `declined`.

#### Scenario: Mark as scheduled
- **WHEN** the recruiter marks a `requested` entry as scheduled
- **THEN** its `status` SHALL update to `scheduled` and a `sonner` confirmation toast SHALL show

### Requirement: Empty state
The page SHALL show an explicit empty state ("no requests sent yet" per `docs/Page Specs - Recruiter.md`) when the recruiter has zero `InterviewRequest`s, with a path back to the Talent Directory.

#### Scenario: New recruiter, no requests yet
- **WHEN** the viewing recruiter has sent zero requests
- **THEN** the empty state SHALL show instead of an empty table
