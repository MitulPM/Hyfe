# Design

## Context

See `proposal.md` - Why and Impact. Per-item rendering (text/template/doc/photo/group/timer) is not this capability's decision to make — `organizer/broadcast-feed-composer`'s design.md defines a shared `BroadcastFeedItem` component and `resolveTemplate` function precisely so the organizer's compose-side preview and this read-side view can never visually diverge. The only genuinely new technical concern here is how the live-updating timer item ticks on a page that only reads data, never writes it.

## Goals / Non-Goals

- Goal: the timer updates without a memory-leaking interval when the page unmounts.
- Non-goal: second-level precision — minute-level updates are sufficient per the spec.

## Decisions

**Timer countdown uses a single `setInterval` at the page level (not one per timer item)** that ticks a `now` state value once per minute; each timer item derives its remaining-time display from `timerEndsAt - now` on render, rather than each item running its own interval. Cleared in a `useEffect` cleanup on unmount.
- *Alternative considered*: per-item intervals. Rejected — unnecessary duplication when a single shared clock tick serves every timer item on the page.

## Risks / Trade-offs

- [Risk] A minute-level tick means a timer showing "ends in <1 minute" doesn't visibly count seconds. → Mitigation: acceptable per the spec's explicit "at least once per minute" requirement; not a real deadline system, just a visible urgency cue.
