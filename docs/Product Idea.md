# Product Idea

## Name

**Hyfe** — "Hackathon Lyfe"

(Working name during early scoping was "HackMate" — retired because that exact name, and the swipe-team-matching concept it implies, already exists as multiple live apps and GitHub projects. See [Decision Log](./Decision%20Log.md).)

## One-line pitch

The hackathon ecosystem's missing connective layer — one platform where participants, organizers, recruiters, and investors/sponsors all plug into the same pipeline, instead of each running on disconnected tools and personal networks.

## The core insight

Research into all four user types turned up the same pattern three times over: the "obvious" feature for each persona (swipe-matching for participants, registration dashboards for organizers, leaderboard/fast-track for recruiters, a passive sponsorship feed for investors) is already commoditized or cloned somewhere. See [Problem Statement](./Problem%20Statement.md) for the evidence.

The one genuinely open gap, confirmed across three independent research passes: **MLH already runs a working version of the bundled mechanism this product is built around** — MLH Fellowship lets sponsors pay for pre-screened talent access from MLH's own community, proving the model works commercially. But it's walled to MLH's own network. Every independent organizer outside that network — disproportionately colleges in tier-3/4/5 cities with no local hackathon culture and no MLH chapter — has no equivalent. Recruiters and investors outside that network have no way to discover them either.

**Hyfe's positioning: the same proven bundled mechanism, opened up beyond the walled network.**

## The mission (why it matters, not just what it does)

Hackathons are common at well-resourced, well-networked colleges and rare-to-nonexistent in tier-3/4/5 cities — not because the talent isn't there, but because there's no local organizing culture, no sponsor access, and no visibility to recruiters or investors who don't already know where to look. Hyfe's mission is to make it possible for a student anywhere — including someone who has to become the organizer themselves because no one else will — to plug into the same sponsor, recruiter, and investor access that only network-gated events currently get.

## The unified spine (why this is one platform, not four disconnected apps)

Verified participant/event data is the substance all four sides actually care about, flowing through the platform:

- **Participants** generate it — skill signals, project submissions, verified performance history.
- **Organizers** aggregate it — they run the events that produce it, and package it as their pitch to sponsors/investors.
- **Recruiters** consume it — as a cross-event hiring signal they can't currently get anywhere outside their own sponsored events.
- **Investors/sponsors** consume it — as discovery and deal-flow/visibility they can't currently get outside personal networks or MLH's walled program.

Organizer-sponsor-matching, recruiter-cross-event-visibility, and investor-discovery are **the same underlying two-sided marketplace mechanism** — organizers list events/talent needing visibility or funding; sponsors, recruiters, and investors browse and engage with that supply, differentiated only by what each is buying (brand visibility vs. hiring access vs. deal flow). This is the confirmed finding that makes Hyfe one coherent product rather than four separate mockups.

## The three-role model

Not four separate audiences — three, because participant and organizer are the same person wearing different hats depending on context:

1. **Student pool** (dual mode: Participant / Organizer) — see [Target User](./Target%20User.md)
2. **Recruiter** — external, company-side
3. **Investor / Sponsor** — external, capital or brand-side

## Relationship to CoSynE (the sibling project)

CoSynE is a single-user AI × cognition/synthesis tool. Hyfe is deliberately a different facet of product thinking: a social/matching and two-sided-marketplace interaction model, under time-pressure/constraint-driven UX, rather than open-ended single-user synthesis. Built together, they demonstrate range, not two versions of the same idea.

## What this project actually is (scope discipline)

**This is a resume/portfolio project, not a startup launch.** The ambition lives in the concept, the research-backed positioning, and the polish of the demo — not in real backend infrastructure, real payments, real fraud prevention, or real third-party API integrations (GitHub/LinkedIn scraping, etc.). Every feature that would require that kind of real infrastructure is either mocked convincingly with static/seed data, or explicitly documented as a designed concept rather than a solved problem. See [Features](./Features.md) for what's real-in-the-demo vs. mocked vs. roadmap-only.
