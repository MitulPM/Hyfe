# Proposal

## Why

`docs/Problem Statement.md` found organizer-participant communication is still solved with WhatsApp/Discord chaos, and `docs/Decision Log.md` records the deliberate scope cut away from a general community/document-builder toward a single typed broadcast feed. `docs/Page Specs - Organizer.md` ("Broadcast feed composer") and `docs/Features.md` establish the six item types (text, template, doc, photo, group, timer). This change specifies the compose side precisely — the object model, the `{placeholder}` resolution rules, and the exact posting behavior for each item type — grounded in `docs/Data Model.md`'s `BroadcastItem` shape. The participant-facing read view of the same feed is a separate capability (owned by another change) that must render exactly what this one writes.

## What Changes

- New composer at `/organizer/events/:id/feed/compose` with an item-type selector (text / template / doc / photo / group / timer).
- Template mode: pick a saved `MessageTemplate` or write inline with `{name}`/`{eventTitle}`/`{roundNumber}` tokens, with a live preview resolved against a sample seeded participant before posting.
- Timer mode: set an end time, with a live countdown preview matching what participants will see.
- Feed history below the composer, rendered with the same component the participant viewer capability uses, so the organizer sees exactly what was posted.
- Posting any item appends a new `BroadcastItem` to the event's feed, visible immediately.

## Capabilities

### New Capabilities
- `organizer/broadcast-feed-composer`: the compose-side UI and posting behavior for all six `BroadcastItem` types, including `{placeholder}` resolution rules.

### Modified Capabilities
(none)

## Impact

- New file: `src/pages/OrganizerBroadcastComposer.tsx`.
- New shared component: `src/components/broadcast/BroadcastFeedItem.tsx` (rendering, reused by the participant read-side capability — coordinate the exact prop shape so both sides render identically).
- Router: `src/router.tsx` — replace the `/organizer/events/:id/feed/compose` stub.
- Reads/writes `BroadcastItem` and `MessageTemplate` mock data per `docs/Data Model.md`.
- Depends on `organizer/message-template-library` existing for the "pick a saved template" path, but does not require it to ship first — inline template writing works standalone; the picker degrades to "no saved templates yet" if that capability isn't implemented.
