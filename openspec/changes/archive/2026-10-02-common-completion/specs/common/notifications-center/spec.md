# Spec Delta

## ADDED Requirements

### Requirement: Grouped, viewer-scoped notifications
The page SHALL list only the acting viewer's notifications, newest first, grouped into the last 24 hours and earlier. Each SHALL show its type and relative time and link to where to act. "Mark all as read" SHALL appear only when something is unread. With no notifications, the page SHALL explain what will appear there.

#### Scenario: Recruiter's notifications
- **WHEN** the active role is recruiter
- **THEN** only the recruiter's notifications are listed and counted
