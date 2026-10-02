# Proposal

## Why

Per `docs/Page Specs - Participant.md`, the submission/showcase page is the artifact that makes hackathon performance legible to recruiters later (`recruiter/candidate-detail`, a different batch's capability, will embed this same content). Secondary priority, currently a placeholder.

## What Changes

- New page `/participant/submissions/:id`, replacing the current placeholder.
- Displays project title/description, a demo link, credited team, tech tags, and a "share" action (copies a shareable URL — no real external sharing integration).
- Draft vs. published state, editable only by the submission's own team.

## Capabilities

### New Capabilities
- `participant/submission-showcase`: the submission display and share action.

### Modified Capabilities
(none)

## Impact

- New file `src/pages/ParticipantSubmission.tsx`.
- `src/router.tsx`: replace the `/participant/submissions/:id` stub.
- Note for the recruiter batch: `recruiter/candidate-detail` should reuse this component/route rather than re-implement submission rendering.
