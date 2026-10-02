# common/settings-account

## Purpose

Minimal account management: profile edit, role switch, and notification preferences, scoped deliberately light per `docs/Product Idea.md`'s frontend-only, non-startup positioning.

## Requirements

### Requirement: Profile edit fields
The page SHALL show editable `name` and `city` fields pre-filled from the demo viewer's current values, and a "Save changes" action that shows a success confirmation (toast). This edit SHALL be scoped to this page's local component state only — it SHALL NOT update the underlying seeded `User` record read by other pages (e.g. `/profile/me`), and this is an accepted, documented limitation, not a defect to be fixed elsewhere without a separate proposal.

#### Scenario: Saving a changed name
- **WHEN** the visitor edits the name field and clicks "Save changes"
- **THEN** a success toast SHALL appear, and the field SHALL retain the edited value for the remainder of this page's mounted lifetime

### Requirement: Role switch (dual-mode only)
When the active session role is "participant" or "organizer," the page SHALL show a "Currently: {role}" indicator and a "Switch to {other}" action that sets the other of the two as the active session role. When the active role is "recruiter" or "investor," this section SHALL NOT render at all.

#### Scenario: Switching from Settings
- **WHEN** the active role is "participant" and the visitor clicks "Switch to organizer"
- **THEN** the active session role SHALL become "organizer" and the page's own "Currently: ..." label SHALL update to reflect it without a page reload

### Requirement: Notification preference toggles
The page SHALL show at minimum two toggles — "Email notifications" and "Deadline reminders" — defaulting to on, held in local component state (no shared store or persistence needed; no other page currently reads these preferences).

#### Scenario: Toggling a preference
- **WHEN** the visitor turns off "Deadline reminders"
- **THEN** the toggle SHALL reflect the off state immediately with no confirmation needed (unlike the profile-edit fields, this has no explicit save step)

### Requirement: Role fields and preferences persist
Settings SHALL save name, city and the active role's fields (participant skills, interests, experience and links; organizer community name; recruiter company, industries and open roles; investor firm and focus areas) to the account. Notification preferences SHALL persist. Turning off deadline reminders SHALL stop deadline notifications for that participant. Resetting data SHALL require confirmation.

#### Scenario: Turning off deadline reminders
- **WHEN** a participant turns off deadline reminders
- **THEN** no new deadline notification is created for them
