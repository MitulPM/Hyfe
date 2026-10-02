# Hyfe Product Plan v2: restructure, informed by review and a 523-feature backlog

**Status:** approved by Mitul (2026-10-02), with all five recommendations. Before implementation: a rigorous UI/UX upgrade pass (browser-verified), then the plan is broken into many small specs and implemented code-only. This supersedes `docs/UX Restructure Plan.md` (R1–R7).

**Inputs:**
- the R1–R7 plan
- ChatGPT's critique (`ChatGPT.md`)
- Mitul's master backlog (`~/Downloads/hyfe_master_feature_backlog.csv`, 523 features), triaged into **`docs/Feature Triage.csv`**, which lists every feature with a bucket and a phase

---

## 1. What changed from R1–R7, and why

ChatGPT's core point is right: *the plan risked replacing scattered navigation with an equally complex system of workspaces, packs, steppers and chat.* We keep the vision and simplify the architecture.

| Topic | R1–R7 said | v2 says | Why |
|---|---|---|---|
| Overall model | Workspaces + packs + steppers + chat + drawers + boards for everyone | **Three layers: Today (action) · Workspaces (context) · Conversations (relationships)** | One explainable model instead of seven patterns |
| Packs | Every persona | **Organizer only.** Participant gets an event journey with sections; recruiter a pipeline; investor a sponsorship room with sections | Consistency of *behaviour*, not identical layouts |
| Stepper | A linear journey on every workspace | **Milestones** with done / current / optional / not-applicable states | People leave teams; judging can be off; real journeys aren't linear |
| Requests | Cards inside chat | **Requests are stateful objects (the source of truth);** chat is one place they're shown, alongside a "Needs your response" queue and Today | Chat is a communication model, not a workflow model |
| Team space | Chat + links + checklist | **Checklist (with owners) and pinned links first;** an external chat link (WhatsApp/Discord); in-app team thread is lightweight | Don't compete with WhatsApp; give the team a shared artifact |
| R1 | A big foundation (data + components + nav) | **A vertical slice first:** one interview request end-to-end, then generalize | Components should emerge from real use |
| Today | Last (R7) | **Second** (right after requests) | It's the action layer every other part feeds |
| Validation | None | **Baseline usability test before, retest after,** with a local task log | The case study needs evidence, not just a new IA |
| Trust and consent | Implicit | **First-class:** discoverability, contact consent, visibility, public profile preview, block/report (simulated, honestly labelled) | A cross-event talent directory demands it |
| Reports | Derived metrics | Metrics split into **Reach · Engagement · Talent discovery · Outcomes,** with a methodology note | Sponsors need confidence, not just numbers |
| Exceptions | Happy path only | Leave team, registration cancellation, team at capacity, interest withdrawal, closing a candidate | Hackathons are messy |

