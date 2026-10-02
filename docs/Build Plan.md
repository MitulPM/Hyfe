# Build Plan

Phased build order — each phase is a small, reviewable, shippable increment (per the working-style discipline in [CLAUDE.md](../CLAUDE.md)), not a big-bang build. Log any decision made mid-build in [Decision Log](./Decision%20Log.md). Cross-reference [Pages](./Pages.md) for the full page list and priority tags, [Features](./Features.md) for what each page contains, and [Tech Stack](./Tech%20Stack.md) for what implements each piece.

## Phase 0 — Foundation

- Vite + React + TypeScript scaffold, Tailwind v4 configured with the color/type tokens from [Style Guide](./Style%20Guide.md)
- `shadcn` init, base component set generated (button, input, card, dialog, tabs, dropdown, badge)
- React Router skeleton with nested layouts (one shell layout per role)
- Mock-data structure: static TS/JSON modules for events, student profiles, organizations, recruiters, investors, teams — realistic seed data covering all four personas, sized to make the platform feel populated (aim for enough events/profiles that filters and feeds don't look empty)
- Base dashboard shell layout (nav + content area), shared across all roles

**Ships when:** app boots, routes resolve, one shared shell renders with placeholder content per role, mock data is loadable.

## Phase 1 — Common shell + Landing

- Landing/marketing page — 4-way pitch + underserved-cities mission (`lenis`, `split-type`, `magicui-cli` hero)
- About / how it works page (`reactflow` value-chain diagram)
- Role entry ("continue as...") screen
- Onboarding / profile setup (role-specific fields)
- Home/dashboard shell — role-aware widgets, shared skeleton
- Profile page pattern (own + public view) — one template, role-aware fields
- Search/discovery page shell (`fuse.js`)
- Notifications center, inbox/connection requests, settings — can be thin in this pass, filled in as each role's flows need them

**Ships when:** a user can land, pick a role, onboard, and land in a populated dashboard shell that already looks like a real product, even before role-specific hero flows exist.

## Phase 2 — Participant flow

- Event feed (personalized, ranked by location/skill)
- Team matching / suggested teammates (mock AI-weighted complementary-role scoring — client-side rule-based function over seed data)
- My team page (current team, pending invites, organizer-shared **"YOUR GROUP"** card)
- Event broadcast feed viewer (reads organizer's text/template/doc/photo/group/timer items)
- Trust score / verification page (mock "Connect GitHub/LinkedIn" → canned score breakdown, `chroma-js` for the score gradient)
- Hackathon history/timeline, submission/showcase page

**Ships when:** the participant hero flow (find event → get matched → see your team → track score) runs end to end.

## Phase 3 — Organizer flow

- Create/manage event
- Organizer dashboard (`recharts` for registrations/capacity stats)
- Broadcast feed composer — typed items: text, templated message (`{placeholder}` substitution), doc/photo attachment, group card, timer widget
- Auto-grouping control — bulk-trigger the Phase 2 matching engine across the unmatched pool, review before posting
- Sponsor/investor matching page (list needs, browse interested parties)
- Investor signup landing page, reachable via shareable QR (`qrcode.react`) — auto-fills signup, drops into that event's investment page
- Message template library, participant roster, judging/leaderboard, post-event report, first-time organizer playbook

**Ships when:** an organizer can create an event, auto-group its participants, broadcast to them, and generate a working investor QR/link end to end.

## Phase 4 — Recruiter flow

- Talent directory — filterable by location/skill/role/trust score (`fuse.js`), explicitly cross-event (not scoped to one organizer's events)
- Candidate detail page
- Interview requests / 1:1 fast-track action
- Shortlist, mass-message composer, judge invitation view, company profile page

**Ships when:** a recruiter can filter the full cross-event talent pool and fast-track a candidate to interview.

## Phase 5 — Investor / Sponsor flow

- Event discovery/browse, with the underserved-region filter
- Sponsorship tier/package detail
- Investment tracking dashboard (`recharts` — spend ledger, milestone visualization; frontend concept only, see [Decision Log](./Decision%20Log.md))
- ROI/visibility report, portfolio view, investor/company profile page

**Ships when:** an investor can discover an event, see what sponsorship buys, and land on a working (mocked) investment-tracking view.

## Phase 6 — Cross-cutting polish pass

- Full motion pass: route transitions, hover/press states, skeleton loading states everywhere a list/card loads mock data (`motion`, `@formkit/auto-animate`)
- Confetti moments wired to the specific events called out in [Style Guide](./Style%20Guide.md) — not sprinkled everywhere
- Responsive/mobile check across all four role shells
- Full QA pass against [Pages](./Pages.md) and [Features](./Features.md) — confirm every **Core** item actually works end to end; **Secondary** items get cut here if time is short, not earlier

**Ships when:** the whole demo feels like one coherent, polished product, not four stitched-together flows.

## Phase 7 — Case study & ship

- Deploy static build to Cloudflare Pages
- Write the README/case-study: problem, mission, key product decisions (pull directly from [Decision Log](./Decision%20Log.md)), what was learned/traded off
- Update `03-projects-and-coursework.md` in the Career Profile to reflect shipped status

**Ships when:** this is genuinely referenceable as finished portfolio evidence, per [CLAUDE.md](../CLAUDE.md)'s definition of done.
