# Design

## Context

See `proposal.md` - Why. This capability's output (`BroadcastItem[]`) is consumed by a separate capability (the participant read-side feed viewer), built independently. The rendering must match exactly or the organizer's live preview will lie about what participants actually see.

## Goals / Non-Goals

- Goal: one shared rendering component for a `BroadcastItem`, used by both this composer's "feed history" section and the participant viewer, so there is exactly one place that knows how to render each of the six types.
- Goal: placeholder resolution is a pure function, independent of the composer's React state, so both the live preview and (eventually) the participant-side resolved view call the same logic.
- Non-goal: rich text formatting, markdown, or file upload for doc/photo — `attachmentUrl` is a plain string field per `docs/Data Model.md`; this change uses a URL input or a small set of seeded placeholder asset URLs, not a real upload flow.

## Decisions

**Shared `BroadcastFeedItem` component lives outside both pages' directories, at `src/components/broadcast/`.** Neither the organizer composer nor the participant viewer "owns" it — putting it in a shared location signals that explicitly and avoids either capability importing from the other's page directory.
- *Alternative considered*: participant viewer imports the organizer composer's local rendering logic. Rejected — creates an awkward cross-page dependency; a shared component makes the contract explicit.

**Placeholder resolution as a pure function `resolveTemplate(body: string, context: { name, eventTitle, roundNumber? }): string`**, using a simple regex replace for the three known tokens and leaving anything else untouched (per the spec's "unresolvable token" scenario). Lives in `src/lib/broadcast/resolve-template.ts`, imported by both the composer's live preview and the participant viewer.

**Timer countdown is computed client-side from `timerEndsAt`, not pushed.** No backend exists to push updates; both the organizer's preview and the participant's read view independently compute remaining time from the stored ISO timestamp on an interval (e.g., `setInterval` every second), which is why "identical in appearance" in the spec means identical *computation*, not a shared live connection.

## Risks / Trade-offs

- [Risk] Building the shared `BroadcastFeedItem` component here, before the participant read-side capability exists, means this change effectively also defines that component's props/contract unilaterally. → Mitigation: keep the component's props to exactly the `BroadcastItem` fields from `docs/Data Model.md` plus a `viewerUserId` (needed for the "is this my group" tagging on the read side) — a narrow, data-shape-driven contract that the participant capability can consume without renegotiation.

## Migration Plan

N/A — new page, new shared component, nothing existing to migrate. Router stub replaced in this change.
