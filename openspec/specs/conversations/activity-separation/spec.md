# conversations/activity-separation

## Purpose

Bell = activity, Inbox = conversations. This capability records the requirement that resolves it.

## Requirements

### Requirement: Activity vs conversations
New messages SHALL update inbox unread counts and SHALL create at most one grouped bell item per thread until read; notifications about a request SHALL link to its thread.

#### Scenario: Activity vs conversations
- **WHEN** a recruiter sends three messages
- **THEN** the participant has one bell item for that thread
