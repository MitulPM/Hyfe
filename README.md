# Hyfe — Hackathon Lyfe

**One platform where hackathon participants, organizers, recruiters and sponsors plug into the same pipeline — opened up to the cities the walled networks never reach.**

Hyfe is a frontend-first product built as a portfolio case study: a complete, working app on a mocked backend. Every action reaches the person it's meant for, state survives a reload, and every number on screen is derived from the app's own records (or labelled as an estimate). There's no real auth, payments or third-party integration — the mock replaces the backend, not the product behaviour.

## The problem

Research across all four user types (see `docs/Problem Statement.md`) found that each persona's "obvious" feature already exists somewhere: swipe-matching for teammates, registration dashboards for organizers, leaderboards for recruiters. The open gap was the *connection*:

- **MLH Fellowship** proves a bundled organizer ↔ sponsor ↔ recruiter mechanism works commercially, but it's walled to MLH's own network.
- Independent organizers — disproportionately colleges in **tier-3/4/5 Indian cities** with no hackathon culture — have no equivalent. Recruiters and sponsors outside that network can't find them.
- Participants' real pain isn't finding teammates; it's **trusting a stranger's skills** and coordinating across scattered channels.
- Recruiters can only see talent from events **their own company** ran. Sponsors cold-email in, then can't measure what their money did.

**Hyfe's position:** the same proven mechanism, opened beyond the walled network — so a student anywhere, including one who has to become the organizer because nobody else will, gets the same access.

## What it does

| Persona | The core loop |
|---|---|
| **Participant** | Today → Discover ranked events → register → complementary-skill matching → **one journey page per event**: milestones, the next action, team space (skill coverage, checklist, pinned links, team thread), project submission, updates, results → **Me**: identity, verification, track record, and who can see and contact you |
| **Organizer** (same student, second mode) | A four-step creation wizard with a readiness checklist and public-page preview → an **event workspace**: status, what needs attention, then tools grouped as Setup · People · Communication · Sponsorships · Judging (opt-in) · Wrap-up |
| **Recruiter** | Cross-event talent directory (tier-3+ cities, skills, placement, trust; only people who chose to be discoverable) → a candidate drawer → a **pipeline** whose stages are derived from real activity, with board/list views, interview calendar and recorded outcomes |
| **Investor / sponsor** | Discover backable events ranked by focus area → a **sponsorship room** per event: packages with the organizer's track record, the conversation, spend tracking, an impact report (Reach · Engagement · Talent discovery · Outcomes, with a methodology note) and an activity timeline |

Across all four: a **Today** page (what needs you, newest first; "You're all caught up" when nothing does) and an **Inbox** that's a two-way chat, where every request (interview, sponsorship, team invite, judge invite) is a card that reads its live state.

Everything connects: an investor's interest notifies the organizer; the organizer's acceptance (confetti for a first sponsor) notifies the investor; a recruiter's interview request lands in the participant's inbox; a published leaderboard notifies every team and judge.

## Key product decisions

The full reasoning trail is in `docs/Decision Log.md`. The ones that shaped the product most:

- **Trust over matching.** Matching exists everywhere; the trust score (GitHub 45 / LinkedIn 25 / hackathon history 30, documented formula, 0 until a source is verified) answers "can I trust this stranger?". Connecting is simulated and framed honestly as designed, not solved.
- **Membership is always per event.** A single "current team" field caused the same bug four times; it was removed from the data model.
- **Judging is optional.** Hyfe doesn't dictate how events are scored. Organizers get a team progress tracker; judges score separately (overall, or an opt-in four-part rubric) and are averaged — no judge overwrites another.
- **One report model.** The organizer's report, the public sponsor link and the investor's ROI page read the same derived numbers, so they can't disagree. Unmeasurable figures (impressions) are explicitly labelled estimates.
- **The playbook is product, not text.** First-time-organizer advice becomes the defaults of a new event, and steps Hyfe can detect tick themselves.
- **Real-app behaviour over demo shortcuts.** A self-critique of all 44 specs (`docs/critique/`) found ~10 P0 and ~150 P1 issues; they were planned into nine waves and closed (`docs/critique/STATUS.md`). Features beyond the documented scope went to `docs/Feature Backlog.md` instead of into the build.

