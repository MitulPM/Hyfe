# UX Restructure Plan: packaging Hyfe per user type

**Status:** superseded by `docs/Product Plan v2.md` (2026-10-02), which folds in ChatGPT's review and the 523-feature backlog triage. Kept for the reasoning trail.

**Why:** Every feature works, but each one is a separate destination. A person has to know *where* a thing lives, rather than the app bringing the right tools to the job in front of them. This plan reorganizes the app around each persona's **job** and **primary object**, and packages tools into **packs**.

---

## 1. Diagnosis: what's scattered, and which law it breaks

| Where | What happens today | UX law broken |
|---|---|---|
| **Participant** | One event's journey (register → team → build → submit → results) is spread over 6 places: Event Detail, Team matching, My Team, Event updates, Project page, History. | **Proximity / Common region:** related things aren't grouped. **Tesler's law:** the user carries the complexity of stitching it together. |
| Participant | Reputation is split across Profile, History and Trust score: three nav items for one idea. | **Hick's law:** six nav items, three of them about the same thing. |
| Participant | My Team is a member list with buttons. Nothing to *do* with the team, no sense of "where are we". | **Goal-gradient effect:** no visible progress toward submission. **Zeigarnik:** no open loops to pull you back. |
| **Organizer** | Eight event tabs, all with equal weight. Templates and Playbook live outside the event, even though they're used *for* an event. | **Miller's law / chunking:** eight peers instead of a few chunks. **Proximity:** templates sit away from the composer. |
| Organizer | Judging is "optional" (Mitul's call), yet it's a permanent tab, and so are Report and Sponsors before they matter. | **Progressive disclosure:** tools show before they're relevant. |
| **Recruiter** | Talent, Shortlist, Interviews and Inbox are four lists of the same people in different states. A candidate's status is only knowable by visiting each. | **Jakob's law:** recruiters expect a *pipeline* (ATS mental model), not four lists. |
| **Investor** | One sponsorship's life (packages → interest → confirmation → spend → ROI) spans the tier page, Inbox, tracking and the ROI page, each a separate URL. | **Common region:** one deal should be one place. |
| **Inbox (all)** | A list that opens a side sheet. You can't reply; requests are buttons in a drawer; there's no conversation history. | **Jakob's law:** everyone knows chat apps (WhatsApp, Slack). Ours looks like an admin table. |
| Shell | Bell (Notifications) and Inbox overlap. Search sits in two places (header and /search). | **Occam's razor:** two ways to do one thing, with no clear difference. |

---

## 2. Organizing principles (the laws we apply everywhere)

1. **One primary object per persona, and everything hangs off it.**

   | Persona | Primary object |
   |---|---|
   | Participant | **my event** (with my team inside it) |
   | Organizer | **the event** |
   | Recruiter | **the candidate** |
   | Investor | **the deal** (a sponsorship) |

2. **Packs (chunking + common region).** Tools are grouped into 3–5 named packs per workspace, each with an icon, a one-line purpose and a live status line ("12 people without a team"). This is Mitul's "feature batteries" idea.
3. **Progressive disclosure.** Packs that don't apply yet show as *locked, with when they unlock* ("Results unlock after the event"). Optional packs (Judging) are *switched on* by the organizer.
4. **≤ 5 primary nav items per role (Hick's law),** with the one most-used action reachable within one tap (**Fitts's law:** bottom bar on mobile, primary button top-right on desktop).
5. **A journey tracker on every primary object (goal-gradient).** A stepper showing where you are and the single next step.
6. **Familiar patterns (Jakob's law):**
   - Inbox works like a chat app.
   - Recruiter Pipeline works like an ATS board.
   - Organizer workspace works like a project dashboard.
   - Investor deals work like a deal room.
7. **One signal per surface (Von Restorff):** the lime accent marks only the next action or the thing waiting on you.
8. **Instant feedback (Doherty threshold):** every action confirms in place (optimistic UI, toasts with Undo), with no full-page jumps.
9. **End on a high (peak-end rule):** each journey has a designed finish: team complete (confetti), project submitted, first sponsor, results published, interview booked.

---

## 3. Target structure per persona

### 3.1 Participant: "My events" hub

**Nav (5):** Home · Discover · My events · Inbox · Me

| Area | What it becomes |
|---|---|
| **Home** | A "Today" feed: the next deadline, open invites and interview requests (actionable inline), updates from your events, and one suggested event. |
| **Discover** | The ranked event feed, search and filters (absorbs /search for events). |
| **My events → Event space** `/participant/events/:id` | **The core change.** One page per event, with a journey stepper: *Registered → Team formed → Building → Submitted → Results.* It holds four packs. |
| **Me** | One reputation page: profile, trust score (with connect), history and projects as sections or tabs. It replaces three nav items. |

The four packs in the Event space:
- **Team:** members and roles, the skill-coverage meter (team matching inline as "Fill your gaps"), invites sent and received.
- **Updates:** the organizer's feed, with the YOUR GROUP card pinned.
- **Project:** a submission card (start → edit → submit) with a deadline countdown.
- **Results:** locked until published.

**Team space (decision 2):** if approved, a team chat thread plus pinned links (repo, Figma, doc) and a shared checklist, inside the Team pack.

### 3.2 Organizer: "Event workspace" with packs

**Nav (4):** Home · Events · Inbox · Playbook (Playbook becomes a guide that also appears as a side panel inside the workspace)

The **event workspace** `/organizer/events/:id` replaces the eight tabs:
- A **pack launcher** on Overview: each pack is a tile with a status line and the next action.
- A **left sub-nav by pack** (desktop) or a pack switcher (mobile).
- The event journey stepper: *Setup → Registration → Teams → Live → Judging → Wrap-up.*

| Pack | Contains (existing features, regrouped) | Shows when |
|---|---|---|
| **Setup** | Event details, timeline, team size, capacity, prizes, packages (today's Edit) | Always |
| **People** | Roster · Teams progress tracker · Auto-grouping · Assign | Always |
| **Communication** | Feed composer · Templates (moved here from the global nav) · Messages with participants (Inbox filtered to this event) | Always |
| **Sponsors & funding** | Needs · Packages and slots · Interest requests · Investor link and QR · Suggested investors | Always (can be hidden) |
| **Judging & results** *(optional)* | Judges and invites · Scoring · Rubric toggle · Leaderboard · Publish | Organizer switches it on |
| **Wrap-up** | Post-event report · Sponsor share link · Playbook wrap-up steps | Unlocks when the event ends |

**Event creation** becomes a 4-step wizard (Basics → Timeline → Teams & capacity → Sponsorship) with the playbook defaults, instead of one long form (**chunking**, **goal-gradient**).

### 3.3 Recruiter: "Pipeline" around the candidate

**Nav (4):** Home · Talent · Pipeline · Inbox

| Area | What it becomes |
|---|---|
| **Talent** | The directory as today, plus a **candidate drawer** (a side panel with the full record and actions), so browsing never loses the list (**Fitts / context**). |
| **Pipeline** (replaces Shortlist and Interviews) | A board with **stages derived from existing data**: Shortlisted → Contacted (messaged) → Interview requested → Scheduled · Closed. Cards show the next step. Selection and bulk message stay; compare opens from the selection. |
| **Judging** | Lives on Home ("Your judging invites") and opens the shared panel. No nav item, since it's occasional (**Hick**). |
| **Candidate detail** | Keeps a full page, with a status strip showing where they are in *your* pipeline. |

### 3.4 Investor: "Deals"

**Nav (4):** Home · Discover · Deals · Inbox

| Area | What it becomes |
|---|---|
| **Deal room** `/investor/deals/:eventId` | One page per event you've engaged with, replacing the separate tier, tracking and ROI pages. A journey stepper: *Exploring → Interest sent → Confirmed → Spending → Report.* Packs: **Packages** (compare and choose) · **Conversation** (the chat thread with the organizer) · **Spend tracking** (unlocks on confirm) · **Impact report** (unlocks after the event). |
| **Deals** | The portfolio as a list of deal rooms with stage chips, plus impact totals. |

### 3.5 Inbox: a real chat interface (all roles)

- **Two-pane layout** (list | conversation) on desktop; on mobile, the list then a full-screen thread.
- **Threads are conversations between two people (or a team), not records.** Bubbles, timestamps, read state, a composer with Enter-to-send, and a typing-free optimistic send.
- **Structured requests render as interactive cards inside the thread:**
  - interview slot picker
  - sponsorship accept/decline
  - judge invite
  - team invite
  - a confirmation that is itself a message ("Aarav picked Tue 11:00")
- A **context header** per thread linking to the event, candidate or deal. Filters: All · Needs reply · Requests.
- **Bell = activity, Inbox = conversations.** Notifications stay for system events, and any notification that belongs to a conversation deep-links into its thread.

---

## 4. Shared building blocks (built once, used everywhere)

| Component | Used by |
|---|---|
| `Workspace` shell (journey stepper + pack tiles + pack sub-nav + locked/optional states) | Participant event space, organizer event workspace, investor deal room |
| `JourneyStepper` | All three workspaces |
| `PackTile` (icon, purpose, live status, next action, locked/off states) | All workspaces and home pages |
| `Chat` (thread list, thread view, composer, request cards) | Inbox, team space, deal conversation, organizer → participant messages |
| `DetailDrawer` | Recruiter candidate drawer, organizer roster person drawer |
| `PipelineBoard` | Recruiter pipeline (stages derived, no new data) |

---

## 5. Build order (each one is an OpenSpec change)

| # | Change | Depends on |
|---|---|---|
| R1 | **Foundations:** a conversations data model (two-way messages, request messages), `Chat`, `Workspace`, `JourneyStepper`, `PackTile`, `DetailDrawer`, new nav config | — |
| R2 | **Inbox as chat** (all roles) and folding Notifications into it | R1 |
| R3 | **Organizer event workspace + packs**, the creation wizard, templates moved into Communication, optional Judging | R1 |
| R4 | **Participant event space** (+ team space if approved) and the **Me** page | R1, R2 |
| R5 | **Recruiter pipeline** + candidate drawer | R1, R2 |
| R6 | **Investor deal room** + Deals list | R1, R2 |
| R7 | **Homes as "Today" feeds** for all four roles; redirects from the old routes; polish sweep (peak-end moments, empty states, mobile) | R2–R6 |

Old URLs redirect to their new homes, so no link breaks. Every number and status stays derived from the same data layer.

---

## 6. Decisions (Mitul, 2026-10-02)

1. **Two-way chat.** A chat-style Inbox needs replies (today's messages are one-way), so conversations become a new capability. *Recommended: yes. It's what "chat interface" means.*
2. **Team space.** Pinned links, a checklist and a team chat thread are in the Feature Backlog. My Team can't feel like a team without something to do together. *Recommended: pull in the lite version, reusing the chat component.*
3. **Organizer packs: always on, or toggleable?** *Recommended:* Setup, People, Communication always on; **Judging & results** off until switched on (it's optional, per Mitul); **Sponsors** on but hideable; Wrap-up unlocks after the event.
4. **Nav renames:**
   - Participant: "Me" merges Profile, History and Trust.
   - Recruiter: "Pipeline" replaces Shortlist and Interviews.
   - Investor: "Deals" replaces Portfolio.

   *Recommended: yes, all three.*

**Outcome:** every recommendation was accepted.
1. Two-way chat.
2. Team space (lite): team chat, pinned links and a checklist, pulled from the Feature Backlog.
3. Setup, People and Communication are always on; Judging & results is opt-in; Sponsors is on but hideable; Wrap-up unlocks after the event.
4. Renames: Me, Pipeline, Deals.
