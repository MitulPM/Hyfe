# Master Implementation Plan — HYFE 2.0

Complete product development lifecycle plan: phases P0–P9, milestones, vertical slices, tasks, acceptance criteria, dependency graph, critical path, and Unified MCP skill integration.

Sources of truth: AGENTS.md, GOALS.md, PLANS.md, docs/01–12, DECISION_LOG.md, UNIFIED_MCP_SKILL_REGISTRY.md

---

## Phase Overview & Dependency Graph

```
P0 Foundation
  → P1 Identity & Privacy (auth, profiles, roles, consent, RLS base)
    → P2 Events (draft/publish, discovery, registration)
      → P3 Teams & Invites (team creation, invites, accept/decline, tasks)
        → P4 Submissions & Communications (draft/submit, announcements, inbox)
          → P5 Judging & Reports (rubric, judges, scoring, publication, report)
            → P6 Pilot Readiness (moderation, rate limits, audit, backup/export, accessibility, staging)
              → [REAL EVENT PILOT — human approval gate]
                → P7 Recruiter (consent directory, shortlist, interview proposals)
                  → P8 Sponsorship (packages, interests, rooms, spend ledger)
                    → P9 Beta Hardening (perf, observability, release docs, review)
                      → [MULTI-ROLE PUBLIC BETA — human approval gate]
```

## Phase P0 — Foundation (6–12 hours)

**Objective:** Repo scaffold, design tokens, dev/test/build scripts, Supabase local setup, decision log.

### Milestone P0.1 — Repository scaffold
- Scaffold React Router v8 Framework Mode on Cloudflare Workers via `npm create cloudflare@latest`
- TypeScript strict, pnpm, Tailwind v4, shadcn/Radix, Zod, React Hook Form
- Commit lockfile; `.env.example` (names only, no secrets)
- Minimal branded accessible landing page (`/`)
- Public routes: `/login`, `/privacy`, `/terms`, `/support`, `/events`, `/events/:slug`
- Skills to apply: `hyfe-vertical-slice` (scaffold trace), `engineering/wshobson-modern-javascript-patterns`, `engineering/wshobson-typescript-advanced-types`, `design/frontend-design`, `design/design-system`