## Evidence: critique → restructure

The product was built, critiqued, and then restructured. Each step was measured where it could be.

**1. Self-critique of v1** (`docs/critique/`). About 10 P0 and 150 P1 issues, traced to five root causes: everyone was user-0, no navigation, mutable mock arrays, no runtime notifications, and invented numbers. All P0/P1 issues were closed (`docs/critique/STATUS.md`). The baseline is tagged `v1-baseline`.

**2. UI/UX audit** (`docs/UI-UX Audit.md`). Playwright plus axe-core, 52 routes × 3 variants:

| Metric (156 captures) | Before | After |
|---|---|---|
| Console errors | 156 | 0 |
| Serious/critical accessibility violations | 71 | 0 |
| Small tap targets on mobile | 347 | 157 (the rest are inline text links, which WCAG exempts) |

**3. Product Plan v2** (`docs/Product Plan v2.md`). This was a structural fix for "everything is good but scattered", in eight phases (P0–P7):

| Structure | v1 baseline | After P7 |
|---|---|---|
| Participant nav | 6 items (Home, Events, My team, Inbox, History, Trust score) | 5 (Today, Discover, My events, Inbox, Me) |
| Participant pages for one event | 4 (event feed, my team, project, results on the event page) | 1 journey page |
| Organizer event navigation | 8 flat tabs + Templates in the global nav | Overview + 6 grouped tools; judging opt-in; Wrap-up unlocks after the event |
| Recruiter lists to manage candidates | Shortlist + Interviews + Inbox + Dashboard | One pipeline with derived stages |
| Investor pages for one sponsorship | 3 (tiers, tracking, ROI) + Portfolio | 1 room + a Sponsorships list |
| Requests | Read-only Inbox sheets; deleted invites | Stateful requests with history, as cards in two-way threads |

**4. Usability: baseline vs retest.** The study uses the four tasks in `docs/Usability Test Kit.md`, with timing exported from the in-app study mode.

| Task | Baseline (v1) | Retest (after P7) |
|---|---|---|
| T1 Participant: invite a gap-filling teammate | _pending session_ | _pending session_ |
| T2 Organizer: accept a waiting sponsor | _pending session_ | _pending session_ |
| T3 Recruiter: request an interview with a tier-3 winner | _pending session_ | _pending session_ |
| T4 Investor: express interest in a recommended package | _pending session_ | _pending session_ |

Sessions are run by Mitul, and these rows are filled from `docs/research/metrics-sheet.csv` when they're done. With 3–5 people, the findings show where people struggle; they aren't statistical rates.

## What's deliberately not built

Real auth and a backend, real OAuth for trust, email/push delivery, payments and escrow (the investment tracker is an explicitly labelled transparency *concept*). Promising features — a cross-event verified leaderboard, a sponsor deal-flow view, saved-search alerts — are sized in `docs/Feature Backlog.md`; the 523-item master backlog is triaged in `docs/Feature Triage.csv`.

## Built with

Vite · React 19 · TypeScript · React Router · Tailwind v4 · shadcn/ui on Radix · Zustand + immer (one persisted store, actions as the only write path) · Recharts · Fuse.js · zod · date-fns. Specs are written and archived with OpenSpec (`openspec/specs/`: 150 specs, each small enough to build in one sitting).

## Run it

```bash
npm install
npm run dev     # http://localhost:5173
npm run build   # static build in dist/ (Cloudflare Pages ready: public/_redirects)
```

Pick a role on the start screen. Each role signs in as a pinned persona — Aarav Gupta (a student in Aligarh, running his first hackathon), Tanvi Pillai (recruiter, Nimbus Labs), Neha Kulkarni (investor, Banyan Capital). Data persists in the browser; **Settings → Reset data** restores the original state.
