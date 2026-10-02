# conversations/thread-model

## Purpose

Inbox needs two-way threads. This capability records the requirement that resolves it.

## Requirements

### Requirement: Two-way conversations
The data layer SHALL store conversations between two or more users, each with ordered messages; a message MAY reference a request.

#### Scenario: Two-way conversations
- **WHEN** a recruiter and a participant exchange messages
- **THEN** both see the same ordered thread