### Milestone P0.2 — Tooling & CI
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` scripts
- GitHub CI workflow: format/lint/typecheck/tests/build
- Local Supabase workflow (CLI via Docker), migrations directory
- Skills to apply: `engineering/cloudflare-oxlint-config-migrate-oxlint-config`

### Milestone P0.3 — Decision log initialized
- `docs/DECISION_LOG.md` created with architecture, threat/permission model, initial migrations sign-off
- Gate A1: signed-off architecture, threat/permission model, initial migrations

**Exit criteria:** CI passes, Wrangler local starter works, secrets handled safely, no fabricated users/workflows.

---

## Phase P1 — Identity & Privacy (10–18 hours)

**Objective:** Google OAuth, sessions, profiles, roles, approval, consent/visibility, RLS base.

### Milestone P1.1 — Auth & profiles
- Supabase Auth Google OAuth; server-side session verification
- `profiles` table: id, display_name, identity_kind, headline
- `role_grants` table: user_id, role, approved_at, approved_by, revoked_at
- `privacy_settings`: talent_visible (default false), contact_consent (default false)
- `consent_events`: immutable consent history
- `user_blocks`: blocker/blocked
- RLS on all tables; default deny
- Skills: `hyfe-db-security` (RLS audit), `engineering/wshobson-sql-optimization-patterns`, `engineering/wshobson-python-code-style` (for any Python scripts), `design/better-accessibility` (form accessibility)

### Milestone P1.2 — Role approval & onboarding
- Role approval by operator only (manual audited SQL operation)
- Student participant default; organizer/recruiter/sponsor pending approval
- Onboarding flow: profile setup, privacy consent, role selection
- `/app/me`: profile/projects/visibility settings
- `/app/settings`: consent/profile/account
- Skills: `hyfe-vertical-slice`, `hyfe-db-security`, `hyfe-ux-review`

### Milestone P1.3 — Cross-account isolation tests
- Two independent accounts isolated; unauthorized writes denied by DB
- Negative: malicious role PATCH cannot grant organizer/recruiter/sponsor/admin
- Skills: `hyfe-db-security`

**Exit criteria:** Two independent accounts isolated; unauthorized writes denied by DB.

---

## Phase P2 — Events (12–20 hours)

**Objective:** Draft/publish/edit, indexed discovery, eligibility, registration/cancel.

### Milestone P2.1 — Event CRUD
- `events` table: owner_id, slug, title, summary, description, mode, city, venue, timezone, dates, capacity, team_min/max, published_at, cancelled_at, judging_enabled, version
- Organizer creates draft; edits draft; publishes (full validation)
- Public listing shows only published safe event summary
- Draft invisible; cancelled keeps audit record + participant notice
- Skills: `hyfe-vertical-slice`, `hyfe-db-security`, `design/frontend-design`, `design/better-layout`

### Milestone P2.2 — Registration
- `registrations` table: event_id, user_id, status, registered_at, cancelled_at
- Unique (event_id, user_id); student may not register own event
- Public event → Register; duplicate/closed/cancelled rejected
- Organizer roster reflects registration immediately
- Skills: `hyfe-vertical-slice`, `hyfe-db-security`, `engineering/ecc-change-impact`

### Milestone P2.3 — Public discovery
- `GET /api/v1/events?after=&limit=&city=&mode=` — published safe summary, cursor max 100
- Event detail: `/events/:slug` — public safe projection
- Skills: `engineering/wshobson-sql-optimization-patterns`, `design/ui-research`

**Exit criteria:** Approved organizer publishes; participant registers; roster coherent; duplicate prevented.

---

## Phase P3 — Teams & Invites (12–22 hours)

**Objective:** Team creation, invites, accept/decline, membership, task list.

### Milestone P3.1 — Teams
- `teams` table: event_id, name, created_by, created_at, archived_at
- `team_members` table: team_id, event_id, user_id, joined_at, left_at
- Partial unique index (event_id, user_id) WHERE left_at IS NULL
- One active team per participant/event
- Skills: `hyfe-vertical-slice`, `hyfe-db-security`, `engineering/ecc-change-impact`

### Milestone P3.2 — Invites (atomic transaction)
- `team_invites` table: event_id, team_id, inviter_id, invitee_id, status, version, created_at, decided_at
- `accept_team_invitation()` SQL RPC: locks team/invitation, validates, inserts, supersedes competing invites, creates request history + notification
- Idempotency key for invites
- Invite only same-event eligible registrants; recipient accepts/declines
- Skills: `hyfe-vertical-slice`, `hyfe-db-security` (critical — atomic multi-row), `hyfe-ux-review`

### Milestone P3.3 — Tasks
- `team_tasks` table: team_id, title, assignee_id, completed_at, created_at
- Assignee must belong to same active team
- Skills: `hyfe-vertical-slice`

**Exit criteria:** Exactly one active team per event; capacity and race tests pass.

---

## Phase P4 — Submissions & Communications (12–20 hours)

**Objective:** One team submission draft/submit, updates, inbox/notifications.

### Milestone P4.1 — Submissions
- `submissions` table: event_id, team_id, title, description, repo_url, demo_url, status draft/submitted, submitted_at, version
- Unique (event_id, team_id); submitted requires mandatory fields + deadline
- Deadline enforced server-side; version submitted artifact
- Skills: `hyfe-vertical-slice`, `hyfe-db-security`

### Milestone P4.2 — Announcements & notifications
- `event_announcements` table: event_id, owner_id, title, body, created_at
- `notifications` table: user_id, type, resource_type, resource_id, dedupe_key, created_at, read_at
- In-app notifications; fetch on navigation/focus; poll while active
- Skills: `hyfe-vertical-slice`, `hyfe-ux-review`

### Milestone P4.3 — Conversations/messages
- `conversations`, `conversation_participants`, `messages`, `read_markers` tables
- Participant-only access; rate limiting
- Skills: `hyfe-vertical-slice`, `hyfe-db-security`

**Exit criteria:** Deadline enforced; organizer sees submissions; team gets announcement.

---

## Phase P5 — Judging & Reports (14–26 hours)

**Objective:** Optional judging, judge invitation, rubric, score, publication, derived report.

### Milestone P5.1 — Judging
- `judge_invitations`, `rubric_criteria`, `judge_assessments`, `judge_criterion_scores` tables
- Rubric weights sum 10000 bps validated transactionally
- Judge must explicitly accept; accepted judge scores assigned event only
- Complete assessment required; incomplete scores not treated as zero
- Skills: `hyfe-vertical-slice`, `hyfe-db-security`, `engineering/trailofbits-property-based-testing` (score math)

### Milestone P5.2 — Results publication
- `result_publications`, `result_placements` tables
- Immutable versioned snapshot; publication by owner action only
- `submission_score = arithmetic_mean(completed_judge_totals)`
- No judging = valid report without rankings
- Skills: `hyfe-vertical-slice`, `hyfe-db-security`, `hyfe-ux-review`

### Milestone P5.3 — Reports
- `event_report_publications` table: event_id, version, published_by, published_at, payload jsonb, source_hash, methodology_version
- Audience-limited projections (public/sponsor/owner)
- Registration ≠ attendance; denominators displayed
- Skills: `hyfe-vertical-slice`, `hyfe-ux-review`, `design/better-writing`

**Exit criteria:** Published report matches source; without judging still works; no fabricated attendance/reach.

---

## Phase P6 — Pilot Readiness (12–24 hours)

**Objective:** Moderation path, rate limits, audit, backups/export, mobile/accessibility, staging + real deployment.

### Milestone P6.1 — Safety & moderation
- `moderation_reports`, `account_suspensions` tables
- Rate limits: registration, invites, messages, interview requests, sponsor interests, login abuse
- Block/report flow; operator response procedure
- Skills: `hyfe-db-security`, `hyfe-ux-review`

### Milestone P6.2 — Reliability
- Backup/export procedure with restore drill
- Migration apply/reset verification locally
- Rollback plan; feature disable switch for event publishing
- Skills: `hyfe-release-gate`

### Milestone P6.3 — Accessibility & mobile
- WCAG 2.2 AA: focus, headings, keyboard, 44px touch targets, labels, live regions
- Chrome mobile 375/390, tablet 768, desktop 1280/1440; dark/light; reduced motion
- axe automated checks + manual testing
- Skills: `hyfe-ux-review`, `design/better-accessibility`

**Exit criteria:** Security and cross-account E2E gates pass; owner completes pilot walkthrough.

---

## Phase P7 — Recruiter (12–22 hours)

**Objective:** Recruiter approval, consent-filtered directory, shortlist, interview proposal/response.

### Milestone P7.1 — Recruiter approval & directory
- `professional_profiles` table (self-reported, not verified)
- `shortlists` table: recruiter_id, candidate_id
- `GET /api/v1/talent` — filter `talent_visible`, blocks, publication evidence, safe projection
- Recruiter approval by operator
- Skills: `hyfe-vertical-slice`, `hyfe-db-security`, `hyfe-ux-review`

### Milestone P7.2 — Interview requests
- `interview_requests`, `interview_outcomes` tables
- Contact consent re-checked at command execution; proposed UTC interval; duplicate active rejected
- Candidate accepts/declines; recruiter proposes/cancels/completes
- Skills: `hyfe-vertical-slice`, `hyfe-db-security`

**Exit criteria:** Nonconsenting candidate invisible/uncontactable; two-account flow passes.

---

## Phase P8 — Sponsorship (12–22 hours)

**Objective:** Sponsor approval, packages, interests, conversation, reported ledger.

### Milestone P8.1 — Sponsor packages & interests
- `sponsorship_packages`, `sponsorship_interests` tables
- Interest does not create financial row; acceptance = willingness to coordinate only
- `spend_ledger_entries` table: organizer-reported, unverified
- Skills: `hyfe-vertical-slice`, `hyfe-db-security`, `hyfe-ux-review`

### Milestone P8.2 — Sponsor conversations & reports
- Sponsor message room; organizer sponsorship inbox
- Audience-limited report for sponsors
- Skills: `hyfe-vertical-slice`, `hyfe-ux-review`

**Exit criteria:** Two-account flow and access matrix pass; no payment implication.

---

## Phase P9 — Beta Hardening (12–20 hours)

**Objective:** Final UX, privacy, load/perf, observability, release docs, review.

### Milestone P9.1 — Performance & observability
- Cloudflare Workers CPU budget (10ms CPU/request); SSR route profiling
- Database indexes verified with EXPLAIN for key queries
- Structured logging; error rate monitoring
- Skills: `engineering/wshobson-sql-optimization-patterns`

### Milestone P9.2 — Release readiness
- `hyfe-release-gate` invocation: go/no-go evidence
- Privacy notice, consent labels, terms, report methodology, support channel
- Backup/restore proof; incident contact
- Skills: `hyfe-release-gate`

**Exit criteria:** All four actor flows verified with real accounts; no critical blockers.

---

## Acceptance Criteria Matrix (from docs/08_QUALITY.md)

| # | Rule | Phase | Verification |
|---|------|-------|--------------|
| 1 | Student account only has approved participant capabilities; role PATCH cannot grant elevated roles | P1 | Unit + integration test |
| 2 | Unapproved organizer cannot publish; owner can publish valid event | P2 | Integration test |
| 3 | Public cannot see draft/cancelled events or owner-only roster | P2 | Integration test |
| 4 | Registration duplicates don't increase counts; closed/capacity fail | P2 | Integration test |
| 5 | Invite same-event eligible registrants; exactly one active membership; concurrent accept safe | P3 | Integration + race test |
| 6 | Team outsider cannot read/edit tasks/submission; deadline + required field validation server-side | P3/P4 | Integration test |
| 7 | Unaccepted judge cannot score; full rubric required; weights sum 10000 bps; unpublished until owner action | P5 | Integration test |
| 8 | Report counts reconcile; no inferred attendance; denominators displayed | P5 | Integration test |
| 9 | Hidden candidate absent from recruiter directory; contact consent required for interview | P7 | Integration test |
| 10 | Interview accepted → scheduled UTC interval matches both sides; cancellation/history correct | P7 | Integration test |
| 11 | Sponsor interest → organizer sees → accepts → status updates; zero payment/ledger | P8 | Integration test |
| 12 | Conversations inaccessible to nonparticipant; blocks stop new requests; notifications recipient-scoped | P4/P7/P8 | Integration test |
| 13 | Anonymous/bad JWT/cross-role/cross-event API calls deny without leaking detail | P1–P8 | Direct HTTP negative tests |
| 14 | Idempotency on critical creates; same key/different body conflicts | P3–P8 | Integration test |
| 15 | Result publication immutable version; correction publishes new version | P5 | Integration test |

## Four Golden Cross-Role Journeys (from docs/08_QUALITY.md)

| Journey | Stage | Key Steps | Phase |
|---------|-------|-----------|-------|
| A — Team invite | A | Publish → register → create team → invite → accept → see membership | P2–P3 |
| B — Judging/reporting | A | Rubric → invite judge → accept → score → publish → view result/report | P5 |
| C — Recruiter interview | B | Opt-in → search → shortlist → propose → accept → same interval | P7 |
| D — Sponsor interest | B | Publish package → express interest → accept → room → terms caveat | P8 |

## Critical Path

P0 → P1 → P2 → P3 → P4 → P5 → P6 → [PILOT GATE] → P7 → P8 → P9 → [BETA GATE]

No parallel work on shared schema migrations, RLS policies, or auth adapter. Independent parallel work: UI screens, documentation, test fixtures (after interfaces frozen).

## Release Gates

| Gate | When | Requirement | Approver |
|------|------|-------------|----------|
| A1 | End of P0 | Architecture, threat/permission model, initial migrations signed off | Owner |
| A2 | End of P6 | Real organizer/participant accounts complete golden flows in staging | Owner |
| A3 | After A2 | External pilot organizer confirms real event; support contact; data handling notices; backup/export | Owner |
| B1 | End of P6/P7 | Stage A no critical incidents; usability blockers fixed | Owner |
| B2 | End of P8 | Opted-in participants; approved recruiter/sponsor partners; privacy/financial terminology reviewed | Owner |
| Public launch | End of P9 | Live deployment checks; incident response; accessibility/security passes; operational ownership | Owner |

## Integration Risks

| Risk | Mitigation | Phase |
|------|-----------|-------|
| Free Supabase pausing | Independent pg_dump/backup plan; restore drill | P6 |
| Workers CPU budget (10ms) | Profile SSR routes; avoid expensive server work | P9 |
| OAuth redirect allowlists | Configure per environment; real redirects only | P6 |
| RLS race conditions | SQL row locks + partial unique indexes | P3–P5 |
| Cross-event leakage | Test under multiple authenticated sessions | P1–P8 |

---

## Living Document Status

This plan is maintained continuously. Before implementing each feature/vertical slice, detailed feature-level planning and review is performed using relevant Unified MCP skills. Progress, blockers, and decisions are recorded in PROGRESS.md, BLOCKERS.md, BUG_REGISTRY.md, and DECISION_LOG.md.
