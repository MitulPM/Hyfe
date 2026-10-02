# Decision Log

Running log of product decisions and why they were made — kept per the working-style discipline in the project's [CLAUDE.md](../CLAUDE.md): evidence-first, documented reasoning, decisions made in reviewable increments rather than locked in one pass. This log is meant to become part of the eventual case-study write-up.

---

**Frontend-only scope, no real backend/auth/payments/API integrations.**
Why: this is a resume/portfolio project meant to prove product judgment and shipping ability, not a startup — see the project's [CLAUDE.md](../CLAUDE.md) operating constraints. Real infrastructure (auth systems, payments, third-party OAuth) would slow the build without adding to what the project needs to prove.
How applied: every feature requiring real infra (trust scoring from GitHub/LinkedIn, investment fraud prevention) is mocked with seed data or explicitly framed as a designed-not-solved concept. See [Features](./Features.md).

---

**Rejected building all 4 personas as fully independent apps.**
Why: research confirmed the organizer's sponsor-matching gap, the recruiter's cross-event-visibility gap, and the investor's discovery gap are the same underlying two-sided marketplace mechanism, proven to work commercially by MLH's Fellowship product (just walled to MLH's own network). Building 4 disconnected apps would miss this and read as weaker product thinking than identifying and building the shared mechanism.
How applied: [Product Idea](./Product%20Idea.md) frames this as one unified spine (verified data flows participant → organizer → recruiter/investor), not four separate products.

---

**Rejected swipe-based team matching as the participant hero flow.**
Why: research found this exact concept — including the literal name "HackMate" — already exists as a live Google Play app, an Apple App Store app, and at least five GitHub projects. Building it would read as an unoriginal clone in a portfolio review.
How applied: participant hero flow shifted to AI-weighted complementary-role matching plus a verified trust score, addressing the sharper, less-solved pain (trust/verification) rather than discovery itself.

---

**Rejected a registration/logistics dashboard as the organizer's differentiator.**
Why: Devpost, Devfolio, HackerEarth, Unstop, and DoraHacks all ship the identical feature set already. It's table stakes, not a differentiator.
How applied: organizer's differentiating hero flow is sponsor/investor matching + reporting, not event management basics (which are still included as baseline/core, just not the innovation).

---

**Rejected a plain leaderboard + fast-track as the recruiter's differentiator.**
Why: already productized at scale by HackerEarth, Devpost hiring hackathons, AngelHack, and others. The real unsolved problem is that every existing tool is siloed to a company's own sponsored/run events.
How applied: recruiter's differentiating hero flow is a cross-event verified leaderboard spanning independent, unaffiliated hackathons.

---

**Rejected a passive sponsorship-discovery feed alone as the investor's differentiator.**
Why: this category already exists generally for events (e.g. SponsorPitch); the gap isn't the concept, it's that it's never been applied to hackathons, and MLH's version of it is walled to one network.
How applied: investor's differentiating hero flow is an open, cross-organizer sponsorship marketplace, explicitly positioned against MLH's walled-network limitation.

---

**Merged participant and organizer into one dual-mode student identity, rather than 4 separate personas.**
Why: user insight — in tier-3/4/5 cities without existing hackathon culture, the person best positioned to fix the lack of local hackathons is a participant themselves, who becomes the organizer because no one else will. Treating them as fixed, separate castes would miss this and add unnecessary product surface (two account types instead of one with a mode switch).
How applied: [Target User](./Target%20User.md) documents them as one role with two modes; "start your own hackathon" is a one-tap flip from the participant profile.

---

**Cut a general community-builder (free-form docs/photo groups, Slack/Discord/Notion-style) from the organizer feature set.**
Why: initial framing risked rebuilding already-solved communication tooling (MLH's own guide says organizers solve this with discipline, not software) with no connection to the validated gap (sponsor discovery).
How applied: survived in a narrower, well-scoped form after clarification — a single broadcast feed with typed items (text, templated message, doc/photo attachment, group card, timer), not a standalone content-management system. See [Features](./Features.md).

---

**Investment fraud/expense-tracking for investors: build the frontend representation only, do not claim it solves fraud prevention.**
Why: real fraud prevention requires escrow, audited disbursement, and KYC — genuine financial infrastructure far beyond a portfolio frontend project, and dishonest to claim as solved.
How applied: an investment tracking dashboard with a spend ledger and milestone-based fund-release visualization is built as a UI concept, explicitly documented in the case study as a designed concept for a hard trust problem, not a working solution.

---

**Trust score (GitHub/LinkedIn signal aggregation): mock it, do not build real API integration.**
Why: real OAuth/API scraping of GitHub and LinkedIn is real backend/auth complexity, which the project's operating constraints explicitly avoid.
How applied: a "Connect GitHub / LinkedIn" button populates a canned, realistic score breakdown from seed data — visually and functionally identical to the real thing in a demo, with zero backend behind it.

---

**Renamed the project from "HackMate" to "Hyfe" (Hackathon Lyfe).**
Why: "HackMate" collides directly with the swipe-matching concept the research found to be an overdone, cloned idea (the literal name is already in use by multiple live apps). Keeping the name after deciding to move away from that concept would be confusing and undercut the originality the research surfaced.
How applied: the project folder itself was renamed from `Projects/HackMate` to `Projects/Hyfe`, and all cross-references in the Career Profile (`03-projects-and-coursework.md`, `09-weaknesses-and-open-gaps.md`) were updated to match — no stale name carried anywhere.

---

**Dropped "Watermelon UI" (watermelon-ui-kit) in favor of shadcn/ui on Radix.**
Why: the only actively-maintained "Watermelon UI" package on npm turned out to be a Vue 3 component library built specifically for an unrelated proprietary quiz app — incompatible with the React-only stack implied by the rest of the global npm toolkit, and not a general-purpose design system anyway.
How applied: shadcn/ui (generated on top of Radix primitives) replaces it as the component base — already the dominant 2026 pattern for this kind of build, and already present in the global npm list (`shadcn`, `radix-ui`, `vaul`, `cmdk`, `sonner`), so no new dependency risk. See [Tech Stack](./Tech%20Stack.md).

---

**Locked the full stack: Vite + React + TypeScript + React Router + Tailwind + shadcn/ui, with a curated subset of the global npm animation/utility packages.**
Why: needed a framework decision that's static-deployable (no server needed for a mock-data-only app), fast to build in, and that reuses as much of the already-installed global toolkit as possible without adding scope-creep-risk packages (3D/WebGL/physics libraries) that don't serve the "Simple, Minimal Structure" style direction.
How applied: see [Tech Stack](./Tech%20Stack.md) for the full core/polish/excluded breakdown, and [Style Guide](./Style%20Guide.md) for the visual direction (High Contrast · Fresh · Modern · Simple · Minimal Structure · Maximal Polish) the stack choices serve.

---

**Don't merge participants and organizers into one visual identity — keep them distinct, and never expose switching as an always-visible in-app toggle.**
Why: after seeing Phase 0's build, feedback was explicit that a persistent "Participant | Organizer" segmented control in the nav visually conflates two distinct user types into one pill, even though the underlying identity (one student, two modes) is correct and unchanged. Switching should be a deliberate action, not a casual flip sitting in the header at all times.
How applied: Role Entry now shows Participant and Organizer as two separate tiles (matching Recruiter and Investor), not one combined "Participant / Organizer" card. The dashboard header shows the current role as a plain, non-interactive label instead of a toggle. Switching modes moved behind the avatar dropdown menu ("Switch to organizer/participant mode"), alongside Profile, Settings, and Sign out — a deliberate click behind a menu, not a persistent control. See `src/pages/RoleEntry.tsx` and `src/layouts/DashboardLayout.tsx`.

---

**Dropped magicui-cli from the actual build.**
Why: the CLI throws an unhandled error and crashes on every invocation, including `--help`, because it unconditionally initializes a PostHog telemetry client and asserts on a missing API key — it's unusable as installed, unrelated to anything in our config.
How applied: landing-page hero/section polish is hand-built with `motion`, `split-type`, and `lenis` instead, which were already doing most of the actual animation work. See [Tech Stack](./Tech%20Stack.md).

---

**Fixed a session-hydration race that bounced valid sessions back to Role Entry.**
Why: `SessionProvider` read the saved role from `localStorage` inside a `useEffect`, which runs after first render. A direct navigation or refresh on any dashboard route remounts the whole app, so `DashboardLayout`'s "no role → redirect to /start" guard fired on that first render, before the effect had a chance to restore the real value — a real user hitting refresh on a bookmarked page would get silently logged out every time.
How applied: `src/lib/session.tsx` now reads `localStorage` synchronously in the `useState` initializer instead of an effect, so the correct role is available on the very first render.

---

**Fixed invisible/broken Switch, Tabs, Checkbox, Dialog, Sheet, and Select styling caused by a shadcn/Radix attribute mismatch.**
Why: the shadcn "Nova" preset's generated component code uses Tailwind classes like `data-checked:`, `data-open:`, `data-active:`, `data-horizontal:` — a Base UI convention. The actual `radix-ui` package (which this project uses as its base, see Tech Stack) emits `data-state="checked"|"open"|"active"|...` and `data-orientation="horizontal"|"vertical"` instead, so none of those classes ever matched. This silently broke the Switch (fully invisible, no track/thumb color), Tabs (root layout collapsed to a row instead of stacking list-above-content), and would have hit Checkbox/Dialog/Sheet/Select identically the first time they were used.
How applied: added six `@custom-variant` bridges to `src/index.css` (`data-checked`, `data-unchecked`, `data-open`, `data-closed`, `data-active`, `data-inactive`, `data-horizontal`, `data-vertical`) that alias each pseudo-attribute to the real `[data-state=...]`/`[data-orientation=...]` selector. This is a one-time global fix — no per-component edits needed, and it covers every currently-installed and future component from this registry. `data-disabled` and `data-placeholder` were checked too and are genuine literal Radix attributes, not affected.

---

**Adopted OpenSpec for spec-driven development, and moved to change-by-change implementation.**
Why: at 40+ pages across four personas plus common infrastructure, building further off increasingly detailed prose docs risked drift between "what the docs say" and "what actually got built." OpenSpec's propose → apply → archive model gives each page/feature a precise, testable spec (SHALL/MUST requirements with WHEN/THEN scenarios) and a task checklist before any code is written, and a durable place (`openspec/config.yaml`) to carry this project's constraints into every future proposal automatically.
How applied: installed `@fission-ai/openspec`, ran `openspec init`, and set `openspec/config.yaml`'s `context`/`rules` to point at this project's docs and constraints. 43 change proposals were then written (11 common, 8 participant, 11 organizer, 7 recruiter, 6 investor — the full page inventory from `docs/Pages.md`), each validated with `openspec validate --strict`. Writing precise specs for already-built Phase 0/1 pages surfaced five real bugs that had gone unnoticed (sign-out not clearing session, notifications badge not updating on read, unvalidated onboarding fields, missing profile edit/action buttons, a recruiter "top performers this week" widget that didn't actually filter by week) — each captured as a fix task rather than left as-is.

---

**Added a mandatory "Product-direction checkpoint" to every change, before approving any implementation work.**
Why: Mitul's explicit instruction — he must be asked for input whenever implementation touches product direction, not just when a task is technically ambiguous. A task can be perfectly codeable and still represent a call that isn't Claude's to make silently.
How applied: every `tasks.md` (all 43 changes) now opens with a standing checkpoint note, and `openspec/config.yaml` carries a matching `operations.apply.guidance` block that OpenSpec reads fresh on every `apply` run — covering all 43 changes retroactively, not just new ones. Explicitly stronger than the tool's built-in "pause if unclear" guardrail, and explicitly states that a change's own `design.md` is not pre-approval, since those decisions were made during planning without his review of that specific detail.

---

**`participant/team-matching` implemented — the flagship matching engine.**
Why: first change applied, chosen because two other changes (`organizer/auto-grouping`, `participant/my-team`) depend on its scoring module and invites store.
How applied: `src/lib/matching/score-teammate.ts` (90/10 complementary-role weighting, hand-verified against the design doc's worked examples), `src/lib/matching/rank-candidates.ts` (experience-tier re-rank, not a hard filter), `src/lib/matching/compute-skill-gap.ts`, `src/lib/invites-store.ts` (a small Zustand store — the first cross-route shared state in the app), and `src/pages/ParticipantTeamMatching.tsx`.
Two real implementation-time findings, not product decisions, fixed directly: (1) `Event` had no field recording which participants were actually registered — added `registeredParticipantIds: string[]` and made `registeredCount` derive from it instead of an unrelated random number, matching the same "don't display a number nothing backs" fix already applied to the recruiter dashboard. (2) `rankCandidates` initially excluded a candidate from *every* event's pool if they were on a complete team at *any* event, because `ParticipantProfile.currentTeamId` is a single global field — fixed by scoping the exclusion to the team's own `eventId`, caught by Playwright-testing an actual seeded event rather than trusting the type-check alone.
Verified in-browser: 12 ranked candidates render correctly tier-first-then-score, trust-score color grading works, invite-sending updates state and shows a toast, both the "no event" and "no eligible candidates" empty states render. Zero console errors.

---

**`organizer/auto-grouping` implemented.**
Why: second change applied, directly dependent on `participant/team-matching`'s scoring module (`score-teammate.ts` already existed, so task 1.1 was "verify," not "create" — the ordering risk called out in this change's own design.md).
How applied: `src/lib/matching/auto-group.ts` (greedy grouping — seed by highest trust score, then greedily fill toward a target team size of 3 by average complementary score against the group-so-far, tier-compatible candidates preferred), reusing `scoreTeammate` and the now-exported `isTierCompatible` from `rank-candidates.ts` rather than a second implementation. `src/pages/OrganizerAutoGrouping.tsx`: pool summary with a skill-distribution chart, a reshuffle-before-confirm review screen (dropdown move, not drag-and-drop — simpler and sufficient), and a confirm step that writes `Team` + `BroadcastItem` records and updates `currentTeamId`.
One real bug, caught only by Playwright-testing an actual seeded event rather than trusting the type-check: this page's own `isUnteamed` check was a fresh reimplementation of the exact global-vs-per-event `currentTeamId` bug `participant/team-matching` had already hit and fixed once — a candidate teamed at a *different* event was wrongly excluded from this event's unteamed pool too. Fixed by exporting `isOnCompleteTeamForEvent` from `rank-candidates.ts` and reusing it here instead of a second copy, per this change's own design.md goal of "exactly one scoring implementation... shared." Lesson applied going forward: when a change's design doc says "reuse X," grep for existing helpers before writing a fresh version of the same check.
Verified in-browser against a fresh seeded event (15 registrants, 1 already teamed at that event): pool summary correctly showed 14 unteamed with a full skill-distribution chart, "Run auto-grouping" produced 5 reasonably skill-diverse teams, confirm showed a "5 teams formed" toast and navigated to the event page. Zero console errors.

---

**`participant/my-team` implemented — closes the loop on invites sent from team-matching.**
Why: third change applied, directly extends the Zustand invites store from `participant/team-matching` per its own design.md rather than a parallel store.
How applied: `src/lib/invites-store.ts` gained `acceptInvite`/`declineInvite` and a `version` counter (team formation mutates the shared `Team[]`/`ParticipantProfile[]` arrays in place, per design.md — no backend to keep in sync with, so a second parallel store would just be more state to reconcile). `src/pages/ParticipantMyTeam.tsx`: pending-invite accept/decline, team roster + status, the "YOUR GROUP" broadcast card, a no-team CTA, and a one-time confetti celebration.
Two real gaps found during implementation, both fixed, neither a product-direction call:
1. Every invite in this app is sent *by* the one fixed demo identity — nothing ever populated an *incoming* invite for it, so the accept/decline UI this page exists for could never actually be exercised in a real demo session. Fixed by seeding one plausible incoming invite (from a real co-registrant of an event the viewer is already registered for) in the store's initial state — the feature is now genuinely demoable, not just buildable. Also removed the unused `invitesFor` getter and switched the page to subscribe to `pendingInvites` directly, since the original getter-based read wasn't reactive to `sendInvite`/`acceptInvite`/`declineInvite` at all.
2. The confetti logic initially fired on first page load whenever the viewer's *existing* team happened to already be complete from prior seed data — exactly the failure mode design.md called out wanting to avoid, but the first fix attempt (an "already celebrated" ref keyed on team status/id) didn't actually prevent it, since the team object a newly-accepted invite completes is a *different* team than whatever the viewer already had, so there's no observable "forming → complete" transition to poll for on that object. Fixed by tying the celebration directly to the accept action instead of to polled team state: `handleAccept` checks the resulting team's status right after calling `acceptInvite` and only then schedules the confetti. Verified via canvas-element count in a real browser (0 on initial load with an already-complete team present, 1 immediately after a genuine accept) rather than trusting the logic by inspection.

---

**Investor batch implemented — all six investor/sponsor pages (`sponsorship-tier-detail`, `event-discovery`, `investment-tracking-dashboard`, `roi-report`, `portfolio-view`, `dashboard-widgets`).**
Why: the investor side is the demand half of the organizer↔sponsor marketplace the research identified as the genuine white space (`docs/Problem Statement.md`). Built in dependency order because four of the six pages read state the first one introduces.
How applied:
- `src/lib/investments-store.ts` — a session-local Zustand store seeded from the static `investments` array, same pattern as `invites-store.ts`. Enforces one `Investment` per investor per event: expressing interest creates a record, re-expressing on another tier updates it in place, and a `"confirmed"` investment can't be changed. Every investor page reads this store rather than the static array, so interest expressed on one page shows up on the dashboard immediately on client-side navigation — verified by expressing interest, clicking through to `/dashboard`, and watching the portfolio total move from ₹10,000 / 1 event to ₹20,000 / 2 events without a reload.
- Event discovery uses plain exact filtering (mode/city/theme), not `fuse.js` fuzzy search as the task literally suggested — these are discrete criteria, not free text, so fuzzy matching would only add wrong results. The underserved-region toggle sits in its own visually separate box rather than among the other filters, since it carries the mission (`docs/Product Idea.md`), not just a filter preference.
- The investment-tracking dashboard carries a persistent, non-dismissible disclosure that the spend ledger and milestone chart are a designed transparency concept, not audited fund tracking — the framing already decided earlier in this log. Its presence was checked programmatically in the rendered text, not just by eye.
- Portfolio rows link to the ROI report when the event is `"past"` and to the tracking dashboard otherwise.
One real gap, found by the investor batch and fixed during consolidation: the seeding loop spread investors across events by modulo and never landed one on a `"past"` event, so the ROI report's unlocked state — the point of that page — could never be reached in the real demo. Fixed in `generate.ts` by giving the demo investor a second, completed sponsorship on a past event, built from fixed values rather than `rng()` calls so every other seeded value stays identical. Verified: the portfolio now shows one live and one completed sponsorship, and the report renders the full ROI snapshot.

---

**Mid-build interruption, and how the parallel forks were coordinated.**
Why: 40 of the 43 changes were split across four parallel forks to finish in reasonable time. Three of the four were killed by a usage limit partway through; the investor fork finished.
How applied: a fork's final report was the only carrier of its Decision Log entries, so the three that died lost theirs — the entries below for those changes are reconstructed from the archived specs and the rationale comments the forks left in the code. On restart, every archived page that had been built but left routed to a placeholder was wired in one pass, and the 18 unarchived changes were audited against the code before resuming (several had been implemented but not checked off). The resumed forks write each change's decision entry to its own file as soon as that change finishes, so a second interruption can't lose finished work.

---

*The next three entries are reconstructed from the archived specs and the rationale comments left in the code. The forks that built these changes were interrupted before they could report back, so the in-browser verification detail is less complete than for other entries.*

**Common pages hardened and archived: `landing-page`, `role-entry-onboarding`, `dashboard-shell`, `event-detail`, `profile-page`, `search-discovery`.**
Why: these were mostly Phase 0/1 pages that already existed. Writing precise specs for them surfaced real gaps, and this pass closed those gaps rather than re-describing the existing code.
How applied:
- **Sign-out now actually signs out.** "Sign out" used to navigate to `/start` without calling `clearSession()`, so the role stayed in `localStorage` and the user was still "logged in." Fixed in `DashboardLayout.tsx`.
- **Onboarding validates the role-specific fields.** The recruiter's company name and investor's firm name were uncontrolled, unvalidated inputs. They are now controlled and required, with an inline error toast.
- **Profile is no longer read-only.** Your own profile gets an "Edit profile" action that links to Settings. A recruiter viewing a participant gets Shortlist and Request-interview actions, and an investor viewing an organizer gets Follow and Express-interest actions.
- **Event detail is a real page, not a placeholder.** Its role-aware action bar is driven by one small dispatch table in `src/lib/event-actions.ts`, not by per-role JSX conditionals scattered through the page (per its design.md).
- **Landing carousel loops only when there's enough to loop.** It loops only when there are 3 or more real events, because cloning slides to fill space would break the spec's "fewer than 3 events" scenario. Each event card now links to its detail page.

---

**Organizer core built: `broadcast-feed-composer`, `create-manage-event`, `message-template-library`, `sponsor-investor-matching`.**
Why: these are the organizer's day-to-day tools. The broadcast feed is the replacement for the WhatsApp group, and sponsor matching is the research-confirmed white space.
How applied:
- The broadcast composer uses the shared `BroadcastFeedItem` component (`src/components/broadcast/`) and the `resolveTemplate` function (`src/lib/broadcast/`), so its feed-history preview renders exactly what participants see. Switching item type clears the previous type's fields, so stale content can't post under the wrong type.
- A draft event lives only in the create form's local state and enters the shared `events` array only once it passes publish validation. That makes it a "draft" without adding a new `EventStatus` value to the shared types. Editing a published event mutates it in place, and a non-owner visiting the edit route is turned away. Create and edit share one `EventForm` component.
- Template-library CRUD mutates the shared `messageTemplates` array in place, the same pattern as auto-grouping's `Team` writes, so the composer's template picker sees the same records without a second store.

---

**Participant pages completed: `event-feed`, `trust-score`, `hackathon-history`, `submission-showcase`, `dashboard-widgets`, `event-broadcast-viewer`.**
Why: these round out the participant side around the matching engine.
How applied:
- **Event feed ranking is tiered, not blended** (`src/lib/matching/rank-events.ts`). Online events and exact-city matches come first, same-city-tier matches next, and everything else last. Skill-theme matches sort first within each tier, and nothing is excluded, only reordered. If nothing clears a minimal relevance bar, the feed falls back to online, registration-open events rather than showing a list that's technically non-empty but irrelevant. The participant dashboard's "Suggested for you" widget reuses this same ranking, so the widget and the feed agree on what "suggested" means.
- **The trust score stays explicitly mocked**, as already decided in this log: "Connect" fills in canned data, with no OAuth and no network call.
- **The broadcast viewer delegates all rendering** to the shared `BroadcastFeedItem`. The page itself only fetches, sorts, and lists.
- **One data-model gap, worked around rather than patched:** `docs/Data Model.md` has no `Submission` entity, but the showcase page needs one. `src/lib/mock-submissions.ts` seeds one submission per complete team, derived deterministically from the team's own id. It lives in a standalone file rather than the shared mock-data module, to avoid edit conflicts with parallel forks. The recruiter's candidate-detail page reuses the same seed. Promoting `Submission` into `docs/Data Model.md` and `generate.ts` is a candidate cleanup once all changes land.

---

**`common/notifications-center` finalized — read-state shared with the shell's bell badge.**
Why: the Phase 1 page kept read-state in component-local `useState`, so marking a notification read never changed the header's unread badge — one of the five bugs surfaced by writing precise specs.
How applied: `src/lib/notifications-store.ts`, a small Zustand store seeded from the mock `notifications`, following the same pattern as the invites store rather than a second mechanism. `Notifications.tsx` and `DashboardLayout.tsx`'s badge both read it. The implementation was done by the earlier fork before it was interrupted; this pass audited it against the spec, verified it, and archived it.
One real bug found during verification: the seeded deadline notification was hand-written copy — "Registration for Fintech for Bharat closes in 2 days" — linking to event-0, which is actually HealthTech Build-a-thon and not open for registration (the copy predated the title/theme seeding fix). Fixed with an rng-free pass appended to `generate.ts` that points it at the open event with the soonest future deadline and computes the day count from that event's real dates.
Verified in-browser: badge 2 → clicking one notification navigated to its link and the badge dropped to 1 with no reload → "mark all as read" removed every unread dot and the badge; list is newest-first; with an empty list the page shows the caught-up state and hides "mark all as read" (exercised by emptying the app's own store instance — a bare dynamic import loads a second copy of the module because the app's carries an HMR `?t=` query, worth knowing for any future in-browser state test). Zero console errors.


---

**`common/settings-account` finalized — audited the Phase 1 page against its spec.**
Why: formalizing an already-built page; the spec deliberately keeps it light (profile edit, dual-mode role switch, two notification toggles) and records that profile edits are page-local — they don't propagate to `/profile/me` — as an accepted limitation, not a defect.
How applied: `src/pages/Settings.tsx` already matched all three requirements. Two small defects fixed during the audit: (1) "Save changes" toasted "Profile updated." even with an empty name or city — it now rejects that with an error toast, the same rule Onboarding already enforces; (2) the role section's helper text read "Switch when you need to — not a toggle.", an internal design note from this log leaking into the UI — now "You can switch back any time."
Verified in-browser: editing name/city and saving shows the success toast and the field keeps the edited value; clearing the city and saving shows the error; as a participant, "Switch to organizer" updates both the page's "Currently:" label and the header's role label without a reload; the deadline-reminders switch flips immediately; as a recruiter the role section is absent. Zero console errors.


---

**`common/inbox-connection-requests` implemented — one inbox for both cross-persona connection types.**
Why: the inbox is where the marketplace's two yes/no moments meet — a recruiter's interview request to a participant, and a sponsor's interest in an organizer's event (`docs/Page Specs - Common.md`).
How applied: `src/pages/Inbox.tsx` lists threads scoped to the active role's identity — participant (requests received), recruiter (requests sent), organizer (interest in their own events), investor (their own expressed interest) — consistent with the "participant and organizer are one person in two modes, switched deliberately" decision: each mode sees only its own side. Only the receiving side of a still-open connection gets Accept/Decline; the sender sees "pending", the receiver "awaiting your reply". Clicking a thread opens a `Sheet` with full context and the same actions, staying on `/inbox`; an empty inbox shows an explicit state.
Deviation from design.md, deliberate: the design called for a new `connections-store` holding both record types. By implementation time `interview-requests-store.ts` (recruiter batch) and `investments-store.ts` (investor batch) already owned those records; a third store with copies would desync from both — the very risk design.md flagged. The inbox reads and writes those two stores instead, so a reply here shows up on the role-specific pages with no reload. Organizer confirm/decline moved into `src/lib/sponsorship-actions.ts`, now shared by this page and sponsor matching so they can't drift (confirming also adds the firm to the event's public sponsor list).
Data gap fixed: the demo participant's only seeded interview request was already "scheduled", so the participant accept path was unreachable without first acting as a recruiter. Added one pending request from a non-demo recruiter (so the demo recruiter's own lists are unchanged), rng-free, appended to `generate.ts`.
Verified in-browser across all four roles in one session: the participant opened the pending request (detail sheet, still on `/inbox`) and accepted it — the shared store's record became "scheduled"; as recruiter, a request sent from Candidate Detail appeared as read-only "pending" with no actions; as organizer, accepting Kestrel Partners' interest showed them under confirmed sponsors on the sponsor-matching page and on the public event page; the investor saw their sponsorships read-only; emptying the records showed the empty inbox. Zero console errors.


---

**`organizer/judging-leaderboard` implemented — scoring, live ranking, and an explicit publish step.**
Why: the leaderboard is the hackathon-performance signal recruiters and the public event page read (`docs/Problem Statement.md`'s cross-event hiring gap depends on it existing). It was a placeholder; recruiter judge-invitation also needs its scoring UI.
How applied:
- `src/lib/judging-store.ts` — a Zustand store holding per-event scores and an explicit per-event `published` flag. Publishing is a deliberate flag rather than "has any score" because the spec requires it to be an explicit action. Seed derivation: a `past` event's seeded leaderboard counts as already published; a `judging` event's is a draft in progress. Every score change also mirrors the recomputed ranking into `Event.leaderboard`, so anything reading the static field agrees with the store. Rank is descending score, ties broken by team creation order (`event.teams` order) — verified with a scratch check (two teams tied at 80 ranked by creation order).
- `src/components/judging/JudgingPanel.tsx` — the scoring UI as an exported, reusable component (score inputs, live leaderboard, score-distribution chart with a zero state, publish button behind a `canPublish` prop) so `recruiter/judge-invitation` renders the identical UI. Also exports `PublicLeaderboard`, now on the Event Detail page: full ranking once published, "Judging in progress" while a draft exists or the event is in `judging` status, nothing otherwise. `src/pages/OrganizerJudging.tsx` wraps it, with a "View public page" link.
- Invalid scores (outside 0–100 or non-integer) keep the last valid score, show a toast, and flag the field (`aria-invalid`) so the input never silently disagrees with the leaderboard.
Two real fixes outside the page itself:
1. Seeded team names came from a 7-name pool with no per-event uniqueness — 7 of 18 events had two different teams with the same name (event-11 had two "Team Vertex"), which made the leaderboard ambiguous. Fixed with an rng-free uniqueness pass appended to `generate.ts` (later duplicates renamed from a wider pool; first occurrence keeps its name; seeded "group" broadcast text updated to match). Verified 0 events with duplicate names afterwards. Note: auto-grouping and invite acceptance still name new teams from a small fixed list and can in principle collide with an existing name at the same event — not fixed here (those modules belong to completed changes).
2. The recruiter "View leaderboard" action on Event Detail (`src/lib/event-actions.ts`) linked into the organizer's scoring page. It now links to the public leaderboard section (`/events/:id#leaderboard`).
Verified in-browser on a live event with no scores: zero-state chart and disabled publish; entering 70/90/80 ranked correctly; editing 70→95 re-ranked immediately; public page showed "Judging in progress" with no partial ranking before publish; after publish the full ranking appeared; a post-publish edit updated the public page. Also confirmed seeded states: a past event shows its published leaderboard, a judging event shows in-progress, a registration-open event shows no leaderboard section, and an event with no teams shows a "nothing to judge" state. Zero console errors.


---

**`organizer/investor-qr-signup-link` implemented — and the marketplace loop it depends on actually closed.**
Why: the organizer's outbound channel to sponsors (a QR/link that drops an outside investor straight into an event's sponsorship page) is half of the confirmed white-space feature in `docs/Problem Statement.md`. The previous fork built the generator and landing page before it was interrupted; this pass audited, fixed, verified, and archived it.
How applied: `src/components/organizer/InvestorLinkGenerator.tsx` builds `${window.location.origin}/invest/:eventId?ref=organizer` at render time and shows it as a `QRCodeSVG` plus a copy button; `src/pages/InvestorSignupLanding.tsx` renders under the bare layout with the event's title, description as the pitch, and reach context (registrations, underserved-region tag) before the form, plus an "event not found" state and a "continue as" shortcut for an existing investor session. Known limitation, per design.md: in local dev the QR encodes a `localhost` URL that a phone can't open — the copy-link path still demonstrates the mechanic; it resolves itself once deployed.
Real bugs fixed:
1. Copy link fired its success toast without waiting for `navigator.clipboard.writeText` or catching a rejection — a denied write would claim success. Now awaited, with an error toast on failure. Verified by forcing a rejection: error toast shown, no false success.
2. The signup wrote the new "interested" `Investment` into the static seed array, but every investor page reads the shared investments store (seeded with a *copy* of that array) — so the interest the visitor just expressed was invisible on the page they were redirected to. Now written through the store's own `expressInterest`.
3. `OrganizerSponsorMatching` also read and mutated the static array, so interest expressed from the investor side never reached the organizer — the loop this whole feature exists for didn't close. It now reads the store, and accept/decline update it via Zustand's `setState` (the store exposes no status action, and its file is owned by a completed change); accepting also adds the firm to the event's public sponsor list.
4. Every investor page hardcoded the demo investor, so a brand-new firm that signed up via QR was redirected to pages showing another investor's sponsorships. Added `src/lib/current-investor.ts` (the acting investor for the session: demo investor by default, the new firm after signup) and switched the tier page, portfolio, and investor dashboard widget to it. Session-only — a reload returns to the demo investor, like the rest of the app's state.
5. The landing page showed only city and mode; the spec asks for a one-line pitch before the form — added.
Verified in-browser in one client-side session: organizer's sponsor page renders the QR and copies the exact URL; a fresh visitor with no session sees the bare-layout landing, an empty firm name is rejected, signup redirects to the event's tier page showing "Interest sent" on the entry tier, the portfolio shows that one investment for the new firm, switching to the organizer shows "Test Capital" under interested parties, accepting moves it to confirmed sponsors and onto the public event page. A bad event id shows "event not found"; an existing investor session skips the form. Zero console errors.


---

**`organizer/participant-roster` implemented — searchable registrant table with manual team assignment.**
Why: organizers need one place to see everyone registered and to place stragglers that self-forming and auto-grouping missed (`docs/Page Specs - Organizer.md`).
How applied: `src/pages/OrganizerRoster.tsx` — shadcn `Table` with name, skills, experience, per-event team (name + forming/complete badge, or an assign control), and color-graded trust score; `fuse.js` search over name and skills using the same threshold/score cut-off as `common/search-discovery`; an empty state when nobody has registered. Team membership is derived per event from `Team` records, never from the participant's single global `currentTeamId`. Assigning into a forming team happens immediately; assigning into a complete team opens a confirm dialog ("larger than the typical team of three — add anyway?") — a soft warning, not a block, per the spec. A team reaching two members becomes complete, the same rule invites and auto-grouping use.
Data gap fixed: no seeded team was ever "forming" (every seeded team had at least two members), so the spec's main path — adding someone to a team still recruiting — was unreachable. Added one rng-free forming team ("Team Prism", one founder who had no team anywhere) on the demo organizer's registration-open event, appended to `generate.ts`.
Bug found, not fixed (outside this fork's permitted files — logged in `docs/decisions-pending/QUESTIONS.md`): `isOnCompleteTeamForEvent` in `src/lib/matching/rank-candidates.ts` still misclassifies participants who are teamed at more than one event, because `currentTeamId` keeps only the last team. Measured 5 of 15 wrong at event-6, so auto-grouping reports 11 unteamed there and would regroup people who already have a complete team. One-line fix proposed.
Verified in-browser: 15 rows at event-6 with Team Prism visible; searching "Backend" left 6 rows, all matching; assigning an unteamed participant to Team Prism applied without a dialog and the row immediately showed Team Prism · complete; assigning into a complete team raised the warning, Cancel left them unteamed, "Add anyway" assigned them; with an event's registrations emptied (inside the app's own module instance) the page showed the empty state and no table. Zero console errors.


---

**`organizer/post-event-report` implemented — the sponsor-reporting loop no platform closes.**
Why: `docs/Problem Statement.md` found no platform reports value back to sponsors after an event; that's what makes a sponsor willing to back the next one.
How applied: `src/pages/OrganizerPostEventReport.tsx`. Gated on `Event.status === "past"` ("available after the event concludes" otherwise). Every number comes from existing data: attendance (`registeredCount` / `capacity`), the top 3 of the *published* leaderboard (via the judging store, so it can't disagree with the public event page), and impressions/engagement/leads summed over the event's confirmed sponsorships from the shared investments store — not the static seed array, so sponsors confirmed during the session count. With no confirmed sponsors the section shows zeroes and an empty note rather than disappearing, so every report has the same shape. A per-sponsor impressions chart (`recharts`).
Shareable sponsor view: a `?view=sponsor` toggle on the same page (per tasks.md — avoids duplicating the data logic) reframes it for an external reader ("What your sponsorship delivered", reach and audience size, "standout teams", no internal capacity figure). "Share with sponsors" copies that URL with an awaited clipboard write and an error toast on failure; the sponsor-matching page's confirmed-sponsors section links to it once the event is past (and says the report comes after the event otherwise, instead of linking to a dead end). In this frontend-only demo the "shareable" view still lives behind the organizer shell — there's no public, unauthenticated route; worth stating plainly in the case study.
Verified in-browser: a registration-open event shows the not-yet-available state; the past event with the demo investor's completed sponsorship shows 18,400 / 1,260 / 34, 18 of 73 registered (25%), and its published top teams; the copied share link is exactly the sponsor-view URL; the sponsor view differs from the organizer view and omits capacity; a past event with no confirmed sponsors shows zeroes; the sponsor-matching entry point lands on the sponsor view. Zero console errors.


---

**`organizer/first-time-playbook` implemented — content, not just tooling, for a first-time organizer.**
Why: the underserved-cities mission (`docs/Product Idea.md`) depends on someone with no local hackathon culture being able to run one; the barrier is knowing what to do, not just having a form to do it in.
How applied: `src/lib/playbook.ts` holds nine checklist items in three sections (timeline, budget, sponsor outreach) plus a small session-local Zustand store for checked state, so progress survives moving between pages. No item is invented advice: the timeline mirrors the seeded events' own date spacing (registration open ~3 weeks, closing 5 days before kickoff), the budget uses the app's seeded ₹50,000 prize and Community/Growth/Anchor tier prices, and the outreach tips are MLH's organizer guidance from `docs/Problem Statement.md` (plain first email, follow up every 1–2 weeks up to three times, one consolidated briefing 48 hours out), plus pointers to Hyfe's own investor link and post-event report. `src/pages/OrganizerPlaybook.tsx` shows a progress bar ("N of 9 complete") and links each actionable step to the page where it's done for the organizer's own event (auto-grouping, broadcast composer, tier editing, investor link, report); a completed item's link is hidden. Each section is its own auto-animated list and completed items sink below open ones, so checking something off is a visible transition — the first version shared one auto-animate ref across three cards (only the last would animate) and nothing actually moved on check-off, so it would never have animated.
Dashboard callout (cross-capability touch to `organizer/dashboard-widgets`, per this change's tasks): shown only when `isFirstTimeOrganizer` is true, with live progress from the same store.
Verified in-browser: as a first-time organizer the callout shows "0 of 9", opening the playbook shows all three sections, checking an item updates progress to 1 of 9 and moves it to the bottom of its section, progress (2 of 9) persists back on the dashboard callout; with the flag set to false the callout disappears but `/organizer/playbook` still loads by direct navigation. Zero console errors.


---

**`organizer/dashboard-widgets` implemented — and the seed data's statuses made consistent with their dates.**
Why: the organizer's dashboard is their at-a-glance health check; the Phase 1 version had no empty state, counted sponsor interest from the static seed array, and plotted a ramp over meaningless "D1–D6" labels.
How applied (in `src/pages/Dashboard.tsx`'s `OrganizerDashboard` only): an empty state linking to `/organizer/events/new` when the organizer has no events; the active event's registrations vs. capacity with a chart whose axis runs in real dates from the day registration opened to today (or the deadline, if passed) — the ramp itself is still synthetic because the data stores a count, not a history, and the code says so; pending sponsor interest counted from the shared investments store, so interest expressed from the investor side during the session shows up; teams formed counted from `Team` records for the event (forming or complete), per the spec. The first-time-playbook callout sits above them (see that change).
Real bug fixed in the seed data, found by checking the chart's "since registration opened" framing: event status was picked independently of the dates, so 10 of 18 events contradicted themselves — "judging" and "live" events that hadn't started, "registration-open" events whose registration hadn't opened. An rng-free pass appended to `generate.ts` re-anchors only the contradictory events' dates to their status, keeping the seeded spacing; 0 contradictions afterwards. The deadline notification is now derived after this pass so it reads corrected dates. Side effect worth knowing: `judging`/`live` events now end in the last few days, which can change what date-windowed widgets (e.g. the recruiter "this week" list) show — more correct, but different from before. Open product question logged: whether `upcoming` should mean "registration not open yet" (every seeded upcoming event already has registrants, and several finished flows rely on that) — kept as "hasn't started" for now.
Gap found and logged, not built (no change exists for it): the per-event organizer dashboard at `/organizer/events/:id` — a Core page in `docs/Pages.md` — was never specced; four finished flows redirect to its placeholder. The role-dashboard widget does not link to it, to avoid adding a fifth dead end.
Verified in-browser: the dashboard showed 12 / 163 registered with dated axis labels, 0 pending interest and 0 teams — matching values read from the app's own data; adding an interested investment through the store and navigating back showed 1 pending; with the organizer's events emptied the empty state appeared with a link to `/organizer/events/new`. Zero console errors.


---

**`recruiter/talent-directory` implemented — the cross-event talent view, the recruiter side's core differentiator.**
Why: `docs/Problem Statement.md` found that hackathon-performance hiring is already productized, but every existing tool scopes a recruiter to events their own company sponsored or ran. This page shows every seeded participant regardless of event, with no company or sponsorship filter anywhere in the query.
How applied: filter state lives in the URL query string (`city`, repeated `skill`, `scoreMin`, `scoreMax`, `eventId`, `q`), not a store, per this change's design.md — bookmarkable, and the mass-message composer can re-derive the identical set from the same string. All parsing, structured filtering (AND across categories, OR within skills) and fuzzy search now live in `src/lib/filter-talent.ts` (`parseTalentFilters`, `filterTalent`, `resolveTalent`), so the composer imports one function instead of copying the pipeline. Cards show trust score (shared `scoreColor`), city, and a "standout result" — the participant's best placement and which event it was at — since that's the hiring signal this page exists to surface.
Finishing work on a half-built page from the interrupted run: the existing version had city, skill and free-text filtering, but no trust-score range or event filter (both required by the spec), no standout result, no entry points to the shortlist or mass-message composer, and its free-text search state wasn't shared with anything downstream. All added; the native `<select>` was replaced with the shadcn `Select` used everywhere else.
Verified in the browser against seeded data: unfiltered shows all 34; Backend → 12; Backend or ML/AI → 14 (OR within category); Bengaluru + Backend/ML-AI + trust 70–100 → 2, matching a hand-computed count; trust ≥ 90 → 4; a misspelled name ("Farhan Pillax") still finds Farhan Pillai; selecting an event narrows by `pastHackathons`; an impossible combination shows a distinct no-results state with a clear-filters action and disables "Message this list"; the message link carries the current query string. Each filter writes to the URL. No console errors. Also fixed a copy slip found while verifying: "1 candidate match" → "1 candidate matches".


---

**`recruiter/candidate-detail` implemented — the full picture on one candidate before reaching out.**
Why: the talent directory surfaces candidates across every event; this is where a recruiter decides whether to act on one. Built as a composition of existing pieces rather than new UI, per the change's own proposal.
How applied: `src/pages/RecruiterCandidateDetail.tsx` shows the profile header, skills, the full trust breakdown (GitHub / LinkedIn / hackathon sub-signals, each with an honest "Not connected" state), every past hackathon with its outcome, and a role-pattern summary resolved from `Team.members` ("Played Frontend in 7 of 7"). Each history entry links to that team's project via the existing `/participant/submissions/:id` read view instead of re-rendering submissions here. Shortlist and Request interview are wired to the real stores built for `recruiter/shortlist` and `recruiter/interview-requests` (built first so nothing here had to be stubbed); the buttons reflect current state ("Remove from shortlist", "Interview scheduled") rather than offering a duplicate action. "Best placement," "fast-track event," and the role summary live in one shared helper, `src/lib/talent-signals.ts`, now also used by the talent directory's cards. `Profile.tsx`'s recruiter buttons, which had pushed directly into the static `demoRecruiter.shortlist` array and linked away for interviews, now use the same stores — so a shortlist made on either page shows on both.
One real data bug, found by looking at the rendered page rather than the type-check: `trustScore.hackathonHistory` is seeded randomly before any team exists, so the trust card could read "0 wins · 7 entered" directly above two Winner badges in the history. Fixed at the source with an appended, RNG-free pass in `generate.ts` that treats the seeded counts as floors (they may include off-platform events) and raises them to at least what Hyfe itself recorded. Verified across all 34 profiles: zero remaining contradictions. This also corrects the participant's own trust-score page, which reads the same field.
Verified in the browser: a 7-hackathon candidate renders every section with 7 project links and the correct role summary; shortlisting flips the button; requesting an interview turns it into an "Interview requested" link; a candidate with a seeded scheduled request shows "Interview scheduled"; a candidate with no history shows a labeled empty state; an unknown id shows "Candidate not found" with a way back; shortlisting on candidate detail is reflected on that person's Profile page via client-side navigation. No console errors.


---

**`recruiter/shortlist` implemented.**
Why: the step between "this person looks good" and "request an interview" — saving candidates found across different events so they can be weighed against each other.
How applied: `src/lib/shortlist-store.ts`, a small session-local Zustand store seeded from `demoRecruiter.shortlist` — the established pattern in this codebase for an action taken on one route and read on another. Candidate Detail, Profile, and this page all read and write the same store. `src/pages/RecruiterShortlist.tsx`: candidate cards with remove, checkbox selection, and a side-by-side comparison (trust score, skills, experience level) that only enables at two or more selections. Selection is derived against the live shortlist, so removing a selected candidate can't leave a stale entry in the comparison — the comparison hides itself if the selection drops below two. Card add/remove animates via `@formkit/auto-animate`. The empty state links back to the talent directory.
Verified in the browser using client-side navigation (the store is session state, so a full reload would rightly reset it): empty state on first visit; three candidates shortlisted from their detail pages all appear here; Compare stays disabled at zero and one selection and opens the side-by-side table at two; removing a selected candidate drops the card and closes the comparison; that candidate's detail page then offers "Shortlist" again. No console errors.


---

**`recruiter/interview-requests` implemented — the platform-wide fast-track.**
Why: the recruiter-side payoff of cross-event visibility. Existing tools let a company fast-track winners of its own hiring hackathon; here a recruiter can request an interview with anyone on the platform, and track every request in one place.
How applied: `src/lib/interview-requests-store.ts`, a Zustand store seeded from the static `interviewRequests` array (so seed data still shows) with `sendRequest`, `updateStatus`, and `activeRequestFor`. It allows one live request per candidate per recruiter — a declined request may be re-sent, anything else blocks a duplicate. Candidate Detail, Profile, and this page all write to it. `src/pages/RecruiterInterviewRequests.tsx`: a status summary ("1 requested · 1 scheduled · 0 declined"), a table sorted requested → scheduled → declined with links back to each candidate, Mark scheduled / Mark declined actions with toasts, and a "New request" dialog — candidate picker, event picker pre-filled with the candidate's best placement (the shared `fastTrackEventId` helper, also used by the one-click action on Candidate Detail), and an optional note. The dialog warns and disables Send when the candidate already has a live request.
Schema addition: `InterviewRequest` gained an optional `note?: string` in `types.ts`. The form specified a note field but the type had nowhere to put it, so a typed note would have been silently discarded. Optional, so no existing seed data changes.
Verified in the browser: the seeded scheduled request shows; a request sent from the dialog appears immediately with its note (full text available on hover); choosing a candidate pre-fills their best event; re-opening the dialog for the same candidate shows the duplicate warning with Send disabled; Mark scheduled updates the status and summary and shows a toast; a request sent from Candidate Detail appears here on client-side navigation without a reload; Mark declined moves a request to declined. The empty state ("No requests sent yet" with a link to the directory) can't occur for the demo recruiter, who has a seeded request, so it was verified by clearing the store through the exact module instance the page loaded. No console errors.


---

**`recruiter/mass-message-composer` implemented.**
Why: once a recruiter has narrowed the cross-event pool to a cohort, messaging them one by one is the friction this removes.
How applied: `src/pages/RecruiterMassMessageComposer.tsx` re-derives its recipients from the talent directory's query string using the directory's own pipeline (`parseTalentFilters` + `resolveTalent` in `src/lib/filter-talent.ts`) — no copied filter logic, so the two can't disagree about who's in the list. The header states the count and a plain-language summary of the filters ("8 recipients · Backend · trust 60–100"), or "everyone on Hyfe (no filters applied)" when opened without filters, so an empty query never reads as zero recipients. Recipients are listed by name (first 12, then "+N more"), and a link returns to the same filtered directory. The message supports `{name}`, previewed against the first recipient. It deliberately doesn't reuse the broadcast composer's `resolveTemplate`: that helper is event-scoped (`{eventTitle}`, `{roundNumber}`) and a cohort spans many events, so only `{name}` means anything here; any other token is left visibly unresolved, matching that helper's convention. Sending is mocked: a toast confirms, the form locks so it can't be sent twice, and the confirmation says plainly that nothing was delivered — the same honesty rule the investor tracking dashboard follows.
Verified in the browser: arriving from the directory with Backend + trust ≥ 60 gives 8 recipients, equal to the directory's count; Send stays disabled until there's a message; the preview shows "Hi Farhan Pillai…" with `{eventTitle}` left as typed; sending shows the toast, disables the textarea and replaces the button with the confirmation; no filters gives 34 recipients with the explicit everyone label; an impossible filter set shows "No recipients" and a disabled Send. No console errors.


---

**`recruiter/dashboard-widgets` implemented — "this week" now means this week.**
Why: the Phase 1 recruiter dashboard labeled a static top-5-by-trust-score list "Top performers this week" without ever filtering by date — a claim the data didn't back, found while writing the spec.
How applied: `getRecentTopPerformers` in `src/lib/talent-signals.ts` ranks only candidates whose most recent *completed* hackathon ended in the last 7 days; if nobody qualifies it returns the overall top 5 with `recent: false`, and the widget relabels itself "Top performers" with a one-line explanation instead of keeping a "this week" title over data that isn't. Entries now show the candidate's name (the old widget showed only a skill list, so a recruiter couldn't tell who anyone was) with a color-graded trust score, each linking to Candidate Detail, plus a link to the full directory. The saved-searches widget keeps its empty state — no flow to create a saved search exists anywhere in the product, so showing a count would imply a feature that can't be reached.
One real logic bug, caught by hand-checking against seeded dates before trusting it: the first version took each candidate's latest `pastHackathons` entry, but the seed records team placements at events that haven't ended yet, so "latest" was often a future date and disqualified everyone — the branch could never fire. Fixed by counting only hackathons whose `dates.end` has passed. With the reference date set one day after the most recent past event, the helper's five picks now match a hand-computed pool exactly; with today's seed data no event ended this week, so the demo correctly shows the fallback.
Verified in the browser: the title reads "Top performers" with the fallback explanation, five named performers render and click through to their detail pages, and saved searches shows its empty state. No console errors.


---

**`recruiter/judge-invitation` implemented — recruiters as judges, through the organizer's own scoring panel.**
Why: a cross-role touchpoint from `docs/Features.md` — a recruiter who judges an event sees the work up close, which is a stronger hiring signal than any listing. Kept deliberately thin: this change is only the invitation gate.
How applied: `src/pages/RecruiterJudgeInvitation.tsx` checks for an invitation matching the event and the demo recruiter, then renders `organizer/judging-leaderboard`'s shared `JudgingPanel` with `canPublish={false}` — the recruiter scores through the same controls and writes the same leaderboard, but publishing stays with the organizer. Three distinct states: invited (the panel, with an "Invited judge" badge and a line explaining who publishes), not invited (an explanation, no scoring controls, and links to any events this recruiter *is* invited to — otherwise there's no way to find them), and event not found. The entry point already existed: Event Detail offers recruiters "Judge this event" on live and judging events.
Schema addition: a `JudgeInvitation` type appended to `types.ts` and a seeded `judgeInvitations` array appended to `generate.ts` (auto-exported through the existing `export *`). No in-app way to create an invitation exists in the page inventory, so they're seeded: the demo recruiter is invited to the first event in judging, a second recruiter to the first live event. Derived from existing data with no `rng()` calls, so nothing else in the seed shifts. Another live/judging event stays un-invited for the demo recruiter, so the not-invited state is reachable through real navigation too.
Verified in the browser: following "Judge this event" from Fintech for Bharat's detail page lands on the scoring panel with three team inputs and no Publish button; a score entered as the recruiter shows up on the organizer's judging page for the same event (same store, client-side navigation); an un-invited judging event shows the not-invited message, no inputs, and a link to the invited event; an unknown id shows "Event not found". No console errors.
Observation for later, not built: nothing on the recruiter dashboard tells a recruiter they've been invited to judge — they find out only via Event Detail or this page. Surfacing invitations there would be a product call.


---

**Final two common pages: `company-firm-profile` built, `about-how-it-works` audited and corrected. All 43 changes now archived.**
Why: the last two changes in the inventory, implemented inline (no forks, no browser pass) per Mitul's instruction after the parallel-fork runs exhausted the session's usage limit twice.
How applied:
- `src/pages/CompanyProfile.tsx` at `/company/:id` renders exactly one body (recruiter company *or* investor firm, never mixed fields) and a not-found state for any id that's neither, including a participant's. Nothing linked to `/company/:id` before, so the recruiter and investor cards on the Profile page now link to it.
- About page audit found two drifts: the copy said "MLH" but the spec requires naming MLH's *Fellowship program* specifically (fixed), and the value-chain diagram's edges used reactflow's hard-coded gray stroke, which would be faint in dark mode (now a theme token).
- Browser verification for both is deferred to the end-of-build pass. Those tasks are left unchecked and marked "deferred" in their tasks.md, not falsely checked off.

---

**Fixed `isOnCompleteTeamForEvent` — the third time the global `currentTeamId` caused this bug class.**
Why: found by the organizer batch while building the roster page. The function still read the participant's single `currentTeamId` pointer, scoped by event. But that pointer is overwritten whenever the participant joins a team at any *other* event, so someone on a complete team at event X whose pointer now points at event Y read as "unteamed" at X. Measured: 5 of event-6's 15 registrants were misclassified. That made auto-grouping re-group people who already had a complete team, and made team-matching suggest them as candidates.
How applied: the function now checks `Team` records directly (`teams.some(t => t.eventId === eventId && t.status === "complete" && t.members includes the user)`), the same way the roster page already derives membership. Same signature, so every caller (team-matching, auto-grouping) is fixed at once. The underlying issue is that `ParticipantProfile.currentTeamId` can't represent membership across multiple events. It's now only safe as "the team to show on My Team," never as a membership check.

---

**Built the per-event organizer dashboard (`organizer/event-dashboard`). It was the last placeholder route.**
Why: `docs/Pages.md` lists it as Core, but when the inventory was split into changes, `organizer-dashboard-widgets` was scoped to the role widgets on `/dashboard`, so this page never got its own change. The organizer batch caught it. Four finished flows landed on its placeholder: Event Detail's "Manage event", plus the redirects after create, edit and auto-group confirm. Since the page was already specified in `docs/Page Specs - Organizer.md`, building it followed an existing product decision rather than making a new one, so it went ahead without a check-in.
How applied: `src/pages/OrganizerEventDashboard.tsx` is the hub for one event. It has a stat row (registered vs. capacity, teamed vs. unteamed, days until registration closes or "Registration closed", confirmed vs. interested sponsors) and links to every per-event tool. The post-event report link stays disabled, with its availability stated, until the event is `"past"`. Non-owners are redirected to the public event page, the same guard as the edit route.
**One deliberate deviation from the page spec:** it asked for a "registrations-over-time" chart, but nothing in the data model records when anyone registered, so any time series would be invented. The page charts the event's real composition instead (on a team, unteamed, open seats), consistent with the rule already applied twice in this log against displaying numbers nothing backs. Team counts come from this event's `Team` records, not `currentTeamId`. The old `/dashboard` organizer widget still draws an interpolated registrations ramp; that's flagged for the end-of-build bug sweep. With no placeholders left, the `stub()` helper and the `PagePlaceholder` component were deleted.

---

**"Upcoming" now means registration hasn't opened yet (Mitul's call: option B).**
Why: the data model separates `upcoming` from `registration-open`, but every seeded upcoming event already had registrants, which made the two statuses indistinguishable. Three options went to Mitul: (A) treat `upcoming` as "hasn't started" and accept the overlap, (B) make it mean "registration not open yet", or (C) drop it. He chose B.
How applied:
- **Seed data:** upcoming events' registration windows now open in the future (the status/date consistency pass checks `regOpen > now` instead of `start > now`), and their registrants are cleared in a pass at the very end of seeding, not by skipping the `pickN()` call, so every other rng-derived value is unchanged. Upcoming events never had teams, so nothing else referenced those registrants. The seeded incoming team invite now explicitly targets a registration-open event instead of whichever event happened to come first.
- **Event Detail's participant action** is gated by status. "Register" appears only on registration-open events. Upcoming events show a disabled "Registration opens <date>", and live/judging/past events show a disabled "Registration closed" (previously you could register for an event that had already ended). The header line reads "registration opens …" for upcoming events.
- **Knock-on fixes from empty upcoming events:**
  - Auto-grouping's empty state no longer claims "every registrant already has a complete team" when there are no registrants.
  - The event dashboard's pre-launch note says when registration opens instead of "share the event page".
  - The `/dashboard` organizer widget now features the organizer's first event that has registrants, not simply their first event (which is now an empty upcoming one).

---

**Recruiter dashboard now surfaces judging invitations (Mitul's call).**
Why: flagged by the recruiter batch. A recruiter invited to judge only found out from the event page or the judging route itself.
How applied: a "Judging invitations" card on the recruiter dashboard lists every event the demo recruiter is invited to judge (from the seeded `judgeInvitations`), with each event's status and a link straight to its judging view, plus an empty state when there are none.

---

**Critique, then a completion plan: Hyfe is a frontend-first real app, not a demo (Mitul's call).**
Why: With all 44 specs built, a full critique (`docs/critique/00–05`) judged every spec against what Hyfe is *supposed* to be. It found 10 P0s, about 150 P1s and about 200 P2/P3s. Most trace back to five root causes:
- identity hard-wired to one user
- no navigation
- mutable mock arrays and static search indexes
- no runtime notifications
- invented or mislabelled numbers

Visually, the app breaks the Style Guide's flat-layout, motion, skeleton, dark-mode and confetti rules.

Decisions, each one Mitul's:
- **Framing: "Build this like a real app … it's a frontend mock app, not a demo."** The mock replaces the backend, never the product behavior. Actions must reach their recipients, state persists across reloads, loading states are designed, and nothing says "demo only". `openspec/config.yaml`'s context and rules were updated to match. The demo-only shortcuts considered (a "view as" persona switcher, a guided tour) were rejected for the same reason: recruiters and investors are separate accounts, so switching is sign out, then "Continue as".
- **Identity:** one pinned, hand-written persona per role, rather than onboarding-created users or a persona picker. This keeps the cross-persona story stable.
- **Scope:** fix every gap against the existing docs, plus all UX, UI and quality work. Unbuilt Features.md items and critique-suggested features go to the new `docs/Feature Backlog.md`, not into scope. Mitul: "the mission is not adding these to scope, but having a massive list of possible solid features."
- **Process:** one OpenSpec change per wave, not per spec, which would be about 40 changes.
- **Verification** stays code-level (build, type-check, `openspec validate`, sweeps). Playwright is used only if something blocks, so the tasks rule in the config now says that instead of mandating a browser pass.

How applied: the plan runs in waves ordered by dependency:
- **0:** docs
- **1:** platform foundations (viewer identity, one data layer with persistence, a notifications emitter, shared rules and helpers, honest seed data)
- **2:** shell, navigation and design primitives
- **3:** common surfaces
- **4–7:** participant → organizer → recruiter → investor, in value-chain order
- **8:** quality sweep
- **9:** ship

Platform work comes first because every persona fix depends on it, and design primitives come before the persona rebuilds so each page is rebuilt once. Each wave asks Mitul at its listed product checkpoints before implementing them. `docs/critique/STATUS.md` maps each P0/P1 to its wave and is ticked as each one closes.

---

**Wave 1 shipped: platform foundations (`platform-foundations`).**

Why: the critique's root causes (identity fixed to one user, writes nobody could observe, static indexes, no notifications, invented numbers) sit under every page. Fixing them first means each persona page gets rebuilt once.

Decisions made with Mitul during this wave:
- **Team rule:** events carry `teamSize {min, max}`, default 2–5. A team is complete at `min` and can never exceed `max`.
- **Persistence:** on, with a schema version and Settings → Reset data.
- **"Registration closed":** added as a status between the deadline and kickoff.
- **The pinned student is a first-time organizer in a tier-3 city.** Asked what the student's organizer story should be, Mitul answered that there isn't a story: organizer mode exists so a student in a tier-3-or-below place, where hackathons don't happen, can take the initiative. So the student (Aarav Gupta, Aligarh) runs exactly one event, their first: Aligarh Hack Day 2026, with registration open, 15 registrants, a forming team and one sponsor's interest pending. Judging and the post-event report fill in as that event moves through its dates, since status now follows the clock. Their other seeded events moved to another organizer. As a participant, they're teamed at one open event, unteamed at another (with an incoming invite), and have a Finalist result at a past event.

How applied:
- **Data layer:** one persisted Zustand + immer store holds everything (`src/lib/db/`), with actions as the only write path. `immer` was added because about 40 nested updates read far more clearly as drafts.
- **Reads:** components read through `useData()` or `useViewer()`, and plain functions through `db()`. The mock-data module no longer exports arrays, so a stale read won't compile.
- **Notifications:** every cross-persona action that exists so far now notifies the other side in the same update. The list and the bell are filtered to the acting viewer.
- **Status and deadlines:** status is derived from the dates and re-derived every minute. A deadline notification is generated for registrants without a full team when registration closes within two days.
- **Trust:** the score uses a documented formula (GitHub 45 / LinkedIn 25 / history 30). Unconnected sources carry seeded values, so connecting one reveals real numbers. The legacy rng draw is kept, unused, so the rest of the seed doesn't shift.
- **Seed honesty:** submissions moved into the data with ten distinct project ideas instead of boilerplate, and registrations carry real timestamps. The organizer dashboard chart now plots those timestamps instead of an interpolated ramp.
- **Settings:** profile saves now write to the user.

Verification:
- `npm run build` and `oxlint` are clean.
- A Node run of the seed confirmed each persona's state, that no team exceeds its maximum, and that every registration has a timestamp.
- Code sweep: no hard-coded viewer ids, no `currentTeamId`, no module-level search indexes, no direct array writes left.

As planned, there was no browser pass.

---

**Wave 2 shipped: shell, navigation and design system (`shell-navigation-design-system`).**

Why: the critique's biggest UX finding was that no role had navigation. Finished pages (Inbox, Create Event, Templates, the event feed, History) were unreachable, any role could open any other role's pages, and the Style Guide's motion layer (transitions, skeletons, press states, dark mode) was missing.

Decisions with Mitul:
- **Shell:** a left sidebar on desktop and a bottom bar on mobile. Mitul asked for the bottom bar. It shows the role's first four destinations; the rest sit under "More".
- **Theme:** follows the system by default, with a toggle.
- **Public sponsor report:** the shared report is a public, no-login link with aggregate figures only.
- **Organizer event tools: tabs under an event header, not nested in the sidebar.** Mitul leaned toward nesting and asked why tabs were recommended, then left the call to me. Tabs keep the event's identity and a switcher visible on every tool page, and work the same on a phone, where a bottom bar can't hold seven nested tools. The sidebar stays org-level: Home, My events, Templates, Playbook, Inbox.

How applied:
- **Navigation:** `src/lib/nav.ts` defines each role's destinations. Inbox and My team carry "waiting on you" badges.
- **Guards:**
  - `RequireRole` gates `/participant`, `/organizer`, `/recruiter` and `/investor`.
  - `OrganizerEventLayout` frames every `/organizer/events/:id/*` page (owner guard, header, switcher, tabs).
  - The new `/organizer/events` lists the organizer's events, with sponsor replies due.
- **Role-neutral routes:** submissions moved to `/projects/:id` (old links redirect). The post-event report body is now one component, rendered for the organizer and at the public `/events/:id/report`.
- **Command palette:** a Radix dialog opened by ⌘K or the header Search button, with role-aware destinations.
- **Design primitives** (`src/components/app/`): PageHeader (which also names the browser tab), Section, StatBlock, EmptyState, StatusBadge, PageSkeleton, ConfirmDialog, and `celebrate()`, which skips confetti under reduced motion.
- **Motion and tokens:**
  - Route changes fade in, or don't move under reduced motion.
  - The first visit to each route shows a skeleton through the `useResource` seam.
  - Hash links scroll to their target.
  - `--success`/`--warning` tokens replace the raw amber on the tracking disclosure.
- **Labels:** raw status enums are replaced with labels. "View leaderboard" appears only once a leaderboard exists.

Persona pages adopt the new primitives in their own waves (3–7). Verified with `npm run build` and `oxlint`, both clean.

---

**Waves 3–8 shipped: every critique P0/P1 closed.**

Each wave is an archived OpenSpec change (common-completion, participant-completion, organizer-completion, recruiter-completion, investor-completion, quality-pass), with its spec deltas synced into `openspec/specs/` (46 specs, all validating). `docs/critique/STATUS.md` maps every finding to the code that closed it.

Decisions made with Mitul along the way:
- **Judging is optional, and Hyfe doesn't decide how events are scored.** Mitul: "it's up to the organizers and judges". The organizer gets a team progress tracker on the Teams tab: each team's timeline from formation through members joining, the team card, the project, and judges' scores. Scoring is a tool: each judge gives an overall 0–100 by default, or the four-part rubric (innovation, execution, impact, presentation, each 1–10) when the organizer switches it on. Judges score separately and the leaderboard averages them, so no judge overwrites another (the old single-score model had last-writer-wins).
- **Declined sponsorship interest** stays on the investor's record as Declined, with a notification. It used to be deleted silently.
- **Interviews:** the recruiter proposes up to three times; the candidate picks one in their inbox, or declines. The recruiter can withdraw until it's scheduled.
- **Investor discovery** excludes events that are already running.

Notable calls made inside those decisions, worth knowing for the case study:
- **One report model** (`src/lib/report.ts`) feeds the organizer's report, the public sponsor link and the investor's ROI page, so the three can't disagree. Its numbers are derived from what happened on Hyfe: registrants, the share from tier-3+ cities, teams, projects shipped, talent leads (finalists or better). The seeded impression counts can't be derived, so they're shown only as "estimated (organizer-reported, not measured by Hyfe)", per the config rule that every number is derived or labelled.
- **The playbook became part of the product,** not just text: its timeline and the Community/Growth/Anchor ladder are the defaults for a new event, and steps Hyfe can detect complete themselves.
- **Auto-grouping never leaves a team of one:** an undersized remainder is folded into groups with room.
- **Mass messages are delivered:** one inbox message per recipient with `{name}` filled in. The old "Demo only — nothing was delivered" note is gone, per the real-app framing.
- **Bundle:** pages load per route, and the shell's animation moved to CSS. The main chunk went from 1.3 MB to 480 kB (150 kB gzipped). Four unused dependencies were removed.

Moved to `docs/Feature Backlog.md` rather than built (Mitul's scope rule):
- saved searches with alerts
- candidate notes and stages
- single-candidate messaging
- roster CSV export and check-in
- broadcast targeting and scheduling
- organizer credibility scoring
- following events
- the cross-event leaderboard
- the deal-flow view
- the team workspace

Verification throughout was code-level (build, lint, spec validation, Node seed checks). No browser pass was run, per Mitul's instruction. A final browser pass before shipping is his call.

---

**UX restructure: packaging features per user type (plan: `docs/UX Restructure Plan.md`).**

Why: Mitul, after the completion waves: "everything is good but scattered, UX is not yet strong." Each feature was its own destination. One event's participant journey spanned six pages, the organizer had eight equal tabs, a recruiter saw the same people in four lists, and an investor's single deal spanned four URLs. The Inbox was a table, not a chat. Mitul's seed idea was "feature batteries or packs" for organizers.

The plan, grounded in UX laws:
- **Hick's and Miller's laws:** five or fewer nav items, tools chunked into packs.
- **Common region and proximity:** one primary object per persona, with everything about it in one place.
- **Jakob's law:** chat, an applicant-tracking-style pipeline, a deal room.
- **Goal-gradient:** a journey stepper on every workspace.
- **Progressive disclosure:** locked and optional packs.
- **Peak-end rule:** a designed finish to each journey.

The primary objects:

| Persona | Primary object |
|---|---|
| Participant | event space |
| Organizer | event workspace with packs (Setup, People, Communication, Sponsors, Judging & results, Wrap-up) |
| Recruiter | pipeline board, with stages derived from existing data |
| Investor | deal room |

The Inbox becomes two-pane chat, with requests as actionable cards.

Decisions (Mitul, all recommended options):
- Two-way chat.
- Team space (lite) pulled into scope from the Feature Backlog.
- Core packs always on, Judging opt-in, Sponsors hideable, Wrap-up unlocking after the event.
- Nav renames: Me, Pipeline, Deals.

Build order R1–R7, one OpenSpec change each.

---

**Product Plan v2 approved, plus a UI/UX upgrade pass first.**

The plan (`docs/Product Plan v2.md`) folds in ChatGPT's critique (`ChatGPT.md`) and Mitul's 523-feature backlog, triaged in `docs/Feature Triage.csv`. All five recommendations were approved:
- "Sponsorships" as the investor label.
- Plain headings instead of the word "packs" in the UI.
- Before and after usability sessions run by Mitul.
- One grounded AI feature after P7.
- A local git repo, with the baseline tagged `v1-baseline`.

Mitul's process instruction: before implementing the plan, do a rigorous UI/UX upgrade pass, with browser testing (Playwright, headed and headless) allowed for that pass. Then write the plan as many small, easy-to-implement specs, and implement them code-only.

---

**P1: Conversations (p1-01 … p1-16).**

The Inbox is now a two-way chat. Every connection between two people is one thread, with any requests showing up as cards inside it.

- **Requests stay as their own records.** Interviews, sponsorships, team invites and judge invites keep their entities, and each now carries a `history` of state changes. Cards read the live record, so an old card always shows the current state, and only the person the request is waiting on gets the buttons.
- **One thread per pair and context.** For example, a recruiter has a single thread with each candidate. Interview requests and mass messages both land there.
- **Team invites keep a status** (pending, accepted, declined) instead of being deleted.
  - "Expired" is derived, not stored. An invite expires once the sender's team is full, the event has started, or the invitee has already joined a team.
  - Accepting one invite therefore expires the others for that event without anyone writing to them.
- **Read state is a marker per user per thread.** "Mark as unread" moves the marker back. The nav badge counts threads that are unread or waiting on the viewer.
- **The bell stays light.** Messages create at most one bell item per thread until it's read, and every request notification deep-links to its thread.
- **Block and report.** Blocking stops messages and new requests in both directions. A report is recorded for review; the mocked app has no moderation backend.
- **Starting a thread.** "Message" buttons are on the roster row, on the candidate's actions, and on the sponsorship page ("Ask the organizer").
- **Withdraw interest (P6) came in early.** Investors can withdraw unanswered interest from the sponsorship card.

---

**P2: Today (p2-01 … p2-06).**

Home is now **Today** at `/today`, and `/dashboard` redirects there. The page has three parts:
1. **Needs you:** items waiting on this person right now, newest first, each linking to where it's resolved. The first item gets the button.
2. **Since your last visit:** recent activity.
3. **The role's standing context:** the former dashboard widgets.

- **Derived, never stored.** Items come from the same records as the Inbox and the event pages (`src/lib/today.ts`), so an item disappears the moment it's resolved anywhere. When nothing is pending the page says "You're all caught up". There's no manufactured urgency.
- **Requests are split by hat.** Aarav is one student in two modes. Interview requests and team invites go to his participant Today; sponsorship interest goes to his organizer Today. His conversations are split the same way.
- **Last visit** is remembered per browser, per role and per person. A first visit treats the last day as new.
- **Spending milestones now record when they were reached** (`reachedAt`), so "released since your last visit" is honest. Milestones that were already reached in the seed carry no date and are never shown as new.

---

**P3: Organizer event workspace (p3-01 … p3-12).**

The eight event tabs are now a workspace.
- **Layout.** The header carries a one-line status ("Registration is open — closes in 5 days"). The Overview leads with **Needs your attention**, then **Event tools**, then the numbers.
- **Tool groups, under plain headings** (no "packs" in the UI, per Mitul). Each tile shows a one-line status.
  - **Setup:** event details plus which optional tools the event uses.
  - **People:** Roster and Teams.
  - **Communication:** Updates and Templates.
  - **Sponsorships**
  - **Judging**
  - **Wrap-up**

  Groups with two pages show a second row of links.
- **URLs follow the groups:** `/setup`, `/people`, `/people/teams`, `/communication`, `/communication/templates`, `/sponsorships`, `/judging`, `/wrap-up`. Every old tab URL redirects and keeps its query string, so `?template=` still works.
- **Judging is opt-in** (Mitul: an optional add-on). It's off for new events, and on in the seed wherever it's already in use: scores, a judging-stage event, or judge invitations.
  - Switching it either way explains what happens first.
  - Off hides scoring, results, the recruiter's judging page and judging items on Today, but keeps every score.
- **Sponsorships can be hidden** ("Seeking sponsors" in Setup). A hidden event drops out of investor discovery and refuses new interest. Nothing is deleted.
- **Wrap-up** shows a lock until the event ends (judging or past).
- **Templates** moved into each event's Communication tools; Templates left the global nav. `/organizer/templates` opens the newest event's templates, or the standalone library if there's no event yet.
- **Single event.** With exactly one event, Events opens its workspace directly, and the workspace header offers "New event". The nav item is renamed **Events**.
- **Team health.** People pages flag teams below the minimum size, and registrants without a full team in the last three days of registration. The same flags lead the Overview's attention list.
- **Creation wizard:** Basics → Timeline → Teams & capacity → Sponsorship, each step validating only its own fields. Then **Review**:
  - a readiness checklist with required items per step, each with a Fix button;
  - recommended extras: own cover, prizes, sponsor needs;
  - a preview of the public page from the unsaved values.

  Editing an event still shows every section on one page.

---

**P4a: Participant event journey (p4-01 … p4-16).**

Each event a participant is in now has one page, `/participant/events/:id`. It replaces My team, the event feed and the project hand-off.

**The page:**
- **Header:** milestones (Registered · Team · Building · Submitted · Results, each Done / Now / Later / Not used / Skipped) and **one next action**.
- **Sections:** Team, Project, Updates (the team's own items first), Results, and a finish block once it's over: share the project, plus next events for you.
- **My events** (`/participant/events`) lists them upcoming first, each with its milestone and next action.
- **Nav:** Today · Discover · My events · Inbox (Me comes in P4b).
- **Redirects:** `/participant/my-team?eventId=` goes to `#team`, and `/participant/events/:id/feed` goes to `#updates`.

**Team space (lite, from the backlog per R2):**
- Skill coverage against the theme's key skills, with up to three registrants who fill a gap, each with an Invite button.
- A checklist with owners and due dates. New teams start with five common steps; seeded teams have as many done as their event's stage implies.
- Up to five pinned links, with URL validation.
- An external chat link (WhatsApp, Discord or other).
- A group thread: the same conversation model as the Inbox, kept in step with membership.

**Leaving and cancelling:**
- **Leave team** works while teams can form, with a confirmation. The last member leaving dissolves the team; anyone remaining is told and loses no data.
- **Cancel registration** works only while registration is open, and only once you're off any team. Your pending team invites there are withdrawn.

**Projects: draft → submitted → published.**
- **The deadline is the event's end.** There's no separate submission deadline field, so the countdown runs to the event's end.
- **Submitting** needs a name, a description of at least 40 characters, and a working demo link. A repo and tech tags are recommended. Submitting timestamps the project, and the team can keep editing until the deadline.
- **Visibility:** a submitted project is visible to the team, the organizer and accepted judges. Judges now see submitted projects (before, they only saw published ones).
- ⚑ **Going public (my call, flagged for Mitul).** Publishing results makes every submitted project public. After the deadline, a team can also publish its own: this covers events without judging.
- **Seed honesty.** Seeded projects now follow the event's stage: none before kickoff, drafts while live, submitted during judging, published once past. Before, every complete team had a "published" project, even for events that hadn't started.

---

**P4b: Me (p4b-01 … p4b-06).**

The participant's profile, trust score and history are now one page, **Me** (`/me`), in four parts.
- **Identity:** what you say about yourself. It has a completeness meter whose suggestions never block anything.
- **Verification:** what connected sources confirm, kept apart from identity. Each source says what it verifies and when it was connected (`connectedAt`).
- **Track record:** what you've done on Hyfe.
- **Visibility:** who can find and contact you.

**Navigation and redirects:**
- History and Trust score left the nav; their URLs redirect to `#track-record` and `#verification`.
- A participant's `/profile/me` opens Me.
- Participant nav: **Today · Discover · My events · Inbox · Me**, the plan's five.

**Visibility controls:**
- **Recruiters can find me** controls whether you appear in the talent directory.
- **Open to contact** controls recruiter messages, interview requests and mass messages. The candidate's actions show "Not open to contact". Teammates and organizers can always reach you.
- Both default to on: discovery is the point of the platform.

**Preview as a recruiter** shows exactly the public profile body Profile renders, the same shared component.

**Safety tips** cover meeting teammates, never sharing OTPs or payments, writing agreements down, and report/block. They're dismissible on the event journey while teams form, and always shown on Me.

---

**P5: Recruiter pipeline (p5-01 … p5-09).**

Shortlist and Interviews are now one **Pipeline** (`/recruiter/pipeline`). Recruiter nav: Today · Talent · Pipeline · Inbox. The old URLs redirect: Shortlist opens the list view.

- **Stages are derived, not dragged.** Shortlisted → Contacted → Interview requested → Scheduled → Closed. Each comes from records that already exist: the shortlist, a plain message in the candidate thread, the interview request and its history. A board can never disagree with the Inbox.
  - Only **Closed** is recorded, together with an outcome: Moved forward, Hired, Not now or Not a fit. It can be reopened.
  - The only new data is `pipeline[recruiter][candidate] = { addedAt, outcome?, closedAt? }`. It gives the shortlist a date, so stage history has one.
- **Board or list.** The list sorts by name, stage, trust or last activity, and keeps the old shortlist's selection, side-by-side compare and "Message selected".
- **Upcoming interviews** are listed by date at the top.
- **Candidate drawer** (`?candidate=`) in both Talent and Pipeline. It shows the record, the stage history with dates, outcome/close, and every action, so the list stays where you were. The drawer parameter is kept out of Talent's filter state, so opening one doesn't reset paging.
- **Consent.** Talent shows only discoverable people and marks "Not open to contact". Contact actions disappear for those people, and the data layer refuses them too: interview requests, mass messages, and recruiter messages in a candidate thread.

---

**P6: Investor sponsorship room (p6-01 … p6-12).**

Packages, tracking and the ROI report are now one **room per event**, `/investor/sponsorships/:eventId`.

**The room:**
- **Milestones:** Exploring · Interest sent · Confirmed · Spending · Report.
- **Status line:** shows what's happening now, with Withdraw interest or Mark completed where they apply.
- **Sections:**
  - **Packages**, with the organizer's track record: past events and builders registered.
  - **The organizer conversation**, embedded. It's the same thread as the Inbox; "Start a conversation" creates it in place.
  - **Spending**, once confirmed. The disclosure is unchanged, and released milestones now show their dates.
  - **Impact report.**
  - **Activity:** interest, switches, the organizer's decisions, money released, completion — all dated.

**Sponsorships list.** It replaces Portfolio, and the nav is now Today · Discover · Sponsorships · Inbox. It has four groups:
1. Active
2. Waiting on the organizer
3. Completed
4. Not going ahead (declined or withdrawn)

Committed and pending money are still never added together.

**Report regrouped, for every audience.** The organizer report, the public sponsor link and the room all use the same component, now grouped into **Reach / Engagement / Talent discovery / Outcomes**.
- A **"How these are measured"** note defines each number.
- It flags what's an estimate (logo impressions are organizer-reported) and what isn't measured (attendance isn't check-ins; hiring outcomes aren't tracked).

**Completing a sponsorship** records `completedAt` and keeps the status `confirmed`. Completion is a close-out, not a different commitment.

**Redirects.** The old URLs go to the room: tiers → the room, tracking → `#spend`, ROI → `#report`, Portfolio → the list.

---

**P7: Quality and evidence (p7-01 … p7-05).** Product Plan v2 is implemented.

- **Error boundaries.** A page that fails to render shows "Something went wrong on this page" inside the shell, which stays usable, with Try again and Go to Today. The event workspace keeps its header. Unknown URLs get a real "This page doesn't exist" page instead of the router's default screen.
- **Keyboard.**
  - Every hand-built radio group (theme, role, update type, skill match, mode, interview slots) now supports arrow keys, Home and End, like native radios.
  - The Inbox filters are toggle buttons rather than tabs that had no tab panels.
  - The code sweep found no click handlers on non-interactive elements. Focus rings are global.
- **Announcements.**
  - Result counts on Search, Discover and the Inbox list are announced politely.
  - Chat message lists are `role="log"`, so new messages are read out.
  - The Talent, Roster and Discover counts were already live.
- **Content.** The four rules are written up in `docs/Content Guide.md`: plain, specific, action-first, honest. The sweep fixed the remaining dead ends: two "Event not found" states with no way out, and a bare "No participant profile".
- **Case study.** The README now has an evidence section covering the critique, the UI/UX audit before/after, the structural before/after per persona, and a usability table. The retest rows are marked *pending* until Mitul runs the sessions; they are not filled with guesses.
