# Spec Delta

## ADDED Requirements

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
