# Proposal

## Why

Per `docs/Page Specs - Common.md`, the Notifications center is the single inbox for deadlines/invites/interest/interviews/reports, and the shell's bell badge (see `common/dashboard-shell`) shows an unread count for the same underlying data. On read-through, `src/pages/Notifications.tsx` copies the seed data into component-local `useState`, so "mark as read" only mutates that local copy — it never updates the shared array `DashboardLayout` reads for the bell badge. The practical effect: reading every notification on this page never clears the bell's unread count, which is a visible, confusing inconsistency between two pieces of the same UI. This proposal specs the fix using the same shared-store pattern already adopted for pending invites in `participant-team-matching`, rather than inventing a second way to share session state.

## What Changes

- Moves notification read/unread state into a small shared store (not component-local `useState`), so marking read here is reflected immediately in the shell's bell badge.
- Formalizes the chronological (not day-grouped, correcting the page spec doc's stale "grouped by day" wording — not built and not worth building for this data volume) list behavior, per-item read/unread treatment, and "mark all as read."

## Capabilities

### New Capabilities
- `common/notifications-center`: the notifications inbox and its shared read-state.

### Modified Capabilities
(none — `common/dashboard-shell`'s existing "Notification bell unread count" requirement only constrains the *value* shown, not its storage mechanism, so switching the underlying data source to a shared store doesn't change that requirement's text. No delta needed on that capability.)

## Impact

- `src/pages/Notifications.tsx` (state source changes from local `useState` to the shared store).
- `src/layouts/DashboardLayout.tsx` (unread count reads from the shared store instead of the static seed array — an implementation change, not a spec change, since the observable requirement is unaffected).
- New file: a small notifications-read-state store, following the same pattern as the invites store from `participant-team-matching`.
