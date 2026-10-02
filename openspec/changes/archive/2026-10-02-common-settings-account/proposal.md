# Proposal

## Why

Settings already has a working Phase 1 implementation (`src/pages/Settings.tsx`) matching `docs/Page Specs - Common.md`'s scope (profile edit, role switch, notification prefs), but it was never formalized as an OpenSpec capability. This proposal specs it precisely, including an explicit, deliberate scope boundary: name/city edits here do not propagate to `/profile/me` (both read the same underlying seed `User` record independently; Settings edits it only in local component state). Unlike the notifications read-state bug fixed in `common-notifications-center`, this is judged not worth a shared-store fix — editing a demo display name and then specifically cross-checking the profile page is a much less likely, less central interaction than the notification-badge case, and this project's scope discipline (`docs/Tech Stack.md`, `docs/Decision Log.md`) explicitly favors not over-building. This is recorded as an intentional limitation, not silently left inconsistent.

## What Changes

- Formalizes the profile-edit fields, the role-switch action (reusing the exact same mechanism as the shell's avatar menu), and the notification-preference toggles as precise requirements.
- Explicitly specs that "Save changes" shows a success toast but does not persist beyond the component's local state — and documents why that's an accepted limitation rather than a bug.

## Capabilities

### New Capabilities
- `common/settings-account`: the account settings page — profile edit, role switch, notification preferences.

### Modified Capabilities
(none)

## Impact

- `src/pages/Settings.tsx` (formalized, not functionally changed).
- No data model changes.
