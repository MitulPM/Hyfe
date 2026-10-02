# Feature Backlog

These are candidate features that are **not in the current scope**. The current scope is closing every gap against [Features](./Features.md), [Pages](./Pages.md), the Page Specs and the [Style Guide](./Style%20Guide.md), as planned after the critique in `docs/critique/`. This list exists so that good ideas are captured and sized instead of creeping into the build. Any item can be pulled into scope later through its own OpenSpec change and a Decision Log entry.

How to read each entry:
- **Value:** why it matters, and to whom.
- **Grounded in:** where the need comes from. "Features.md (unbuilt)" means the docs already listed it but it was never built. "Critique" means the 2026-10 critique surfaced it.
- **Depends on:** what has to exist first.
- **Size:** S is under half a day, M is about a day, L is several days.

---

## Participant

| Feature | Value | Grounded in | Depends on | Size |
|---|---|---|---|---|
| Bookmark / save events | Shortlist events without registering, and come back before the deadline | Features.md Standard (unbuilt) | Data layer (wave 1) | S |
| Deadline & event reminders | Nudges before a registration deadline, kickoff or submission. Settings already has a toggle that does nothing. | Features.md Standard (unbuilt) | Notifications emitter, bookmarks | M |
| ~~Team workspace (lite)~~ → **in scope** (UX Restructure Plan, 2026-10-02) | Pinned links (repo, Figma, doc), a short task checklist and team-scoped posts on My Team. It answers the "replace WhatsApp" pain without rebuilding Slack. | Page Specs, critique 02 | Per-event team derivation | M |
| Team chat | Real-time team messaging | Critique 02 | Team workspace and a real backend | L |
| Teammate endorsements | Teammates vouch for skills after an event, which feeds trust | Critique 02 (score improvement) | Trust recompute formula | M |
| Public portfolio URL | A shareable, login-free page of the participant's verified history | Features.md "portable reputation" | Role-neutral `/projects/:id` | M |
| Skill-gap learning suggestions | "Your team lacks backend; here's what to learn" | Critique 02 | Skill gap per event | S |
| Calendar export (.ics) | Put event dates in a personal calendar | Critique 02 | — | S |
| Looking-for-team status | A visible "open to teams" flag that boosts the participant in matching | Critique 02 | Team matching | S |
| Rematch past teammates | Invite a previous team to a new event in one tap | Critique 02 | History, invites | S |

## Organizer

| Feature | Value | Grounded in | Depends on | Size |
|---|---|---|---|---|
| Roster CSV export | The most common real roster job | Critique 03 §7 | — | S |
| Check-in (real attendance) | Turns "registered" into attended, and makes reports honest | Critique 03 §7, §11 | Roster | M |
| Broadcast audience targeting | Send to everyone, to the unteamed, or to one team | Critique 03 §5 | Notifications emitter | M |
| Broadcast scheduling | "Send 48 hours before kickoff" (the playbook advice) | Critique 03 §5 | A scheduler (simulated) | M |
| Broadcast edit / delete | Fix a typo after posting | Critique 03 §5 | — | S |
| Multi-round timeline | Round 1, round 2 and the final, each with deadlines and timers | Page Specs (timer items) | Event model extension | L |
| Co-organizer roles | Share event management | Critique 03 | Identity model | M |
| Clone event / recurring series | Run the next edition fast | Critique 03 | Create/Edit | S |
| Waitlist when full | Capture demand beyond capacity | Critique 03 | Registration model | M |
| Organizer credibility indicators | Past events run and attendance track record, shown to investors | Features.md Investor Nice-to-have (unbuilt) | Check-in | M |
| Registration form builder | Custom questions per event | Critique 03 | — | L |
| Prize distribution tracking | Record who received what | Critique 03 | Judging | M |
| Mentor / office-hours booking | Help for teams during the event | Critique 03 | — | L |
| Logistics / swag checklist | An extension of the playbook | Critique 03 §12 | Playbook | S |

## Recruiter

| Feature | Value | Grounded in | Depends on | Size |
|---|---|---|---|---|
| **Cross-event verified leaderboard** | Performance aggregated across independent hackathons. This is the confirmed unsolved gap. | Features.md Outright innovation (unbuilt) | Per-judge averaged judging, history | L |
| Saved searches with alerts | "Notify me when someone matching X wins". The data model already has `savedSearches`. | Features.md Nice-to-have (unbuilt) | Notifications emitter | M |
| Candidate notes, tags, pipeline stages | A working hiring pipeline | Critique 04 §3 | Shortlist | M |
| Single-candidate messaging | A 1:1 message without an interview request | Critique 04 §2 | Inbox threads | S |
| Outreach templates | Reuse the organizer template pattern for recruiters | Critique 04 §5 | Shared token resolver | S |
| Similar candidates | "More like this" on Candidate Detail | Critique 04 §2 | Matching engine | M |
| Sponsored hiring challenges | A company-set problem statement at an event | Critique 04 | Sponsorship | L |
| Team-level hiring | Hire a whole winning team | Critique 04 | — | M |
| ATS export | Push the shortlist to an applicant tracking system (mocked) | Critique 04 | — | S |

## Investor / Sponsor

| Feature | Value | Grounded in | Depends on | Size |
|---|---|---|---|---|
| **Deal-flow / talent-pipeline view** | Which events are producing strong early teams worth tracking | Features.md Outright innovation (unbuilt) | Derived judging and report metrics | L |
| Follow events | Track without committing. `followedEvents` is modelled but unused. | Critique 05 §1 | Notifications emitter | S |
| Co-sponsorship pooling | Several firms fund one tier together | Critique 05 | Sponsorship model | L |
| Portfolio impact report | Underserved reach across every backed event | Critique 05 §4 | Derived report model | M |
| Organizer track-record scoring | A credibility signal before backing | Critique 05 §2 | Organizer credibility | M |
| Milestone release approvals | The investor approves each tranche (concept only) | Critique 05 §3 | Ledger on confirm | M |
| Perks fulfilment tracker | Did the logo placement and talk happen? | Critique 05 | — | M |
| Compare events side by side | Choosing between events to back | Critique 05 §1 | Discovery | S |

## Platform

| Feature | Value | Grounded in | Depends on | Size |
|---|---|---|---|---|
| Real auth and backend | Replace the mocked data layer behind the `useResource` seam | Plan wave 1 | — | L |
| Real GitHub/LinkedIn OAuth | A genuine trust signal | Features.md (mocked today) | Backend | L |
| Email / push notification delivery | Reach users outside the app | Critique 00 §D | Backend | M |
| i18n (Hindi and regional languages) | Reach in tier-3/4/5 cities, the core mission | Product Idea | — | L |
| PWA / offline | Patchy connectivity in target regions | Critique 00 §F | — | M |
| Product analytics events | Measure the funnels for the case study | — | — | S |
| Admin moderation | Abuse reports, takedowns | — | Backend | L |
| Fraud / abuse signals | Fake events, fake sponsors | Features.md honesty note | Backend | L |
| Public API | Organizers syncing their own tools | — | Backend | L |
