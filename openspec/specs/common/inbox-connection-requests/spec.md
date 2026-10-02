# common/inbox-connection-requests

## Purpose

The request/accept/decline inbox connecting the two cross-persona marketplace threads: recruiter↔participant interview requests, and organizer↔investor sponsor interest.

## Requirements

### Requirement: Thread list scoped to the viewer
The page SHALL list, as separate thread items: every `InterviewRequest` where the demo viewer is the `participantId` or `recruiterId`, and every `Investment` where the demo viewer is the `investorId` or is the organizer of the `eventId` it references — each item showing the counterpart's name, the relevant event/context, and the current `status`.

#### Scenario: Viewer with no threads
- **WHEN** the demo viewer is party to zero `InterviewRequest` or `Investment` records
- **THEN** the page SHALL show an explicit empty inbox state

### Requirement: Accept / decline actions scoped by status and role
An `InterviewRequest` with `status: "requested"` SHALL show accept ("scheduled")/decline ("declined") actions only to the participant side; a recruiter viewing their own sent request sees it as read-only "pending." An `Investment` with `status: "interested"` SHALL show accept ("confirmed")/decline actions only to the organizer side; an investor viewing their own expressed interest sees it as read-only "pending."

#### Scenario: Participant reviewing a received interview request
- **WHEN** the demo viewer's active role is "participant" and views an `InterviewRequest` with `status: "requested"` where they are the `participantId`
- **THEN** accept and decline actions SHALL both be shown

#### Scenario: Recruiter viewing their own sent request
- **WHEN** the demo viewer's active role is "recruiter" and views an `InterviewRequest` they sent (`recruiterId` matches) with `status: "requested"`
- **THEN** no accept/decline action SHALL be shown — only a "pending" status indicator

### Requirement: Thread detail view
Selecting a thread SHALL open a detail view (not a full message history) showing the full context (event, counterpart, requested/interested-in details) and the same accept/decline action available from the list.

#### Scenario: Opening a thread
- **WHEN** the demo viewer clicks a thread item
- **THEN** a detail view SHALL open showing that thread's full context without navigating away from `/inbox`

### Requirement: Status changes are visible elsewhere
Accepting or declining a thread SHALL update the underlying `InterviewRequest`/`Investment` record's `status` in a way that any other page reading the same record (e.g. a recruiter's own interview-requests list, an organizer's sponsor-matching page) reflects the new status without a page reload.

#### Scenario: Accept then check elsewhere
- **WHEN** the demo viewer accepts an interview request from the inbox
- **THEN** that request's status change SHALL be visible on any other already-open or later-visited page that displays the same `InterviewRequest`

### Requirement: Threads for every connection type
The Inbox SHALL show, for the acting viewer:
- **Participants:** interview requests, where they pick one of the proposed times or decline, and messages from recruiters.
- **Recruiters:** the requests they sent, which they can withdraw until scheduled, and judging invitations, which they can accept or decline.
- **Organizers:** sponsorship interest in their events, to accept or decline.
- **Investors:** their sponsorship threads.

Threads waiting on the viewer SHALL sort first and be marked, and the navigation SHALL count them.

#### Scenario: Picking an interview time
- **WHEN** a participant opens a pending interview request and confirms one of the proposed times
- **THEN** it becomes Scheduled for that time and the recruiter is notified
