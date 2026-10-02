# Proposal

## Why

`docs/Page Specs - Organizer.md` ("Message template library") and `docs/Features.md` describe saved, reusable `{placeholder}` messages so an organizer doesn't retype the same round-reminder text for every event. This change specifies the CRUD behavior and its relationship to `organizer/broadcast-feed-composer`'s template picker precisely.

## What Changes

- New page `/organizer/templates` listing the organizer's saved `MessageTemplate` records (label + body preview).
- Create/edit/delete a template, with the same placeholder tokens (`{name}`, `{eventTitle}`, `{roundNumber}`) the composer supports.
- Starter templates seeded by default per `docs/Page Specs - Organizer.md`'s stated empty state, so the library never looks bare on first visit.

## Capabilities

### New Capabilities
- `organizer/message-template-library`: CRUD for `MessageTemplate` records.

### Modified Capabilities
(none)

## Impact

- New file: `src/pages/OrganizerTemplateLibrary.tsx`.
- Reads/writes `MessageTemplate` per `docs/Data Model.md`; the seed data already includes starter templates (`src/lib/mock-data/generate.ts`).
- Router: `src/router.tsx` — replace the `/organizer/templates` stub.
- No new dependencies.
