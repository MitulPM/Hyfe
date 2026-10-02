# Page Specs — Organizer

See [Data Model](./Data%20Model.md), [Tech Stack](./Tech%20Stack.md), priority tags match [Pages](./Pages.md). Organizer and Participant are the same student identity in dual mode — see [Target User](./Target%20User.md).

---

### Create / manage event — Core
**Route:** `/organizer/events/new` and `/organizer/events/:id/edit`
**Purpose:** Event setup — deliberately table-stakes, not the differentiator (see [Decision Log](./Decision%20Log.md) on why registration tooling isn't where the innovation lives).
**Layout:** Multi-section form — basics (title, theme, description), dates, mode/location, capacity, prizes, sponsorship tiers (name/price/perks)
**Key components:** shadcn Form/Input/DatePicker
**Data:** writes/edits `Event`
**Primary actions:** save draft, publish
**States:** draft vs. published
**Links to:** Organizer Dashboard

---

### Organizer dashboard — Core
**Route:** `/organizer/events/:id`
**Purpose:** At-a-glance event health.
**Layout:**
- Stat row: registrations vs. capacity, teamed vs. unteamed count, days to deadline
- Registrations-over-time chart
- Quick links to Broadcast Composer, Auto-Grouping, Sponsor Matching
**Key components:** `recharts` line/area chart, shadcn Stat cards
**Data:** `Event`, aggregated `Team` status
**Primary actions:** navigate to any sub-tool
**States:** pre-launch (no registrations yet) vs. active
**Links to:** Broadcast Feed Composer, Auto-Grouping Control, Sponsor/Investor Matching, Participant Roster

---

### Broadcast feed composer — Core
**Route:** `/organizer/events/:id/feed/compose`
**Purpose:** One object model, multiple item types — the WhatsApp-group replacement (see [Decision Log](./Decision%20Log.md) for why this survived the community-builder scope cut in narrower form).
**Layout:**
- Composer bar with item-type selector: text / template / doc / photo / group / timer
- Template mode: pick from Message Template Library or write inline with `{placeholder}` tokens, live preview resolved against a sample participant
- Timer mode: set duration/end time, preview of the live countdown as participants will see it
- Feed history below (same rendering as the participant viewer, so the organizer sees exactly what gets posted)
**Key components:** shadcn Tabs (item-type switcher), `motion` for composer state transitions
**Data:** writes `BroadcastItem`
**Primary actions:** post item, save as template (for text/template types)
**States:** empty feed, draft-in-progress
**Links to:** Message Template Library, Auto-Grouping Control (group items originate there)

---

### Auto-grouping control — Core
**Route:** `/organizer/events/:id/auto-group`
**Purpose:** Bulk-triggers the participant-side matching engine across everyone in the event who hasn't self-formed a team.
**Layout:**
- Pool summary: N unteamed participants, skill distribution chart
- "Run auto-grouping" action → generates proposed teams (same complementary-role scoring as [Team Matching](./Page%20Specs%20-%20Participant.md))
- Review screen: proposed teams listed, organizer can manually reshuffle before confirming
- Confirm → posts each team as a `type: "group"` broadcast item
**Key components:** `recharts` skill-distribution bar chart, shadcn Card for proposed team review, `@formkit/auto-animate` for reshuffle
**Data:** reads unteamed `ParticipantProfile`s for the event, writes `Team` + `BroadcastItem`
**Primary actions:** run grouping, manually adjust, confirm & post
**States:** no unteamed participants (nothing to do — designed empty state)
**Links to:** Broadcast Feed Composer, Participant Roster

---

### Sponsor / investor matching page — Core
**Route:** `/organizer/events/:id/sponsors`
**Purpose:** The confirmed white-space feature — organizer lists needs and gets discovered, instead of cold-emailing.
**Layout:**
- Needs editor: funding tiers wanted, visibility offered, mentor-access offered
- Interested parties list (investors/recruiters who expressed interest from their side) — accept/decline/message
- Shareable QR/link generator (see below)
**Key components:** shadcn Card/Badge, `qrcode.react` for the generated code
**Data:** `Event.sponsorshipTiers`, `SponsorInterest`
**Primary actions:** publish needs, respond to interest, generate QR/link
**States:** no interest yet (designed empty state with a nudge to share the QR)
**Links to:** Investor Signup Landing, Inbox

---

### Investor signup landing (from QR/link) — Core
**Route:** `/invest/:eventId?ref=organizer`
**Purpose:** The outbound growth mechanic — an outside investor scans/clicks and lands here, not on the generic homepage.
**Layout:** Pre-filled context ("You've been invited to back [Event]"), minimal signup form (firm name, focus area), auto-creates an `InvestorProfile`, redirects straight into that event's sponsorship-tier page
**Key components:** shadcn Form, `motion` entrance animation
**Data:** creates `InvestorProfile`, `SponsorInterest`
**Primary actions:** submit → redirect
**States:** already-has-a-profile (recognizes returning mock session) vs. brand-new
**Links to:** Sponsorship Tier/Package Detail (investor-side)

---

### Message template library — Secondary
**Route:** `/organizer/templates`
**Purpose:** Saved reusable messages with `{placeholder}` formulas.
**Layout:** List of saved templates (label + preview), create/edit form with placeholder autocomplete (`{name}`, `{eventTitle}`, `{roundNumber}`)
**Key components:** shadcn Table/Dialog
**Data:** `MessageTemplate`
**Primary actions:** create, edit, delete, use-in-composer
**States:** empty library (starter templates seeded by default)
**Links to:** Broadcast Feed Composer

---

### Participant roster — Secondary
**Route:** `/organizer/events/:id/roster`
**Purpose:** Full registrant list.
**Layout:** Table — name, skills, experience level, team status, trust score
**Key components:** shadcn Table, `fuse.js` search bar
**Data:** `ParticipantProfile[]` registered for the event
**Primary actions:** filter/search, view profile, manually assign to a team
**States:** empty (pre-launch)
**Links to:** Profile (public view), Auto-Grouping Control

---

### Judging / scoring + leaderboard — Secondary
**Route:** `/organizer/events/:id/judging`
**Purpose:** Rubric-based scoring, live leaderboard.
**Layout:** Rubric input form per team/judge, aggregated leaderboard table
**Key components:** shadcn Form/Table, `recharts` for score distribution
**Data:** writes to `Event.leaderboard`
**Primary actions:** submit score, publish leaderboard
**States:** pre-judging vs. published
**Links to:** Event Detail (leaderboard also surfaces there for recruiters)

---

### Post-event report — Secondary
**Route:** `/organizer/events/:id/report`
**Purpose:** Auto-generated ROI/summary — closes the loop the research found nobody addresses.
**Layout:** Attendance summary, top projects, engagement stats, sponsor-facing shareable version
**Key components:** `recharts` summary charts, shadcn Card
**Data:** aggregated `Event` stats + `SponsorInterest.roiSnapshot`
**Primary actions:** generate, share with sponsors
**States:** only available post-event
**Links to:** Sponsor/Investor Matching (send report to interested parties)

---

### First-time organizer playbook — Secondary
**Route:** `/organizer/playbook`
**Purpose:** Lowers the expertise barrier for a first-time organizer in a city with no prior hackathon culture — the actual unlock for the underserved-cities mission.
**Layout:** Checklist (timeline template, budget ranges, sponsor-outreach tips), progress tracker
**Key components:** shadcn Checklist/Accordion, `@formkit/auto-animate`
**Data:** static guidance content + `OrganizerProfile.isFirstTimeOrganizer` gates whether this surfaces prominently
**Primary actions:** check off steps
**States:** shown by default only to first-timers
**Links to:** Create/Manage Event
