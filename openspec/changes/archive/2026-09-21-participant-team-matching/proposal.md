# Proposal

## Why

This is Hyfe's flagship differentiator on the participant side. `docs/Problem Statement.md` found that swipe-based hackathon team matching is already commoditized — cloned by multiple live apps under the exact name "HackMate" — so a generic "browse and connect" flow would read as unoriginal. The sharper, research-confirmed gap is that participants can't tell whether a stranger's claimed skills are real, and ad hoc self-formed teams skew toward "relevant buddy groups" rather than complete, complementary teams. `docs/Features.md` and `docs/Page Specs - Participant.md` ("Team matching / suggested teammates") already establish the core mechanic (90% complementary-role / 10% same-role weighting, experience-tier awareness); this change sharpens that into an exact, implementable scoring algorithm and interaction spec — the page currently only exists as a router `stub()` placeholder.

## What Changes

- New page `/participant/team-matching?eventId=` rendering AI-weighted teammate suggestions for a given event, replacing the current placeholder.
- New pure client-side matching/scoring function (no backend, no real ML) that ranks candidate teammates by complementary-skill weighting and experience-tier compatibility, per `docs/Features.md`.
- New "send invite" interaction, writing a pending invite that the recipient sees surfaced on their own `/participant/my-team` page (built in a separate change — this change stops at the sending side and the shared mock-data shape for an invite).
- Skill-gap summary UI showing the viewer what roles their current (forming) team is missing.

## Capabilities

### New Capabilities
- `participant/team-matching`: AI-weighted teammate suggestion engine and the page that surfaces it — the core mechanic for how the matching score is computed, ranked, filtered by experience tier, and presented, plus the invite-sending interaction.

### Modified Capabilities
(none — `Team`/`ParticipantProfile` mock-data shapes already exist per `docs/Data Model.md` and are reused as-is; this change only adds the scoring/ranking logic and the page consuming them)

## Impact

- New file: `src/pages/ParticipantTeamMatching.tsx` (or equivalent) plus a new matching-engine module under `src/lib/`.
- Router: `src/router.tsx` — replace the `/participant/team-matching` stub with the real route.
- Reads existing mock data (`ParticipantProfile[]`, `Event`) from `src/lib/mock-data`; no schema changes needed.
- No new dependencies expected — pure TypeScript scoring logic plus existing shadcn/ui components.
