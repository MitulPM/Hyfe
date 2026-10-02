# recruiter/mass-message-composer

## Purpose

Lets a recruiter send one templated message to an entire filtered cohort from the Talent Directory, without needing to message candidates one by one.

## Requirements

### Requirement: Recipient set derives from the URL filter state
The page SHALL re-derive its recipient list by re-running the Talent Directory's filter function against the query string it was navigated with, rather than requiring the recruiter to re-select candidates. The page SHALL display the resulting recipient count before send.

#### Scenario: No filters active
- **WHEN** the composer is opened with an empty query string
- **THEN** the recipient set SHALL be the entire participant pool, and the count SHALL reflect that explicitly (not silently treated as zero recipients)

### Requirement: Placeholder-resolved preview
The message body SHALL support a `{name}` placeholder. The preview SHALL show the message resolved against one sample recipient from the current set before send.

#### Scenario: Empty recipient set
- **WHEN** the current filter/query state matches zero candidates
- **THEN** the send action SHALL be disabled and the preview SHALL state there are no recipients, rather than showing a broken preview

### Requirement: Mocked send
Sending SHALL NOT deliver any real message — this is a frontend-only prototype (`docs/Product Idea.md`). On send, the system SHALL show a `sonner` confirmation toast stating the message was "sent" to N recipients, and SHALL move the page into a post-send confirmation state.

#### Scenario: Send confirmation
- **WHEN** the recruiter clicks send with a non-empty recipient set
- **THEN** a toast confirms the mocked send and the compose form becomes read-only/disabled for the remainder of that page visit, preventing an accidental duplicate send

### Requirement: Messages are delivered
Sending SHALL deliver one message per recipient to their inbox, with `{name}` replaced by their first name, and notify each recipient. Recipients SHALL be the shortlist selection (`?to=`) or the directory's filters. Sending to everyone with no filters SHALL require confirmation. Sent messages SHALL be listed.

#### Scenario: Recipient reads it
- **WHEN** a recruiter sends a message to a filtered list
- **THEN** each recipient has a new inbox thread from that recruiter and an unread notification
