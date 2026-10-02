# Page Specs — Investor / Sponsor

See [Data Model](./Data%20Model.md), [Tech Stack](./Tech%20Stack.md), priority tags match [Pages](./Pages.md). The investment-tracking dashboard here is explicitly a frontend concept only — see [Decision Log](./Decision%20Log.md) — never claimed to prevent real fraud.

---

### Event discovery / browse — Core
**Route:** `/investor/discover`
**Purpose:** Open cross-organizer sponsorship marketplace — the confirmed white-space feature (see [Problem Statement](./Problem%20Statement.md)).
**Layout:**
- Filter bar: size/theme/location, and a dedicated **underserved-region filter** (surfaces `Event.isUnderservedRegion`), turning the equity mission into an actual feature
- Result grid: event cards with expected reach, past attendance, audience-profile summary
**Key components:** `fuse.js` filtering, shadcn Select/Checkbox (underserved-region toggle prominent, not buried)
**Data:** `Event[]`
**Primary actions:** open Event Detail, follow event
**States:** no-results
**Links to:** Event Detail, Sponsorship Tier/Package Detail

---

### Sponsorship tier / package detail — Core
**Route:** `/investor/events/:id/sponsor`
**Purpose:** What $X actually buys, per event — the piece that was previously invisible/manual.
**Layout:** Tier cards (name, price, perks list — logo placement, mentor slots, data access), "express interest" per tier
**Key components:** shadcn Card/Badge
**Data:** `Event.sponsorshipTiers`
**Primary actions:** express interest → creates `SponsorInterest`, contact organizer
**States:** already-expressed-interest (shows status instead of the action again)
**Links to:** Investment Tracking Dashboard (once confirmed), Inbox

---

### Investment tracking dashboard — Core
**Route:** `/investor/investments/:id`
**Purpose:** Frontend concept only — a designed answer to a hard trust problem, explicitly not a working fraud-prevention system.
**Layout:**
- Spend ledger: line items with mock amounts and milestone flags
- Milestone-based fund-release visualization (progress bar / stepped timeline: e.g. "venue booked," "sponsors confirmed," "event completed")
- Clear inline note in the UI copy itself framing this as a transparency concept, not an audited guarantee
**Key components:** `recharts` for the ledger/progress visualization, shadcn Card
**Data:** `Investment.expenseLedger`
**Primary actions:** view detail per line item (no real fund release action — this is illustrative)
**States:** pre-event (no spend yet) vs. active
**Links to:** ROI/Visibility Report

---

### ROI / visibility report — Secondary
**Route:** `/investor/investments/:id/report`
**Purpose:** Post-event value reporting — the loop the organizer research found nobody currently closes.
**Layout:** Impressions, engagement, leads-generated stats, comparison to the tier purchased
**Key components:** `recharts` summary charts
**Data:** `SponsorInterest.roiSnapshot`
**Primary actions:** none beyond viewing/exporting (mock export button)
**States:** only available post-event
**Links to:** Portfolio View

---

### Portfolio view — Secondary
**Route:** `/investor/portfolio`
**Purpose:** Aggregate reach/ROI across every event this investor has backed.
**Layout:** Summary stats row + per-event breakdown table
**Key components:** `recharts` aggregate chart, shadcn Table
**Data:** `InvestorProfile.investments[]`
**Primary actions:** drill into any past investment's ROI report
**States:** empty (no investments yet)
**Links to:** ROI/Visibility Report, Event Discovery

---

### Investor / company profile page — Secondary
**Route:** `/company/:id` (shared pattern with Recruiter's Company Profile)
**Purpose:** Public-facing page so organizers can see who's expressing interest.
**Layout:** Firm name, focus areas, past-backed events, credibility signal (number of events backed)
**Key components:** shadcn Card
**Data:** `InvestorProfile`
**Primary actions:** edit (own), view (public)
**States:** own vs. public view
**Links to:** Event Discovery
