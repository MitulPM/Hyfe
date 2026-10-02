# common/notifications-center

## Purpose

The single inbox for deadline/invite/interest/interview/report notifications, with read-state shared across the app rather than reset on navigation.

## Requirements

### Requirement: Shared read-state
Marking a notification read (individually or via "mark all as read") SHALL update a store shared across the app, not component-local state — a value read elsewhere in the app (e.g. the shell's unread bell badge) SHALL reflect the change without requiring a full page reload.

#### Scenario: Read here, reflected in the shell
- **WHEN** a visitor opens a notification (marking it read) or clicks "mark all as read" on this page
- **THEN** the shell's bell badge count SHALL update to match, without a page reload

### Requirement: Chronological list, per-item read state
The page SHALL list the demo viewer's notifications in reverse-chronological order (newest first), each showing its `type` (as a labeled badge) and `message`, with unread items visually distinguished (e.g. a dot indicator) from read ones.

#### Scenario: Clicking a notification
- **WHEN** a visitor clicks a notification
- **THEN** it SHALL be marked read and the browser SHALL navigate to its `linkTo` route

### Requirement: Mark all as read
The page SHALL offer a single action that marks every one of the demo viewer's notifications read at once.

#### Scenario: Marking all as read
- **WHEN** the demo viewer has at least one unread notification and clicks "mark all as read"
- **THEN** every notification for that viewer SHALL become read, and the unread-dot indicator SHALL disappear from all items

### Requirement: Empty state
When the demo viewer has zero notifications, the page SHALL show an explicit "you're all caught up" state rather than a blank list.

#### Scenario: No notifications
- **WHEN** the demo viewer's notification list is empty
- **THEN** the page SHALL render the caught-up state and SHALL NOT render the "mark all as read" action

### Requirement: Grouped, viewer-scoped notifications
The page SHALL list only the acting viewer's notifications, newest first, grouped into the last 24 hours and earlier. Each SHALL show its type and relative time and link to where to act. "Mark all as read" SHALL appear only when something is unread. With no notifications, the page SHALL explain what will appear there.

#### Scenario: Recruiter's notifications
- **WHEN** the active role is recruiter
- **THEN** only the recruiter's notifications are listed and counted
