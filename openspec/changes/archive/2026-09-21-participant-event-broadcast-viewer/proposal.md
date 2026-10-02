# Proposal

## Why

`docs/Decision Log.md` establishes the organizer's broadcast feed as one object model with multiple item types (text/template/doc/photo/group/timer) — the WhatsApp-group replacement. This proposal specs the participant-facing *read* side of that feed. The organizer-facing *compose* side is a separate capability owned by the organizer batch; this change only covers rendering, not authoring.

## What Changes

- New page `/participant/events/:id/feed`, replacing the current placeholder.
- Renders `BroadcastItem[]` for the event in reverse-chronological order, one rendering rule per `type`: `text` (plain), `template` (resolve `{placeholder}` tokens against the viewer's own name/data), `doc`/`photo` (attachment preview), `group` (see `participant/my-team` — the "YOUR GROUP" tagging logic is specified there and reused here, not redefined), `timer` (live countdown to `timerEndsAt`).

## Capabilities

### New Capabilities
- `participant/event-broadcast-viewer`: the read-only rendering of an event's typed broadcast feed.

### Modified Capabilities
(none)

## Impact

- New file `src/pages/ParticipantEventFeed.tsx` (broadcast viewer — distinct from `participant/event-feed`'s discovery feed; name carefully to avoid confusion, e.g. `ParticipantBroadcastFeed.tsx`).
- `src/router.tsx`: replace the `/participant/events/:id/feed` stub.
- Reads `BroadcastItem[]` from `src/lib/mock-data`; no schema changes.
- **Depends on `organizer/broadcast-feed-composer`**: that capability's design.md defines a shared `BroadcastFeedItem` component (`src/components/broadcast/`) and a pure `resolveTemplate` function (`src/lib/broadcast/resolve-template.ts`) specifically so the organizer's live preview and this participant viewer render every item type identically. This page consumes those, it does not define its own per-type rendering rules. Whichever of the two capabilities is implemented first creates that shared component/function; the other imports it as-is rather than duplicating or renegotiating its contract.
