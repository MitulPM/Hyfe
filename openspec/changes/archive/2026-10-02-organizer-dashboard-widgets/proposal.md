# Proposal

## Why

`docs/Page Specs - Common.md` ("Home / dashboard shell") and `docs/Pages.md` describe the dashboard as one shared skeleton with role-aware widget content. The shared skeleton (nav, avatar menu, current-role label) is a separate capability (`common/dashboard-shell`, owned elsewhere). This change specifies only the organizer-specific widgets rendered inside that shell — currently implemented ad hoc in `src/pages/Dashboard.tsx`'s `OrganizerDashboard` function without a formal spec, so precision here is about locking down exactly what data each widget shows and its states, not inventing new widgets.

## What Changes

- Active-event snapshot widget: title, registrations vs. capacity, a registrations-over-time chart.
- Sponsor-interest widget: count of pending (status `"interested"`, not yet `"confirmed"`) `Investment` records for the organizer's active event.
- Teams-formed widget: count of `Team` records for the active event.
- Explicit empty state for an organizer with no events created yet (`OrganizerProfile.eventsRun` is empty).

## Capabilities

### New Capabilities
- `organizer/dashboard-widgets`: the organizer-specific widget set and their data/empty states, scoped to the dashboard's content area only.

### Modified Capabilities
(none)

## Impact

- Modifies `src/pages/Dashboard.tsx`'s `OrganizerDashboard` function (or extracts it into its own component) to match the spec precisely, including the currently-missing empty state for zero events.
- Reads existing `Event`, `Team`, `Investment`, `OrganizerProfile` mock data — no schema changes.
- No new dependencies — `recharts` already in use for the registrations chart.
