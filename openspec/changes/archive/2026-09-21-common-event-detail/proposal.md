# Proposal

## Why

Per `docs/Page Specs - Common.md`, Event Detail is "the single most-shared page — every role lands here with a different action bar," and it's a dependency of nearly every role-specific hero flow (participant registration, organizer management, recruiter judging, investor sponsorship). It currently only exists as a router `stub()` placeholder. This proposal specs it precisely before any role-specific change can meaningfully link to a real target.

## What Changes

- New page at `/events/:id` rendering event details (cover, title, theme, dates, mode/location, capacity, description, rules, prizes, sponsor logos) from the seeded `Event` record.
- Role-aware, sticky action bar: logged-out/read-only (from Landing) shows no action; Participant shows Register/Join-team; Organizer shows Manage (only when they own the event, i.e. `Event.organizerId` matches the viewer); Recruiter shows View-leaderboard/Judge; Investor shows View-sponsorship-tiers/Express-interest.
- Broadcast feed preview (most recent items) shown only to a registered participant or the owning organizer, linking to the full feed page (built in a separate change).

## Capabilities

### New Capabilities
- `common/event-detail`: the shared event page and its role-aware action bar.

### Modified Capabilities
(none)

## Impact

- New file `src/pages/EventDetail.tsx`.
- Router: replace the `/events/:id` stub in `src/router.tsx`.
- Reads `Event` (and nested `sponsors`, `sponsorshipTiers`, `teams`, `leaderboard`, `BroadcastItem[]` for the preview) from `src/lib/mock-data`; no schema changes.
- Links to several not-yet-built role-specific pages (registration action, organizer manage, judging, sponsorship tiers, broadcast feed) — those targets are covered by their own changes; this change's action buttons SHALL route to the correct URL pattern even before those pages exist, per `docs/Pages.md`'s route list, so linking doesn't need revisiting later.
