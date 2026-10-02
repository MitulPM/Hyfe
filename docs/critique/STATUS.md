# Critique status: P0/P1 → wave

This tracks the critique findings against the completion plan (Decision Log, 2026-10). Tick an item when the code that closes it has landed, and note the file. `[~] BL` means moved to `docs/Feature Backlog.md` by Mitul's scope call, not built. P2/P3 items are closed during each wave's sweep and in the wave 8 quality pass. They aren't tracked one by one here.

Waves:
- **W1** Platform
- **W2** Shell/Nav/Design
- **W3** Common
- **W4** Participant
- **W5** Organizer
- **W6** Recruiter
- **W7** Investor
- **W8** Quality
- **BL** Moved to the Feature Backlog

## Root causes (00)
- [x] W1: Identity hard-wired to user-0. Fixed with `useViewer()` and pinned personas (`src/lib/viewer.ts`, `mock-data/personas.ts`). Fix with `useViewer()` and pinned personas.
- [x] W1: One data layer, with no direct writes to mock arrays; persistence (`src/lib/db/`).
- [x] W1: Live indexes: the palette, `/search`, recruiter filter options, investor discovery.
- [x] W1: Removed `currentTeamId`; team membership is derived per event; one set of team rules (`src/lib/rules/team.ts`).
- [x] W1: A notifications emitter for every cross-persona action that exists so far (`notify` in `db/store.ts`, called from `db/actions.ts`). Judge-invite and mass-message actions arrive in W5/W6.
- [x] W1: Honest seed data: `registeredAt`, realistic submissions, trust potentials.
- [x] W2: Per-role navigation: a sidebar, plus a mobile bottom bar with a "More" sheet (`layouts/DashboardLayout.tsx`, `lib/nav.ts`).
- [x] W2: Route role-gating (`RequireRole`) and an event-owner guard (`OrganizerEventLayout`).
- [x] W2: Mode switch navigates to the dashboard (user menu and Settings).
- [x] W2: Fixed cross-role links: `/projects/:id`, the public `/events/:id/report`, and the organizer feed link.
- [x] W2: Route transitions, first-visit skeletons, dark-mode toggle (system default), `document.title` via PageHeader.

## Common (01)
- [x] W2: Inbox unreachable (P0). Now in every role's nav, with a reply-due badge.
- [x] W2: Command palette: a Radix dialog with a ⌘K hint; header Search opens it; role-aware commands.
- [x] W1: `readStoredRole` validation (`src/lib/session.tsx`).
- [x] W3: Participants can't set their skills (P0).
- [x] W3: Landing: "How it works" teaser, role preselect, below-the-fold content.
- [x] W3: Onboarding throws away the data entered; "Continue as".
- [x] W3: Event Detail: dates, sponsor logos, idempotent register, next step, feed preview, organizer feed link, leaderboard anchor, investor audience info.
- [x] W3: Profile: role-correct viewer, history and submissions (portable reputation).
- [x] W3: Notifications per viewer, with role-specific types.
- [x] W3: Inbox threads (interviews, sponsorship, mass messages, judge invites).
- [x] W3: Settings role fields and Reset data.
- [x] W3: Company page substance.

## Participant (02)

Closed early in W1, as side effects of the migration: the trust connect now reveals real values and recomputes the score, stored in the data layer; history is sorted by real date; Submission's Share no longer crashes without a clipboard; YOUR GROUP checks the card's own team; My Team is per event; the skill gap and team matching use the team at that event; Register is idempotent and leads on to "Find teammates". Each is re-verified in W4.

- [x] W2: Team matching unreachable: links missing `?eventId` (P0). Every entry point now carries the event.
- [x] W4: Trust connect shows zeros, score never recomputes, state lives only in the component (P0/P1).
- [x] W4: Skill gap uses the global team; viewer eligibility guard; trust breakdown on match cards.
- [x] W4: `acceptInvite` size and duplicate guards.
- [x] W4: My Team per event.
- [x] W4: History is not chronological, and has no submission links.
- [x] W4: Submission: dead Edit button, Share crash, boilerplate content, unreachable for its owner.
- [x] W4: Event feed orphaned; cards missing dates, deadline and prize.
- [x] W4: Broadcast viewer YOUR GROUP check; notify on new broadcasts.
- [x] W4: Dashboard widgets link onward.
- [~] BL: Team workspace.

## Organizer (03)
- [x] W2: No events list; dashboard doesn't link to the event hub; Create Event unreachable; Template Library unreachable (4× P0). Fixed with `/organizer/events`, nav items, and a dashboard link.
- [x] W2: Owner guards on the composer, auto-group, sponsors, roster, judging and report, via the event layout.
- [x] W5: Create/Edit: derived status, date defaults and order, inline errors, theme select, capacity guard.
- [x] W5: Invented registration ramp, replaced with a real chart from `registeredAt`.
- [x] W5: Auto-group: remainder teams, pool re-check, quality signals, notify.
- [x] W5: Composer: full-token preview through `BroadcastFeedItem`, timer, notify, reach count.
- [x] W5: Templates: empty state, starter templates, delete confirmation.
- [x] W5: Roster: filters and sort.
- [x] W5: Judging: rubric, per-judge averaging, controlled inputs, submission context, notify on publish, unpublish, organizer invites judges.
- [x] W5: Sponsors: "needs" listing, investor context, a declined status instead of delete, notify, first-sponsor confetti.
- [x] W5: QR: no auto-interest, richer landing, signup confetti, download QR.
- [x] W5: Report: public sponsor route, per-sponsor view, derived metrics, "registered" not "attendance".
- [x] W5: Playbook: per event, auto-complete, defaults flow into forms.
- [~] BL: Roster CSV/check-in, broadcast targeting/scheduling/edit.

## Recruiter (04)
- [x] W6: Interview loop: the participant decides and picks a slot; the recruiter can withdraw.
- [x] W6: Mass message delivers to the inbox and notifications; launch from the shortlist.
- [x] W6: Region, experience and outcome filters; live option lists; min/max validation.
- [x] W6: Candidate projects through `/projects/:id`; no blank `eventId`; roles not skills.
- [x] W6: Shortlist richer compare and bulk actions.
- [x] W6: Judge invite accept/decline, with team context.
- [x] W6: Dashboard pipeline widgets; remove the saved-searches widget.
- [~] BL: Saved searches, notes/stages, single-candidate message.

## Investor (05)
- [x] W7: Interest counted as deployed money → committed / pending / declined.
- [x] W7: Tracking/ROI for unconfirmed investments; ledger generated on confirm; ownership.
- [x] W7: Focus-area matching; honest "new matching" label.
- [x] W7: Unify the ROI report with the organizer's sponsor report.
- [x] W7: Discovery live list, URL filters, cards link to tiers, deduplicated action bar.
- [x] W7: Tier detail audience context.
- [~] BL: Deal-flow view, follow events.

## Close-out (2026-10-02)
Every W1–W8 item is closed. Each wave is an archived OpenSpec change: platform-foundations, shell-navigation-design-system, common-completion, participant-completion, organizer-completion, recruiter-completion, investor-completion, quality-pass. Two items were closed in a different shape than planned, by Mitul's calls:
- Judging is an optional tool, with a team progress tracker; the rubric is opt-in.
- Recruiter "bulk interview requests" became per-row request actions on the shortlist, plus "Message selected". Bulk scheduling across candidates didn't fit the candidate-picks-a-slot model.

Verification: `npm run build` and `oxlint` are clean, `openspec validate --specs --strict` passes 46/46, and a seed integrity check ran in Node. There was no browser pass, per Mitul's standing instruction.
