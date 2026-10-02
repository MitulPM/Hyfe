# Proposal

## Why

`docs/Page Specs - Organizer.md` ("Create / manage event") and `docs/Decision Log.md` are explicit that event creation/management is deliberately table-stakes, not Hyfe's differentiator — every existing hackathon platform (Devpost, Devfolio, HackerEarth) ships this already. It still has to exist and work cleanly, though: every other organizer capability (broadcast composer, auto-grouping, sponsor matching) depends on an `Event` the organizer has actually created. This change specifies that baseline form precisely so it's a solid, unglamorous foundation rather than an afterthought. Currently only a router stub exists at `/organizer/events/new` and `/organizer/events/:id/edit`.

## What Changes

- New event creation form at `/organizer/events/new` covering every `Event` field from `docs/Data Model.md`: basics (title, theme, description, rules, coverImage), dates (regOpen, regDeadline, start, end), mode/location (mode, city, cityTier), capacity, prizes, and sponsorship tiers (name, price, perks — a repeatable sub-form).
- New edit form at `/organizer/events/:id/edit` reusing the same field set, pre-filled from the existing `Event`.
- Draft vs. published state distinguishing an event still being set up from one visible to participants/recruiters/investors.

## Capabilities

### New Capabilities
- `organizer/create-manage-event`: the event setup form — required fields, draft/publish state, and the sponsorship-tier sub-form.

### Modified Capabilities
(none)

## Impact

- New file: `src/pages/OrganizerCreateEvent.tsx` (shared by both routes, or a thin edit wrapper around a shared form component).
- Router: `src/router.tsx` — replace both `/organizer/events/new` and `/organizer/events/:id/edit` stubs.
- Writes to the existing `Event` shape in `src/lib/mock-data` — no schema changes.
- No new dependencies — shadcn `Form`/`Input`/`Textarea`/`Select` plus a date field (shadcn does not currently have a `DatePicker` installed; this change adds one via `shadcn add` from the existing registry, not a new library).
