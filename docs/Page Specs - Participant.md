# Page Specs — Participant

See [Data Model](./Data%20Model.md), [Tech Stack](./Tech%20Stack.md), priority tags match [Pages](./Pages.md). This is the flagship persona flow — see [Decision Log](./Decision%20Log.md) for why matching is weighted-complementary rather than swipe-based.

---

### Event feed (personalized suggestions) — Core
**Route:** `/participant/feed`
**Purpose:** "So strong they don't need to search" — ranked by location + skill match, online events surfaced regardless of location.
**Layout:**
- Ranked card list: title, theme, dates, match reason chip ("matches your ML skills", "near you", "online — open to everyone")
- Light filter bar (mode, theme) — deliberately secondary to the ranking itself
**Key components:** shadcn Card, `@formkit/auto-animate` for list reordering as filters change
**Data:** `Event` ranked client-side against the viewer's `ParticipantProfile.skills`/`city`
**Primary actions:** save/bookmark, open Event Detail, register
**States:** skeleton loading, empty (no events match — falls back to showing all online events)
**Links to:** Event Detail

---

### Team matching / suggested teammates — Core
**Route:** `/participant/team-matching?eventId=`
**Purpose:** The flagship feature. Suggests teammates weighted ~90% complementary role / 10% same role, and avoids pairing very experienced participants with total newcomers.
**Layout:**
- Your current skill gaps summary ("Your team needs: backend, design")
- Suggested teammate cards, each showing: name, skills, trust score badge, experience tier, complementary-role reason ("fills your backend gap")
- Invite/request action per card
**Key components:** shadcn Card/Badge, `motion` for card entrance, `chroma-js` trust-score color
**Data:** matching function reads all `ParticipantProfile`s registered for the event, scores by `skills` complementarity (90/10 weighting) and filters/reorders by `experienceLevel` compatibility — pure client-side function over seed data, documented in code as the mocked "AI" logic
**Primary actions:** send invite, view full profile
**States:** empty (event has no other registrants yet — shows a "check back soon" state, not broken)
**Links to:** Profile (public view), My Team

---

### My team page — Core
**Route:** `/participant/my-team`
**Purpose:** Current team status — where the organizer-shared **"YOUR GROUP"** card actually lands for the participant.
**Layout:**
- If teamed: team roster (avatars, roles, skills), the **"YOUR GROUP"**-tagged broadcast card that formed this team, team status (forming/complete)
- If not teamed: pending invites sent/received, CTA back to Team Matching
**Key components:** shadcn Avatar/Badge, `canvas-confetti` fired once when a team reaches "complete" status
**Data:** `Team` where a member matches the viewer, cross-referenced `BroadcastItem` of `type: "group"` with matching `teamId`
**Primary actions:** accept/decline invite, leave team
**States:** no team yet, pending invites, complete team
**Links to:** Team Matching, Event Broadcast Feed

---

### Event broadcast feed (viewer) — Core
**Route:** `/participant/events/:id/feed`
**Purpose:** Reads the organizer's typed feed items — this is the WhatsApp-group replacement.
**Layout:** Reverse-chronological feed of items: plain text, filled `{placeholder}` template messages (personalized to the viewer), doc/photo attachments, group cards (viewer's own tagged **"YOUR GROUP"**), live countdown timer items
**Key components:** `motion`/`@formkit/auto-animate` for new items appearing, live-updating timer component
**Data:** `BroadcastItem[]` for the event, template items resolved against the viewer's own name/data
**Primary actions:** none beyond reading (feed is organizer→participant, not two-way chat)
**States:** empty feed (event just created, no broadcasts yet)
**Links to:** My Team (via group cards), Event Detail

---

### Trust score / verification page — Core
**Route:** `/participant/trust-score`
**Purpose:** The verified-skill-signal innovation — mocked, not a real integration (see [Decision Log](./Decision%20Log.md)).
**Layout:**
- Overall score (0-100), large, color-graded via `chroma-js`
- Breakdown cards: GitHub signal, LinkedIn signal, hackathon history — each with a "Connect" CTA if not yet connected, or a populated mock breakdown if connected
- Explanation copy: what this score represents and why it matters to recruiters/investors browsing later
**Key components:** shadcn Card/Progress, `motion` for score reveal animation
**Data:** `TrustScoreBreakdown`
**Primary actions:** "Connect GitHub" / "Connect LinkedIn" (mocked — populates canned data on click, no real OAuth)
**States:** not-connected vs. connected per source
**Links to:** Profile page (score also surfaces there)

---

### Hackathon history / timeline — Secondary
**Route:** `/participant/history`
**Purpose:** Personal record across past events, feeds the portable-reputation narrative.
**Layout:** Vertical timeline — event, team, outcome, badges earned
**Key components:** shadcn Timeline pattern (custom, built on Card), `motion` scroll reveal
**Data:** `ParticipantProfile.pastHackathons`
**Primary actions:** open past event, open past submission
**States:** empty (new participant, no history yet)
**Links to:** Submission/Showcase page, Event Detail

---

### Submission / showcase page — Secondary
**Route:** `/participant/submissions/:id`
**Purpose:** Project + demo, shareable — the artifact that makes hackathon performance legible to recruiters later.
**Layout:** Project title/description, demo link/embed, team credited, tech tags, "share" action
**Key components:** shadcn Card, `photoswipe` if a media gallery is included (optional, add only if a screen genuinely needs it per [Tech Stack](./Tech%20Stack.md))
**Data:** linked to `Team` + `Event`
**Primary actions:** share link, edit (if owner)
**States:** draft vs. published
**Links to:** Hackathon History, Candidate Detail (recruiter-facing view of the same content)
