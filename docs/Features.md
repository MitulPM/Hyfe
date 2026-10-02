# Features

Full feature menu across all four tiers, per persona. **Core** and **Standard** are what the demo needs to feel complete; **Outright innovation** items are what make Hyfe more than a clone of existing tools (see [Problem Statement](./Problem%20Statement.md) for why each one is genuinely open ground, not already solved elsewhere).

Every feature that would require real backend infrastructure, real third-party API access, or real financial rails is explicitly marked **(mocked)** — built to look and function like the real thing in a demo, using seed/static data, with no real integration behind it. See [Product Idea](./Product%20Idea.md) for why.

## Participant

| Tier | Features |
|---|---|
| Core | Profile (skills, interests, past hackathons, portfolio links) · Unified, ranked event feed (location + skill, no search needed) · AI-weighted team matching **(mocked)** — client-side rule-based scoring over seed data, weighted ~90% complementary role / 10% same role, so a frontend dev gets paired with backend/database/etc. rather than a "relevant buddy group" · Experience-tier-aware matching (avoids pairing very experienced participants with total newcomers) · "My team" status view with organizer-shared **"YOUR GROUP"** card |
| Standard | Event detail page (rules, prizes, timeline, sponsors) · Bookmark/save events · Deadline & event reminders · Search/filter by skill tag, tech stack, location |
| Nice-to-have | Personal hackathon history/timeline · Post-event showcase page (submission + demo, shareable) |
| Outright innovation | **Verified trust score (0-100) (mocked)** — "Connect GitHub / LinkedIn" button populates a canned, realistic score breakdown from seed data; no real OAuth/scraping · **"Start your own hackathon" flip** — one tap from participant profile into organizer mode, the actual on-ramp for tier-3/4/5 cities with no local scene · Portable reputation — this verified history is the same data recruiters/investors browse later |

## Organizer

| Tier | Features |
|---|---|
| Core | Create/manage event listing · Organizer dashboard (registrations, capacity, teamed vs. unteamed) · Broadcast feed — one object model with multiple item types: plain text, templated message (mail-merge style `{placeholder}` substitution over seed recipient data), doc/photo attachment, **group card** (posted team, tagged "YOUR GROUP" for members), **timer item** (live countdown widget) · Auto-grouping — bulk-triggers the same matching engine from the participant side across everyone in the event who hasn't self-formed a team, posts results as group cards |
| Standard | Message template library (saved templates with placeholder formulas) · Participant roster · Sponsor/investor matching page — organizer lists needs (funding tier, visibility, mentor access), gets discovered instead of cold-emailing |
| Nice-to-have | Judging/scoring interface + leaderboard · Post-event summary/report, auto-generated · First-time-organizer guided setup (checklist, timeline templates, budget ranges) — the expertise-barrier unlock for underserved cities |
| Outright innovation | **Shareable investor QR/link** — generates a link/QR (client-side QR generation) that lands an outside investor directly on an auto-filled signup page, which drops them straight into that event's investment page — an outbound channel instead of only being discovered · Auto-generated ROI/visibility report for sponsors post-event |

**Explicitly cut:** a general community-builder with free-form document/photo groups (Slack/Discord/Notion-style) — would rebuild already-solved communication tooling with no connection to the validated gap. What survived in narrower form: the typed broadcast-feed items above (doc/photo as *item types* within the feed, not a standalone content-management system).

## Recruiter

| Tier | Features |
|---|---|
| Core | Cross-event talent directory — filter entire participant base by location, skill, role, trust score, not limited to events the recruiter's company sponsored · Candidate detail page (projects, GitHub, hackathon history, team role) · Interview requests / direct 1:1 fast-track action, extendable to any top performer platform-wide |
| Standard | Shortlist / saved candidates · Mass-message composer — template send to a filtered cohort |
| Nice-to-have | Saved search alerts ("notify me when someone matching X wins") · Side-by-side candidate comparison · Company profile page (two-directional discovery) |
| Outright innovation | **Cross-event verified leaderboard** — the confirmed unsolved gap: aggregated, verified performance spanning independent hackathons, not siloed to one company's own event · Judge invitation — recruiter can be invited as a judge at online/local events, another cross-role touchpoint · Skill-verification weighting using the participant trust score, directly answering "resumes are gamed" |

## Investor / Sponsor

| Tier | Features |
|---|---|
| Core | Event discovery feed — browse by size/theme/location, with an underserved-region filter surfacing tier-3/4/5-city events specifically · Event detail (expected reach, past attendance, audience profile) · Express-interest / connect-with-organizer action · Sponsorship tier packages visible per event |
| Standard | Investment tracking dashboard **(frontend concept only)** — spend ledger, milestone-based fund-release visualization; explicitly **not claimed to prevent real fraud** — documented in the case study as a designed concept for a hard trust problem, not a solved one |
| Nice-to-have | Post-event ROI dashboard (impressions, engagement, leads) · Portfolio view across multiple sponsored events · Organizer credibility indicators (past events run, attendance track record) |
| Outright innovation | **Open cross-organizer sponsorship marketplace** — the confirmed white space: this category exists generally (SponsorPitch) and MLH proves the bundled model commercially, but nothing open exists for independent/unaffiliated organizers · Deal-flow/talent-pipeline view — browsing which events are producing strong early projects/teams worth tracking, merging "sponsor for visibility" and "investor for deal flow" into one interaction |

## Cross-cutting scope notes

- Nothing here requires real auth, a real database, real payments, or real third-party API integration. Everything either runs on seed/mock data client-side, or is explicitly labeled as a frontend-only representation of a concept.
- The trust score and investment-tracking systems in particular must be framed honestly in the eventual case study as *designed, not solved* — the point of the demo is product thinking, not a claim that fraud prevention or skill scoring has been technically cracked.