**Where we keep our position against the review:**
- **Building now rather than prototyping first.** ChatGPT suggests a low-fidelity prototype before building anything. Hyfe already *is* a working prototype, and we have no design team. Running the baseline test on the current app gives the same evidence at lower cost.
- **The organizer pack idea stays** (it was Mitul's): as a real organizing structure in the workspace, visually secondary to "Needs your attention".

---

## 2. The model

```
TODAY: action layer        what changed · what needs me · next meaningful action (per role)
  │ deep-links into
WORKSPACES: context layer  Participant → Event journey   Organizer → Event workspace (packs)
  │                        Recruiter → Talent pipeline   Investor → Sponsorship room
  │ connected by
CONVERSATIONS: relationships  two-way threads + request cards; requests are state objects
BELL: activity             "something happened" → links into a workspace or thread
```

**Request objects** (one model, one place for state):

| Request | States |
|---|---|
| Interview | Proposed → Time selected → Scheduled → Completed · Declined · Withdrawn |
| Sponsorship | Interest sent → Confirmed · Declined · Withdrawn |
| Team invite | Sent → Accepted · Declined · Expired (team full or the event moved on) |
| Judge invite | Sent → Accepted · Declined |
| Join request (later) | Sent → Accepted · Declined |

---

## 3. Per persona

### Participant
- **Nav:** Today · Discover · My events · Inbox · Me
- **Event journey** `/participant/events/:id`
  - **Header:** the event, your milestone (Registered · Team · Building · Submitted · Results), and the **one next action**.
  - **Team section:**
    - members and roles
    - skill coverage
    - "fill your gaps" suggestions inline
    - invites sent and received
    - **checklist with owners**
    - **pinned links**
    - **external chat link**
    - lightweight team thread
    - **leave team** (by the event's rules)
  - **Project section:** draft → **submit** (submission checklist, deadline countdown, a submitted state with its timestamp) → published.
  - **Updates section:** the organizer's feed, team-specific items first.
  - **Results section:** locked until published, then placement plus judging status.
  - **Registration:** cancel registration (until registration closes).
  - **Finish (peak-end):** a shareable project record plus "next events for you".
- **Me:** one reputation hub with four parts:
  - **Identity:** profile and skills, with a completeness meter.
  - **Verification:** trust breakdown, where each source shows what it verifies and when. Identity evidence is kept separate from skill evidence.
  - **Track record:** events, roles, placements, projects.
  - **Visibility:** discoverable by recruiters, open to contact, field visibility, and a **public profile preview**.

### Organizer
- **Nav:** Today · Events · Inbox · Playbook (a single event opens straight into its workspace)
- **Event workspace:**
  - **Status header**, then **Needs your attention**, then **Event tools** (the packs, visually secondary).
  - Packs:
    - **Setup:** details, timeline, team rules, capacity, prizes, **readiness checklist**, **public page preview**.
    - **People:** roster, teams and progress tracker, **team health flags**, auto-grouping.
    - **Communication:** composer, templates, messages with participants.
    - **Sponsorships:** needs, packages and slots, interest requests, investor link/QR, suggestions.
    - **Judging** (opt-in, explained: what it enables, and what turning it off does to existing scores).
    - **Wrap-up** (a lifecycle phase that unlocks after the event): report, sponsor link, playbook wrap-up.
- **Creation wizard:** Basics → Timeline → Teams & capacity → Sponsorship, then preview and publish.

### Recruiter
- **Nav:** Today · Talent · Pipeline · Inbox
- **Talent (sourcing):** today's directory plus a **candidate drawer** and an **"open to contact" consent filter.** Adding to the pipeline is one click.
- **Pipeline (managing):**
  - Board and list views, with stages derived from existing data: Shortlisted → Contacted → Interview requested → Scheduled → **Outcome recorded / Closed**.
  - Stage history with timestamps, upcoming interviews by date, and the candidate drawer.
  - It's framed as *talent people discovered through hackathons*, not "applicants". Contact respects the candidate's consent setting.
- **Judging** invitations surface on Today.

### Investor / sponsor
- **Nav:** Today · Discover · **Sponsorships** (pending Mitul's naming call) · Inbox
- **Sponsorship room** `/investor/sponsorships/:eventId`:
  - Milestones: Exploring · Interest sent · Confirmed · Spending · Report.
  - Sections:
    - **Packages:** with the organizer's track record.
    - **Conversation:** with the organizer.
    - **Spend tracking:** unlocks on confirmation.
    - **Impact report:** Reach / Engagement / Talent discovery / Outcomes, plus a methodology note.
    - An **activity timeline.**
  - **Withdraw interest**, and **close** a sponsorship.
- **Sponsorships list:** active, pending and declined kept separate, with impact totals.

### Inbox (all roles)
- A two-pane chat with two-way replies.
- Request cards that read from request objects.
- A context header per thread.
- Filters: **All · Needs your response · Requests.**
- Mark unread; **report/block** (simulated, labelled).
- Notification grouping, so you don't get a bell item for every message.

---

## 4. Phases (each one an OpenSpec change)

| Phase | Scope | Triage items | Exit check |
|---|---|---|---|
| **P0 Baseline** | Snapshot the current app as v1 (git tag + build). Write a usability test kit (4 role tasks, metrics sheet). A local **task log** (timestamped route/action events, exportable as CSV). **Mitul runs 3–5 sessions on v1.** | 3 | Baseline findings written up |
| **P1 Requests + conversations** | Request-object model and two-way threads. **Vertical slice first:** recruiter interview request → candidate picks a time in chat → both notified → Today-ready. Then generalize to sponsorship, team invite, judge invite. Inbox two-pane; Needs-your-response queue; bell vs inbox; report/block. | 14 | The slice passes a cross-persona code walk |
| **P2 Today** | A Today page per role: *what changed since your last visit, what needs you, next action.* No manufactured urgency when nothing's pending. | 1 (+ uses P1) | Every pending request shows on the right person's Today |
| **P3 Organizer workspace** | Status + attention + packs, creation wizard, readiness checklist, public preview, team health, judging enablement explained. | 5 | Old 8 tabs redirect |
| **P4a Participant event journey** | Milestones, team section (checklist with owners, pinned links, external chat link, team thread, leave team), project submission flow, results, registration cancel, finish moment. | ~24 | One event fully lived on one page |
| **P4b Me + privacy** | Reputation hub (identity / verification / track record / visibility), consent settings, public preview, safety guidance. | ~12 | Recruiter directory honours consent |
| **P5 Recruiter pipeline** | Board and list, derived stages and history, outcome/close, interview calendar list, drawer, consent filter and status. | 12 | Shortlist + Interviews redirect into Pipeline |
| **P6 Sponsorship room** | Milestones, sections, timeline, withdraw/close, report methodology, organizer credibility evidence. | 10 | Tier, tracking and ROI pages redirect |
| **P7 Quality + retest + case study** | Keyboard and screen-reader pass, route error boundaries, content-design sweep. **Mitul reruns the same tasks on v2;** compare against the baseline; write it into the case study. | 6 | Before/after evidence in the README |

Built after the restructure, only if they earn it, are the **151 "Next" features.** Highest-value candidates, so they're on the radar:
- event bookmarks and calendar (.ics) export
- roster CSV export and check-in
- targeted and scheduled broadcasts
- saved talent searches and alerts
- recruiter notes
- organizer credibility profile
- certificates
- event schedule and FAQ
- duplicate event
- team join requests

---

## 5. The 523-feature backlog, triaged

| Bucket | Count | Meaning |
|---|---|---|
| **Built** | 152 | Exists today (often exactly as described, e.g. URL-state talent search, slot-based interviews, the derived sponsor report) |
| **Restructure** | 87 | In P0–P7 above |
| **Next** | 151 | Frontend-feasible; candidates after the restructure |
| **Backend** | 64 | Needs real auth, email/push, OAuth, payments, storage or e-signature. Out for a frontend-first build |
| **Not planned** | 53 | Platform admin and moderation tooling, analytics/experimentation infrastructure, heavy automated test suites (against the project's CLAUDE.md), a demo persona selector (against the real-app framing), map discovery, reactions |
| **AI track** | 16 | AI-assisted capabilities (matching explanations, report narrative, event description drafting, recruiter query-to-filters…). Held for a decision (below) |

The backlog is strong evidence of product breadth. The case-study point is *what we chose not to build and why*, so the triage itself belongs in the write-up.

---

## 6. Decisions for Mitul

1. **Investor nav label:** "Sponsorships" (recommended: clearest to student organizers and first-time sponsors) or keep "Deals"?
2. **The word "packs" in the UI:** keep it as a visible label, or use it as the internal structure with plain headings ("Event tools: Setup, People…")? *Recommended: plain headings.*
3. **Validation (P0/P7):** will you run 3–5 short task sessions on the current app before P1, and again after P7? It needs friends or classmates in each role, about 20 minutes each. *Recommended: yes. It's the strongest thing the case study can show.*
4. **AI track:** you're positioning as an AI PM. Add one grounded, human-reviewed AI feature after P7 (e.g. *AI teammate-match explanations* or an *AI report narrative from validated metrics*), or keep AI out of Hyfe and let CoSynE carry it? *Recommended: one small, well-framed AI feature after P7.*
5. **Snapshot method:** initialise a local git repo (no remote) to tag v1 and keep each phase reviewable? *Recommended: yes.*

**Decisions (Mitul, 2026-10-02):** all recommended.
- Investor nav label is "Sponsorships".
- Plain headings in the UI ("packs" stays an internal structure).
- Mitul runs usability sessions before P1 and after P7.
- One small grounded AI feature after P7.
- A local git repo: initialised, baseline tagged `v1-baseline`.
