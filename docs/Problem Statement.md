# Problem Statement

Validated through four rounds of dedicated research (one per persona), not assumed from the product name. Full source links are kept below for the eventual case-study write-up.

## Overall problem statement

The hackathon ecosystem runs on fragmented tools and personal networks — WhatsApp/Discord for coordination, Devfolio/Unstop/HackerEarth for discovery, cold emails for sponsorship, personal connections for recruiting and deal flow. Every participant type spends real effort navigating the ecosystem itself, and independent organizers outside a handful of walled networks (MLH being the clearest example) have no equivalent access to sponsors, recruiters, or investors at all.

## Participant

**Refined problem:** Not "can't find teammates" — several tools already solve matching/discovery. The real, less-solved pain is (a) fragmentation across too many uncoordinated channels per event, and (b) trust/verification — evaluating a stranger's actual skill before committing 24-48 hours to them.

**Evidence:**
- Swipe-based hackathon team matching already exists repeatedly: a live Google Play app "HackMate – Find Tech Teammates," a separate Apple App Store "HackMate," and at least five GitHub projects with the same name/concept. It's one of the most commonly reinvented hackathon-project ideas.
- Team formation still happens ad hoc via Discord "#team-formation" channels or WhatsApp — confirmed by [Devpost's own help docs](https://help.devpost.com/article/65-community-and-forming-teams-during-online-hackathons).
- Even Devpost's built-in "Team-up request" feature has confirmation bugs — users report no clear confirmation either side officially teamed up ([Devpost forum](https://fbmessaging1.devpost.com/forum_topics/33425-team-formation-confusion)).
- An experienced hackathon winner's widely-shared thread frames evaluating teammates as a trust/verification problem — "ask for their GitHub... verify through demos or repositories" — not a discovery problem ([@jia_seed](https://x.com/jia_seed/status/1956547397653528808)).
- Academic surveys emphasize skill/motivation mismatch within teams and mid-event dropout (one event went 50→26 participants) more than failure to form a team at all ([arXiv 2106.00309](https://arxiv.org/pdf/2106.00309)).

## Organizer

**Refined problem:** Not registration, logistics, or judging — that loop is fully commoditized. The real, unsolved pain is upstream (finding sponsors) and downstream (reporting value back to them) of that loop.

**Evidence:**
- Devpost, Devfolio, HackerEarth, Unstop, DoraHacks, and TAIKAI all ship the same nine core features (microsite, registration, team formation, submission, judging, organizer dashboard, CSV export) — [comparison source](https://blogs.reskilll.com/top-7-hackathon-platforms-in-india-2026-a-complete-comparison/).
- Sponsor outreach today is a fully manual cold-email grind. MLH's own organizer guide is essentially a manual playbook: no links in the first email (spam filters), wait 1-2 weeks between follow-ups, ping up to 3 times, "when in doubt, email the CEO" ([MLH cheat sheet](https://guide.mlh.io/general-information/getting-sponsorship/emailing-your-sponsors-cheat-sheet)). MLH's own advice for *reliable* sponsor access is "join MLH's network" — i.e. no dedicated organizer-sponsor matching product exists outside that network.
- No platform found closes the loop on ROI/visibility reporting back to sponsors post-event — absent from every guide and platform description surveyed.
- Participant-communication chaos is currently solved with discipline, not software (MLH's own fix: one consolidated briefing 48 hours out).

## Recruiter

**Refined problem:** Not "is hackathon performance a valid hiring signal" — already accepted and heavily productized. The real, unsolved pain is that every existing tool only gives visibility into candidates from events **that recruiter's own company sponsored or ran**. Sourcing is siloed per-event, not aggregated across the ecosystem.

**Evidence:**
- Devpost runs actual hiring hackathons (e.g. "DevsUnite Forge") where top performers walk straight into recruiter interviews.
- HackerEarth's recruiter suite (7 products) already treats hackathon performance as a scored, filterable signal for 1,000+ companies ([HackerEarth Recruit](https://www.hackerearth.com/recruit/)).
- AngelHack, ChallengeRocket, TAIKAI, and Unstop all sell "run a hackathon, hire the winners" as a standard product; one fintech case study reports 55% lower cost-per-hire and 80% higher candidate satisfaction from hiring hackathons vs. campus recruiting ([Where U Elevate](https://whereuelevate.com/blogs/hiring-hackathons)).
- Resume/LeetCode screening is widely distrusted on both sides of the table, worsened by AI-assisted cheating ([Blind](https://www.teamblind.com/post/proof-that-tech-recruiting-is-broken-gnlqjdyt)).
- Devpost self-reports 60% of hackathon participants receive job offers/opportunities from participation — but only within events a company already runs ([Devpost Student Hacker Report](https://studenthackers.devpost.com/)).
- No aggregator found lets a recruiter browse verified performers across *unaffiliated* hackathons — every tool surveyed is single-company-event-scoped.

## Investor / Sponsor

**Refined problem:** Not lack of capital or lack of awareness that hackathons have value. Discovery is entirely organizer-initiated and one-directional (organizers cold-email sponsors; sponsors don't search for events), and once money is spent, most of it goes unmeasured.

**Evidence:**
- A general two-sided sponsorship marketplace category already exists — SponsorPitch (13,000+ brands) and similar platforms solve exactly this mechanism for conferences/general events — **but it has not been applied to hackathons specifically.**
- MLH already runs a closed version of the bundled mechanism: MLH Season aggregates its hackathon calendar for sponsors, and MLH Fellowship lets sponsors pay for pre-screened talent access from MLH's own ~565,000-person community — but it's walled to MLH's own organizer network, not an open marketplace.
- $9 of every $10 sponsorship dollars goes unmeasured — sponsors typically don't instrument tracking until after the event, or measure the wrong things (raw lead volume, not qualified leads) ([Analytic Partners](https://analyticpartners.com/knowledge-hub/roi-genome/brand-sponsorships-vanity-play-or-untapped-opportunity/)).
- VCs do source deals from hackathons/student competitions, but almost entirely via personal network and physical attendance — 45% of VC deals still originate from existing networks, not structured discovery ([The VC Edge](https://thevcedge.substack.com/p/how-to-source-deals-in-venture-capital)).

## The cross-persona finding that ties it together

Organizer-sponsor-matching, recruiter-cross-event-visibility, and investor-discovery are **the same underlying two-sided marketplace mechanism**, not three separate problems. MLH's Fellowship product is direct proof this exact bundle (organizer supply of screened talent/events ↔ outside party paying for visibility/access) already works commercially — it's just walled to one network. Hyfe's opportunity is opening that same mechanism beyond the wall, reaching the independent and tier-3/4/5-city organizers that walled networks don't serve.
