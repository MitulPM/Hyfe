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
| **Participant** | Ranked event feed → register → complementary-skill team matching (per event, trust-weighted) → team, project page and a portable, verified track record |
| **Organizer** (same student, second mode) | Create an event with playbook defaults → auto-group people without a team → broadcast updates → track every team's progress → optional judging → land sponsors via an investor QR link → a post-event report sponsors can open without an account |
| **Recruiter** | Cross-event talent directory (filter by tier-3+ cities, skills, placement, trust) → shortlist and compare → propose interview times (the candidate picks one) → judge events by invitation |
| **Investor / sponsor** | Discover backable events ranked by focus area → compare packages against who they reach → interest → tracked spend plan → ROI report from the same numbers the organizer sees |

Everything connects: an investor's interest notifies the organizer; the organizer's acceptance (confetti for a first sponsor) notifies the investor; a recruiter's interview request lands in the participant's inbox; a published leaderboard notifies every team and judge.

## Key product decisions

The full reasoning trail is in `docs/Decision Log.md`. The ones that shaped the product most:

- **Trust over matching.** Matching exists everywhere; the trust score (GitHub 45 / LinkedIn 25 / hackathon history 30, documented formula, 0 until a source is verified) answers "can I trust this stranger?". Connecting is simulated and framed honestly as designed, not solved.
- **Membership is always per event.** A single "current team" field caused the same bug four times; it was removed from the data model.
- **Judging is optional.** Hyfe doesn't dictate how events are scored. Organizers get a team progress tracker; judges score separately (overall, or an opt-in four-part rubric) and are averaged — no judge overwrites another.
- **One report model.** The organizer's report, the public sponsor link and the investor's ROI page read the same derived numbers, so they can't disagree. Unmeasurable figures (impressions) are explicitly labelled estimates.
- **The playbook is product, not text.** First-time-organizer advice becomes the defaults of a new event, and steps Hyfe can detect tick themselves.
- **Real-app behaviour over demo shortcuts.** A self-critique of all 44 specs (`docs/critique/`) found ~10 P0 and ~150 P1 issues; they were planned into nine waves and closed (`docs/critique/STATUS.md`). Features beyond the documented scope went to `docs/Feature Backlog.md` instead of into the build.

## What's deliberately not built

Real auth and a backend, real OAuth for trust, email/push delivery, payments and escrow (the investment tracker is an explicitly labelled transparency *concept*). Promising features — a cross-event verified leaderboard, a sponsor deal-flow view, a team workspace, saved-search alerts — are sized in `docs/Feature Backlog.md`.

## Built with

Vite · React 19 · TypeScript · React Router · Tailwind v4 · shadcn/ui on Radix · Zustand + immer (one persisted store, actions as the only write path) · Recharts · Fuse.js · zod · date-fns. Specs are written and archived with OpenSpec (`openspec/specs/`, 46 capabilities).

## Run it

```bash
npm install
npm run dev     # http://localhost:5173
npm run build   # static build in dist/ (Cloudflare Pages ready: public/_redirects)
```

Pick a role on the start screen. Each role signs in as a pinned persona — Aarav Gupta (a student in Aligarh, running his first hackathon), Tanvi Pillai (recruiter, Nimbus Labs), Neha Kulkarni (investor, Banyan Capital). Data persists in the browser; **Settings → Reset data** restores the original state.
