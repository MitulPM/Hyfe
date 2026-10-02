# Proposal

## Why

Every role-specific page renders inside this shared shell (`src/layouts/DashboardLayout.tsx`), so its behavior is load-bearing for the whole app, and `docs/Page Specs - Common.md` only describes it loosely. This proposal formalizes it precisely and fixes a real bug found on read-through: "Sign out" in the avatar menu navigates to `/start` but never calls `clearSession()` — the session's `activeRole` stays in `localStorage`, so a direct navigation back to any dashboard route bypasses Role Entry entirely, defeating the point of "signing out."

Scope note: per the batch-level split, this capability covers ONLY the shared shell (nav, current-role label, search entry, notifications bell, avatar menu, command palette). Role-specific widget content inside the dashboard page body is out of scope — each role's own `-dashboard-widgets` capability covers that.

## What Changes

- Formalizes the shell's nav: logo, plain current-role label (never a toggle — see `docs/Decision Log.md`), search button, notification bell with unread-count badge, avatar dropdown (Profile/Settings/conditional role-switch/Sign out), and the `Cmd+K`/`Ctrl+K` command palette.
- Fixes the "Sign out doesn't clear session" bug.
- Formalizes the unauthenticated-redirect guard (no active role → redirect to `/start`) and the session-hydration-on-refresh fix already recorded in `docs/Decision Log.md`, so it doesn't regress.

## Capabilities

### New Capabilities
- `common/dashboard-shell`: the shared nav/shell every authenticated page renders inside, plus the command palette it hosts.

### Modified Capabilities
(none)

## Impact

- `src/layouts/DashboardLayout.tsx` (bug fix: wire `clearSession()` into Sign out).
- `src/lib/session.tsx` (no change expected — `clearSession` already exists, just isn't called).
- `src/components/CommandPalette.tsx` (formalized, not modified — existing Phase 0/1 behavior already matches intent).
