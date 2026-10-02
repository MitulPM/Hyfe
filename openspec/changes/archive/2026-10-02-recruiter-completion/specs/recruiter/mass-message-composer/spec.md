# Spec Delta

## ADDED Requirements

### Requirement: Messages are delivered
Sending SHALL deliver one message per recipient to their inbox, with `{name}` replaced by their first name, and notify each recipient. Recipients SHALL be the shortlist selection (`?to=`) or the directory's filters. Sending to everyone with no filters SHALL require confirmation. Sent messages SHALL be listed.

#### Scenario: Recipient reads it
- **WHEN** a recruiter sends a message to a filtered list
- **THEN** each recipient has a new inbox thread from that recruiter and an unread notification
