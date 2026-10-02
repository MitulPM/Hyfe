# Page Specs — Common

Shared shell pages, used across all roles. See [Data Model](./Data%20Model.md) for entity references and [Tech Stack](./Tech%20Stack.md) for library references. Priority tags match [Pages](./Pages.md).

---

### Landing / marketing page — Core
**Route:** `/`
**Purpose:** Sell the mission in under a screen's scroll — this is also the only page a logged-out visitor sees, and it needs to make the 4-role value chain legible fast.
**Layout:**
- Hero: one-line pitch + underserved-cities mission statement, animated headline reveal
- "Who are you" section — 4 cards (Participant, Organizer, Recruiter, Investor), one-line value prop each, click-through to Role Entry pre-selecting that role
- "How it works" teaser — 3-4 step visual summary of the value chain, links to the full About page
- Featured/sample events carousel (seed data) — makes the platform feel populated before anyone logs in
- Footer with About/case-study link
**Key components:** `magicui-cli` hero block, `lenis` smooth scroll, `split-type` headline reveal, `embla-carousel-react` for the featured-events strip, shadcn Card/Button
**Data:** `Event` (sample, `status: "registration-open"`, mixed `cityTier`)
**Primary actions:** Pick a role → Role Entry; view a sample event → Event Detail (read-only/logged-out state)
**States:** N/A (always populated, static marketing content)
**Links to:** Role Entry, About, Event Detail

---

### Role entry ("continue as...") — Core
**Route:** `/start`
**Purpose:** Replaces login. Lightweight identity selection since there's no real auth.
**Layout:**
- 4 role tiles (Participant, Organizer, Recruiter, Investor) — participant/organizer shown as one tile with a mode toggle, reflecting the dual-identity model
- "Continue as [mock existing profile]" shortcut if a session already exists in `localStorage`
**Key components:** shadcn RadioGroup/Card, `motion` for tile selection state
**Data:** none (writes chosen role to session state)
**Primary actions:** Select role → Onboarding (first time) or Dashboard (returning mock session)
**States:** first-visit vs. returning-session
**Links to:** Onboarding, Home/Dashboard

---

### Onboarding / profile setup — Core
**Route:** `/onboarding`
**Purpose:** Capture the minimum fields each role needs to make the rest of the demo feel personalized, without pretending this is real account creation.
**Layout:** Single-step form, fields conditional on role:
- Participant: name, city, skills (tag input), interests, experience level, portfolio links (optional, feeds trust score later)
- Organizer: org name, city, first-time-organizer toggle
- Recruiter: company name, logo upload (mock), industry tags
- Investor: firm name, focus areas
**Key components:** shadcn Form/Input/Tags, `motion` step transition
**Data:** writes to `ParticipantProfile` / `OrganizerProfile` / `RecruiterProfile` / `InvestorProfile`
**Primary actions:** Submit → Home/Dashboard
**States:** validation errors (inline, not a full error page)
**Links to:** Home/Dashboard

---

### Home / dashboard shell — Core
**Route:** `/dashboard`
**Purpose:** One shared skeleton, role-aware widgets — the page that proves "one platform, four experiences" rather than four apps.
**Layout:**
- Shared: top nav (logo, a plain current-role label — never a toggle, see Decision Log — search entry point via `cmdk`, notifications bell, avatar menu with Profile/Settings/"Switch to organizer or participant mode"/Sign out)
- Content area: role-specific widget grid —
  - Participant: next deadline, team status card, suggested events, trust score summary
  - Organizer: active event snapshot, registrations chart, pending sponsor interest
  - Recruiter: new top performers this week, saved search hits
  - Investor: new matching events, portfolio snapshot
**Key components:** shadcn Card/Tabs, `recharts` sparkline widgets, `@formkit/auto-animate` for widget list
**Data:** all profile types + relevant `Event`/`Team`/`SponsorInterest` slices
**Primary actions:** navigate into any hero flow from a widget
**States:** empty-state widgets for a brand-new profile with no activity yet (designed, not blank)
**Links to:** every role-specific page

---

