# Page Specs — Recruiter

See [Data Model](./Data%20Model.md), [Tech Stack](./Tech%20Stack.md), priority tags match [Pages](./Pages.md). The differentiator here is explicitly cross-event visibility — see [Problem Statement](./Problem%20Statement.md).

---

### Talent directory (filterable) — Core
**Route:** `/recruiter/talent`
**Purpose:** Browse the entire cross-event participant base — not limited to events this recruiter's company sponsored, which is the confirmed gap every existing tool has.
**Layout:**
- Filter bar: location, skill tags, role, trust score range, event/hackathon
- Result grid: candidate cards (name, top skills, trust score badge, standout hackathon result)
**Key components:** `fuse.js` filtering, shadcn Select/Slider (score range), Card grid
**Data:** all `ParticipantProfile`s across all events (deliberately not scoped to one organizer)
**Primary actions:** open Candidate Detail, shortlist, mass-message current filtered set
**States:** no-results (loosen-filters nudge)
**Links to:** Candidate Detail, Shortlist, Mass-Message Composer

---

### Candidate detail page — Core
**Route:** `/recruiter/talent/:id`
**Purpose:** Full picture before reaching out — projects, GitHub, hackathon history, team role played.
**Layout:** Profile header, trust score breakdown, submission/showcase embeds, hackathon history timeline, team-role history ("played backend in 3 of 5 hackathons")
**Key components:** reuses Profile page pattern + Participant's Submission/Showcase content, shadcn Tabs
**Data:** `ParticipantProfile`, `pastHackathons`, linked `Submission`
**Primary actions:** shortlist, request interview
**States:** n/a (always populated for a real candidate)
**Links to:** Interview Requests, Shortlist

---

### Interview requests / scheduling — Core
**Route:** `/recruiter/interviews`
**Purpose:** The platform-level fast-track action — extendable to any top performer platform-wide, not just a recruiter's own event's winners.
**Layout:** List of sent requests with status (requested/scheduled/declined), new-request form (candidate, proposed slots, note)
**Key components:** shadcn Table/Dialog, `sonner` confirmation toast
**Data:** `InterviewRequest`
**Primary actions:** send request, mark scheduled
**States:** empty (no requests sent yet)
**Links to:** Candidate Detail, Inbox

---

### Shortlist page — Secondary
**Route:** `/recruiter/shortlist`
**Purpose:** Saved candidates for later action.
**Layout:** Grid/list of saved candidates, quick-compare toggle
**Key components:** shadcn Card, `@formkit/auto-animate` for add/remove
**Data:** `RecruiterProfile.shortlist`
**Primary actions:** remove, request interview, compare
**States:** empty shortlist
**Links to:** Candidate Detail, Interview Requests

---

### Mass-message composer — Secondary
**Route:** `/recruiter/talent/message?filters=`
**Purpose:** Send one template message to an entire filtered cohort from the Talent Directory.
**Layout:** Recipient count summary (from active filters), message body with `{name}` placeholder, preview
**Key components:** shadcn Textarea/Dialog
**Data:** resolves against the filtered `ParticipantProfile[]` set
**Primary actions:** send (mocked — confirms via toast, no real delivery)
**States:** confirmation state after send
**Links to:** Talent Directory

---

### Judge invitation / judging view — Secondary
**Route:** `/recruiter/judging/:eventId`
**Purpose:** Cross-role touchpoint — a recruiter invited as a judge at an event gets the same judging interface an organizer would use.
**Layout:** Reuses the Organizer Judging rubric-input pattern, scoped read-only to the events this recruiter was invited to
**Key components:** shared with Organizer Judging spec
**Data:** `Event.leaderboard`, gated by an invitation flag
**Primary actions:** submit scores
**States:** not-yet-invited (nothing to show) vs. active invitation
**Links to:** Event Detail

---

### Company profile page — Secondary
**Route:** `/company/:id`
**Purpose:** Two-directional discovery — lets top participants also discover and be interested in the recruiter's company.
**Layout:** Company info, industry tags, open roles (mock list), past hiring-hackathon involvement
**Key components:** shadcn Card
**Data:** `RecruiterProfile`
**Primary actions:** follow (participant-side), edit (own profile)
**States:** own vs. public view
**Links to:** Talent Directory
