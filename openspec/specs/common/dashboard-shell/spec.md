# common/dashboard-shell

## Purpose

The shared authenticated-app shell — nav, current-role label, search entry, notifications, avatar menu, and command palette — that every role-specific page renders inside.

## Requirements

### Requirement: Unauthenticated guard
Any route rendered inside this shell SHALL redirect to `/start` when there is no active session role, and SHALL NOT flash the protected content first.

#### Scenario: Direct navigation with no session
- **WHEN** a visitor with no `hyfe:active-role` value in `localStorage` navigates directly to any shell-wrapped route (e.g. `/dashboard`)
- **THEN** the browser SHALL redirect to `/start` on the very first render, not after a subsequent effect

#### Scenario: Refresh with a valid session
- **WHEN** a visitor with a valid stored role refreshes or deep-links to a shell-wrapped route
- **THEN** the shell SHALL render that route's content directly, without a visible redirect-then-restore flash

### Requirement: Current-role label, not a toggle
The nav SHALL display the active role as a plain, non-interactive label (e.g. a badge). It SHALL NOT be rendered as a clickable toggle or segmented control.

#### Scenario: Organizer-mode session
- **WHEN** the active role is "organizer"
- **THEN** the nav SHALL show "Organizer" as a static label, with no click handler on that label itself

### Requirement: Avatar menu contents
The avatar menu SHALL contain, in order: the viewer's name (non-interactive label), a separator, "Profile" (→ `/profile/me`), "Settings" (→ `/settings`), then — only when the active role is "participant" or "organizer" — "Switch to {other} mode" (sets the other of the two as the active role and stays on the current route), a separator, and "Sign out".

#### Scenario: Recruiter or investor session
- **WHEN** the active role is "recruiter" or "investor"
- **THEN** the avatar menu SHALL NOT show a "Switch to ... mode" item

### Requirement: Sign out clears the session
Selecting "Sign out" SHALL clear the stored active role (so `localStorage` no longer has a value for it) and navigate to `/start`.

#### Scenario: Sign out then direct navigation
- **WHEN** a visitor selects "Sign out" and then navigates directly to `/dashboard`
- **THEN** the Unauthenticated guard SHALL redirect them to `/start`, proving the session was actually cleared and not just navigated away from

### Requirement: Notification bell unread count
The bell icon SHALL show a numeric badge equal to the count of `Notification` records for the current demo viewer where `read` is `false`, and SHALL show no badge when that count is zero.

#### Scenario: Viewer has read every notification
- **WHEN** the demo viewer has zero unread notifications
- **THEN** the bell icon SHALL render with no badge

### Requirement: Command palette
The shell SHALL host a command palette opened by `Cmd+K` or `Ctrl+K` and closed by `Escape` or clicking outside it, offering a fixed list of navigation shortcuts (Dashboard, Search, Notifications, Settings, How it works) plus a live fuzzy search over `Event[]` by `title`/`theme`/`city`, filtered to results scoring better than a fixed relevance threshold (not merely the top N regardless of match quality).

#### Scenario: Query with no good matches
- **WHEN** the palette's search query matches no event above the relevance threshold
- **THEN** the Events section of the results SHALL show no event items rather than falling back to an unfiltered list
