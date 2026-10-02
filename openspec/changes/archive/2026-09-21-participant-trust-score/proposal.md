# Proposal

## Why

`docs/Features.md` and `docs/Decision Log.md` establish the trust score as the participant-side "outright innovation" — a verified-skill signal that later becomes the recruiter's cross-event hiring signal (`recruiter/talent-directory`, owned by another batch). It is explicitly mocked: no real GitHub/LinkedIn OAuth. This proposal specs exactly what "mocked" means so the page can't drift into implying a real integration.

## What Changes

- New page `/participant/trust-score`, replacing the current placeholder.
- Displays `TrustScoreBreakdown` (overall score, GitHub/LinkedIn sub-scores, hackathon history) per `docs/Data Model.md`.
- "Connect GitHub" / "Connect LinkedIn" buttons, shown only when `connected.github`/`connected.linkedin` is `false`, which on click flip that flag and populate the already-seeded (not newly generated) breakdown data for that source — no real OAuth redirect, no network call.

## Capabilities

### New Capabilities
- `participant/trust-score`: the score breakdown display and the mocked connect interaction.

### Modified Capabilities
(none)

## Impact

- New file `src/pages/ParticipantTrustScore.tsx`.
- `src/router.tsx`: replace the `/participant/trust-score` stub.
- Reuses `scoreColor` from `src/lib/score-color.ts` (already built for `Profile.tsx`).
