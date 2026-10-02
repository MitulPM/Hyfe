# Proposal

## Why

`docs/Problem Statement.md` found that no existing platform closes the loop on reporting event value back to sponsors post-event. `docs/Page Specs - Organizer.md` ("Post-event report") and `docs/Features.md` frame this as closing that gap with an auto-generated summary. This change specifies exactly what "auto-generated" means given no real analytics pipeline exists — it's a computed summary over existing seeded/mocked data, not a claim of real tracking.

## What Changes

- New page `/organizer/events/:id/report`, available only once `Event.status` is `"past"`.
- Attendance summary (`registeredCount` vs. `capacity`), top projects (from `Event.leaderboard`, top 3), and aggregated `roiSnapshot` data across the event's confirmed `Investment` records.
- A sponsor-facing shareable version (same data, framed for an external audience) that can be sent to interested/confirmed sponsors from `organizer/sponsor-investor-matching`.

## Capabilities

### New Capabilities
- `organizer/post-event-report`: the report generation and its sponsor-facing shareable framing.

### Modified Capabilities
(none)

## Impact

- New file: `src/pages/OrganizerPostEventReport.tsx`.
- Reads `Event`, `Team`/leaderboard, and `Investment.roiSnapshot` — all already-seeded fields, no schema changes.
- Router: `src/router.tsx` — replace the `/organizer/events/:id/report` stub.
- No new dependencies — `recharts` for summary charts.
