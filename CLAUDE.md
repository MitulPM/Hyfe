# Project Context: Hyfe

Read this before doing anything else in this folder. It tells you who this project is for, why it exists, and — most importantly — the scope discipline to apply so this stays buildable and finishable.

## Who this is for

Mitul Kumar, 22, final-year BTech CSE student (ACET Aligarh) transitioning into Product Management, specializing in AI. Full background lives in the `Career Profile` folder two levels up (`../../`) — read `05-candidate-narrative.md`, `07-pm-type-and-strengths.md`, and `08-industry-and-role-preferences.md` if you want the full picture. The condensed version relevant to this project:

- Three short startup stints (strategy, growth/marketing, then frontend/product at an AI startup called UrekAI) taught him he's more interested in deciding *what* should be built and *why* than in manually implementing every line — his own words: "I'm good at orchestrating what needs to be coded."
- He's technically capable (React, Python, Docker, Git, SQL/DBMS, Arch Linux daily driver, comfortable with cloud/Cloudflare Pages) but is deliberately repositioning himself as PM-first, technical-fluency-as-bonus — not as an engineer.
- Discovery-first PM type: energized by ambiguous, early-stage problems more than optimizing something that already exists (see `07-pm-type-and-strengths.md`). Comfortable making product calls with incomplete information and iterating rather than over-planning up front.
- Strongest, most consistently-scored interest area across his self-assessments is AI × human cognition/workflow/knowledge synthesis (see `../../08-industry-and-role-preferences.md`) — the sibling project **CoSynE** (`../CoSynE/CLAUDE.md`) is built directly on that. Hyfe does not have to live in that same space, but if its concept can genuinely connect to it, that's a bonus, not a requirement.

## Why this project exists

This is one of two projects being rebuilt to close the **highest-leverage open gap** in his candidate story: he currently has real product-adjacent experience (UrekAI) and formal training (AirTribe AI PM program, certifications, case studies) but **no finished, independently-shipped personal project.** The honest answer to "have you ever built and shipped something completely on your own?" is currently no — that's a real hole an interviewer can poke, and it's flagged explicitly in `../../09-weaknesses-and-open-gaps.md`.

**This project's job is to prove product judgment and shipping ability — not to become a company.**

## The concept — locked

The concept has been researched and locked. Read `docs/` in this folder before making further product decisions here — start with `Product Idea.md`, then `Target User.md`, `Problem Statement.md`, `Features.md`, `Pages.md`, and `Decision Log.md` for the full reasoning trail.

Summary: the project is now named **Hyfe** ("Hackathon Lyfe"). The working name "HackMate" was retired because that exact name — and the swipe-team-matching concept it implies — already exists as multiple live apps and GitHub clones (see `docs/Decision Log.md`). Hyfe is a frontend-only, mock-data prototype demonstrating one connected platform across three role types — student (participant/organizer dual mode), recruiter, and investor/sponsor — built around a research-confirmed gap: MLH's Fellowship program proves a bundled organizer↔sponsor/recruiter/investor mechanism already works commercially, but it's walled to MLH's own network. Hyfe opens the same mechanism to independent organizers, particularly in the tier-3/4/5 cities that walled networks like MLH don't reach.

## Operating constraints — the part that matters most

Mitul's explicit instruction: **do not start making production-ready, startup-grade code.** The goal is to demonstrate that he can take an idea to a working, presentable product — not to build scalable infrastructure or a fundable company.

Apply this discipline:

- **Prefer modern, currently-standard tools** that get to a clean working demo fast — pick for speed-to-demo and code quality that reads well in a portfolio, not for enterprise robustness.
- **Avoid by default:** premature scaling/infra architecture, auth systems and payment integration unless the concept truly requires demonstrating them, heavy test suites, CI/CD pipelines, multi-tenant concerns, elaborate config/environment management.
- **Do prioritize:** a tightly-scoped, coherent core use case that actually runs end-to-end; clean, thoughtful UX (this is a PM/product portfolio piece — the product decisions matter as much as the code); code that's readable, not necessarily "production-hardened."
- **Scope-check every feature against:** "does this help prove I can turn an ambiguous idea into a working product, or is it scope creep?" If it's not proving that, cut it.
- Mirrors his own stated working style (see `../../06-personality-and-working-style.md`): evidence-first, documented reasoning, doesn't lock decisions in one pass — so build in small, reviewable increments and keep a running log of product decisions and why they were made. That log becomes part of the eventual case-study write-up.

## What "done" looks like

- A deployed or easily runnable working demo (not necessarily a polished SaaS).
- A short README/case-study write-up: the problem, why it matters, the key product decisions made, what was learned or traded off. This should read like a mini product case study, not just a code README.
- Should be referenceable as finished portfolio evidence from `../../03-projects-and-coursework.md` (update that file once this ships).

## Suggested first step in a new session here

The concept, personas, features, and page architecture are locked — read `docs/` (start with `Product Idea.md`, then `Target User.md`, `Problem Statement.md`, `Features.md`, `Pages.md`, `Decision Log.md`) before doing anything else in this folder. Next steps in sequence: (1) lock the tech stack, (2) sketch wireframes/screen flows per persona, (3) build in small shippable increments, logging each significant product decision in `docs/Decision Log.md` as you go.
