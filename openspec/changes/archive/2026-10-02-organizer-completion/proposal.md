# Proposal

## Why
Critique 03 (all twelve organizer specs) and STATUS.md W5. Grounded in docs/Page Specs - Organizer.md and docs/Features.md (the organizer ↔ sponsor marketplace, auto-grouping, the first-time playbook).

## What Changes
Decisions with Mitul (2026-10):
- **Judging is an optional tool.** Hyfe doesn't dictate how events are scored. Organizers get a team progress tracker. Judges score separately (an overall score by default, or the optional four-part rubric the organizer switches on), and the leaderboard averages them.
- **Declined sponsorship interest** stays on the investor's record as Declined, and the investor is notified.

Changes by area:
- **Create/Edit:**
  - Per-field inline errors from one zod schema, and date-order validation.
  - Status follows the dates.
  - A theme list with "Other", plus team size, sponsor needs, and tier slots.
  - Capacity can't drop below registrants.
  - Playbook defaults: open about four weeks out, close five days before kickoff, the Community/Growth/Anchor ladder.
  - A sticky action bar, and saved drafts for new events.
- **Overview:** an "Up next" list, consistent team counts, registration timing, sponsor replies due, and judging progress.
- **Organizer dashboard:** a playbook progress callout, the featured event with linked actionable stats, a real registration chart from `registeredAt`, and all events.
- **Teams tab:**
  - Every team's timeline (formed, members joined, team card, project, judges' scores, placement).
  - Auto-grouping with balanced remainders, so there's no team of one.
  - Proposal quality signals, a "New team" move target, and notifications on creation.
- **Composer:**
  - The preview is the real feed item, including a live timer.
  - Token chips, unknown-token warnings, and event-wide tokens filled at post time.
  - Reach count, templates with "Manage templates", `?template=` deep links, and notifications to registrants.
- **Templates:** starter templates, token chips with a live preview, confirm-before-delete, and "Use".
- **Roster:** filters (team status, experience, skill), sorting, profile links, mobile rows, and assignment through team rules with notification.
- **Judging:**
  - Per-judge controlled inputs with inline validation.
  - An optional rubric.
  - Members and project shown inline.
  - Progress, publish/unpublish, and scoring that opens when the event goes live.
  - A judges list, and inviting recruiters as judges.
- **Sponsors:**
  - Needs and a package ladder with slots taken.
  - Interest with firm context (focus, past backing, firm page).
  - Accept, with first-sponsor confetti, and decline with a confirm (marked Declined).
  - Focus-matched investor suggestions.
  - An investor link with a downloadable QR.
- **QR landing:** an event pitch (organizer, city tier, registrants, needs, price-from), one-step signup with focus areas, confetti, and no automatic interest.
- **Report:** one derived model (`src/lib/report.ts`) shared with the public link and the investor ROI page. "Registered", not "attendance". Organizer-reported impressions are labelled as estimates.
- **Playbook:** progress per event, steps that complete themselves when Hyfe can detect them, stable ordering, and a completion moment.
