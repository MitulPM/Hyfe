# Proposal

## Why

`docs/Pages.md` lists the per-event organizer dashboard (`/organizer/events/:id`) as Core, and `docs/Page Specs - Organizer.md` defines it. But when the page inventory was split into OpenSpec changes, `organizer-dashboard-widgets` was scoped to the role widgets on `/dashboard`, so this page was never specced or built. It is the only placeholder route left. Four finished flows redirect to it: Event Detail's "Manage event", plus the redirects after creating an event, editing one, and confirming auto-grouping.

## What Changes

- Replace the `/organizer/events/:id` placeholder with a real per-event hub. It shows a stat row (registrations vs. capacity, teamed vs. unteamed, days to registration deadline), a composition chart, and links to every per-event organizer tool (edit, broadcast composer, auto-grouping, sponsor matching, roster, judging, post-event report) plus the public event page.
- **Sharpens the page spec:** it asked for a "registrations-over-time" chart, but the data model has no per-registration timestamps, so any time series would be fabricated. This page charts the event's real composition (teamed / unteamed / open seats) instead, in line with the Decision Log's rule against displaying numbers nothing backs.
- Non-owners are redirected to the public event page, matching the edit route's existing guard.

## Capabilities

### New Capabilities
- `organizer/event-dashboard`: the per-event organizer hub at `/organizer/events/:id`.

### Modified Capabilities
(none)

## Impact

- New `src/pages/OrganizerEventDashboard.tsx`; `src/router.tsx` replaces the last remaining `stub()`.
- Reads existing mock data plus `useInvestmentsStore` (sponsor count) and `useJudgingStore` (leaderboard state). No schema changes.
