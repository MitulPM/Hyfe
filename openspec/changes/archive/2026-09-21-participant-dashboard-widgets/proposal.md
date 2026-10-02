# Proposal

## Why

`src/pages/Dashboard.tsx` already implements a `ParticipantDashboard` widget set inline (built in Phase 1, ungoverned by any spec). This proposal formalizes that already-working behavior into a precise capability so future changes to it are deliberate, not incidental — per `docs/Page Specs - Common.md`'s "Home/dashboard shell" participant bullet list. Scope is strictly the widget content; the shared shell (nav, role label, avatar menu) is `common/dashboard-shell`, a different capability.

## What Changes

- Formalizes (and where the current implementation is imprecise, sharpens) the four widgets: next deadline, team status, trust score summary, suggested events.
- No new UI — this proposal may result in only minor implementation adjustments to `src/pages/Dashboard.tsx`'s existing `ParticipantDashboard` function to match the sharpened spec exactly.

## Capabilities

### New Capabilities
- `participant/dashboard-widgets`: the four participant-specific dashboard widgets and their empty states.

### Modified Capabilities
(none)

## Impact

- `src/pages/Dashboard.tsx` (existing `ParticipantDashboard` function) — adjust only where implementation deviates from the sharpened spec.