### Event detail page — Core
**Route:** `/events/:id`
**Purpose:** The single most-shared page — every role lands here with a different action bar.
**Layout:**
- Cover image, title, theme, dates, mode/location, capacity/registered count
- Description, rules, prizes, sponsor logos
- Role-aware action bar (sticky): Participant → Register/Join team; Organizer (if owner) → Manage; Recruiter → View leaderboard/judge; Investor → View sponsorship tiers/express interest
- Broadcast feed preview (if registered/owner) linking to full feed
**Key components:** shadcn Badge/Tabs, `motion` for action-bar state changes
**Data:** `Event`, nested `sponsors`, `sponsorshipTiers`, `teams`, `leaderboard`
**Primary actions:** role-dependent, listed above
**States:** logged-out/read-only view (from Landing), registered view, owner view
**Links to:** every role's core hero-flow page

---

### Profile page (own + public view) — Core
**Route:** `/profile/:id` (own profile has no id / `/profile/me`)
**Purpose:** One card/layout pattern, fields differ by role — used both for self-management and for other roles viewing someone (recruiter viewing participant, participant viewing teammate, investor viewing organizer).
**Layout:**
- Header: avatar, name, city, role badge
- Role-specific body: participant → skills, trust score, hackathon history, portfolio links; organizer → org name, events run, credibility indicator; recruiter/investor → company/firm info, focus areas
- Edit mode only on own profile
**Key components:** shadcn Card, `chroma-js`-driven trust-score badge
**Data:** the relevant `*Profile` type
**Primary actions:** edit (own) / contact, shortlist, connect (others' profiles, role-dependent)
**States:** own vs. public view, trust score connected vs. not-yet-connected
**Links to:** Trust Score page (participant), Candidate Detail (recruiter view), Company Profile

---

### Search / discovery page — Core
**Route:** `/search`
**Purpose:** Shared filter-and-browse shell — same list/grid/filter UI pattern, different filter fields and result cards per role.
**Layout:**
- Filter sidebar/drawer (`vaul` on mobile) — fields vary: participants search events/teammates; organizers search sponsors; recruiters search talent; investors search events
- Result grid/list with role-appropriate cards
**Key components:** `fuse.js` for client-side fuzzy filtering, shadcn Select/Checkbox filter controls
**Data:** `Event` or `ParticipantProfile` depending on role/context
**Primary actions:** apply filters, open a result
**States:** no-results state (designed empty state, suggests loosening filters)
**Links to:** Event Detail, Profile/Candidate Detail

---

### Notifications center — Secondary
**Route:** `/notifications`
**Purpose:** Single inbox for deadline reminders, team invites, sponsor interest, interview requests, ROI reports.
**Layout:** Chronological list, grouped by day, read/unread state, type icon
**Key components:** shadcn List item pattern, `@formkit/auto-animate` for new items
**Data:** `Notification`
**Primary actions:** mark read, click through to `linkTo`
**States:** empty inbox (designed, not blank)
**Links to:** whatever `linkTo` points at

---

### Inbox / connection requests — Secondary
**Route:** `/inbox`
**Purpose:** The connective tissue for the cross-persona marketplace mechanic — organizer↔sponsor interest threads, recruiter↔participant interview requests.
**Layout:** Thread list + simple thread view (not a full chat system — request/accept/decline pattern, one message max per side unless it's a mocked back-and-forth)
**Key components:** shadcn Sheet/Dialog for thread view
**Data:** `InterviewRequest`, `SponsorInterest`
**Primary actions:** accept/decline/respond
**States:** empty inbox
**Links to:** Event Detail, Candidate Detail

---

### Settings / account page — Secondary
**Route:** `/settings`
**Purpose:** Minimal account management.
**Layout:** Profile edit form, role-switch control (dual-mode students), notification preferences toggle list
**Key components:** shadcn Form/Switch
**Data:** relevant `*Profile`
**Primary actions:** save changes, switch role
**States:** saved confirmation (`sonner` toast)
**Links to:** Home/Dashboard

---

### About / how it works — Secondary
**Route:** `/about`
**Purpose:** Explains the platform mechanic and the underserved-cities mission — the narrative home.
**Layout:**
- Mission statement
- Value-chain diagram: participant → organizer → recruiter/investor
- MLH-walled-network framing (why this is genuinely different, told honestly)
**Key components:** `reactflow` for the value-chain diagram, `motion` for scroll-triggered reveals
**Data:** static content
**Primary actions:** none (informational)
**Links to:** Landing, Role Entry
