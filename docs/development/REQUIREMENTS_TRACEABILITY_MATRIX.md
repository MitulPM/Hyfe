# Hyfe acceptance ledger — original blueprint

The original master blueprint (SHA-256 `cb45e127d72090b35098447458cc18015804908412c4cebced39523a67eb234d`) and its matching launch pack remain authoritative. The expanded planning ledger supplies work packages and references; it does not supersede the original acceptance cases.

## Evidence legend

- **Local real-Auth**: exact Worker build and local Supabase Auth/PostgREST/Postgres with independent synthetic browser accounts. No Google OAuth, actual customer or hosted migration.
- **Database replay**: exact migrations in disposable PGlite using an explicit auth.uid shim, including negative rules. Not an installed/hosted user journey.
- **Partial**: some specified cases have proof, but the complete case remains open.
- **Held**: required workflow or evidence is not complete. Stage B follows the Stage A actual-pilot gate.

Evidence: [Recovery and expanded role/task qualification, dfe8a02](https://github.com/MitulPM/Hyfe/actions/runs/52472824661) (real eight-account journey, restored data and RLS checks); [Full local journey and team edges, b6ce008](https://github.com/MitulPM/Hyfe/actions/runs/52470273770) (16.2s, keyboard + axe, 4 synthetic actual app screenshots); [Judged outcomes and safety, 4c00b04](https://github.com/MitulPM/Hyfe/actions/runs/52469557919) (all four checks passed; two accepted judges, immutable correction versions, contextual block/unblock, four actual synthetic screenshots); [Earlier integrated local Auth, a59754d](https://github.com/MitulPM/Hyfe/actions/runs/52463217431) (all steps passed, including private support and response); [Stage A journey, 61fa9aa](https://github.com/MitulPM/Hyfe/actions/runs/52461271721), [team conversation journey, 3069de5](https://github.com/MitulPM/Hyfe/actions/runs/52461801212), `tests/database/identity-modes.mjs` (001–029), `tests/e2e/stage-a-isolated.spec.ts`. Consult [reconciliation](BLUEPRINT_RECONCILIATION.md) for later runs and deviations. The following is the explicit minimum business-rule subset from blueprint §08, not the entire project requirements or a completion percentage.

| ID | Original minimum rule | Evidence obtained | Remaining acceptance | Status |
|---|---|---|---|---|
| Q08-01 | Approved participant capabilities; malicious role PATCH cannot self-grant privileged roles | DB identity/forged verify and direct grant denial; real student/organizer/operator browser approval | Hosted four-entry OAuth; broaden malicious role/JWT cases and owner-controlled bootstrap | Partial |
| Q08-02 | Unapproved organizer cannot publish, valid owner can publish, unrelated organizer cannot edit | DB direct write/publish/delete deny, stale versions, revoked owner denial; real organizer draft and publish | Second independent approved organizer cross-event mutation; hosted upgrade | Partial |
| Q08-03 | Public cannot discover drafts/cancelled events or private roster | RLS and actual local anonymous draft/cancel/roster denial; ordinary public discovery after publication | Actual local direct anonymous draft/cancel/roster denial passed; hosted qualification remains | Partial |
| Q08-04 | Duplicate registration, closed event/capacity denial, owner cannot register own event | DB replay/window/cancellation/role checks; actual concurrent signed-in last-seat race admits exactly one | Ordinary cancellation after explicit departure passed; rejoin and hosted RLS qualification remain | Partial |
| Q08-05 | Same-event eligible invitation, exactly one membership, competing accept cannot overfill/duplicate | DB eligible workflow; ordinary two-account mobile invite/accept and persisted roster; competing acceptance produced exactly one active membership | Actual local competing accepts and supersession/transition history passed; additional capacity/expiry and hosted cases remain | Partial |
| Q08-06 | Outsider cannot read/edit private tasks/submission; deadlines and required data enforced | DB submission transition/revision and outsider deny; ordinary project submission | Minimum team-size rejection and actual task outsider denial/assignee authority/replay passed; remaining deadline/missing URL edges and hosted verification | Partial |
| Q08-07 | Accepted judge only, full rubric at 10000 bps, explicit publication; optional unjudged path | Both ordinary nonjudged and two-judge paths passed locally; 10000 bps, competitor/incomplete-publication refusal, weighted mean 82.00 and correction 85.00 | Hosted qualification, more multi-project/tie and revoked-judge negative cases | Partial |
| Q08-08 | Honest report counts, no inferred attendance, explicit denominators | Actual nonjudged report with 2 registrations, 1 team, 1 submitted project; participant sees report and attendance caveat | Judged public projection now locally verified; remaining full denominator/metric evidence and legitimate event pilot | Partial |
| Q08-09 | Hidden candidate absent; visibility distinct from contact; withdrawal takes effect | PR #19 actual isolated approved recruiter, exact public judged evidence, distinct visibility/contact and immediate withdrawal from discovery; own cancellation history retained | Hosted schema promotion and consented actual pilot; nonjudged review capability is the next isolated candidate | Local verified; hosted held |
| Q08-10 | Candidate accepts exact UTC interval; cancellation/history, duplicate/stale requests correct | PR #19 actual isolated recruiter proposal, scoped notification, candidate exact UTC acceptance and retained cancellation; database replay/stale/actor denial | Hosted schema promotion, consented actual pilot and broader scheduling usability | Local verified; hosted held |
| Q08-11 | Sponsor interest/accept with no payment or automatic ledger; non-owner denial | PR #19 actual isolated organizer package, sponsor interest, owner acceptance with zero automatic spend, scoped room and report, organizer-reported INR ledger; outsider denied | Hosted schema promotion, consented actual pilot; public package visibility and deliverables are next isolated candidate | Local verified; hosted held |
| Q08-12 | Nonparticipant denied conversations, blocks stop new requests, scoped notifications, read marks independent | Actual local team message across two accounts and outsider deny; update scoped to participant; DB exact replay and marker target guards | Ordinary block/unblock passed; remaining ended-team edges and unread state qualification | Partial |
| Q08-13 | Anonymous / invalid JWT / cross-role / cross-event denied without disclosure | DB actor scope and several unauthorized writes; actual outsider and unapproved actor checks | Bad JWT, unauthorized role writes, actual recruiter/sponsor private access denial and independent second organizer denial passed locally; hosted verification remains | Partial |
| Q08-14 | Idempotent critical writes, changed body conflicts and no duplicate side effects | DB role request, registration, update, support/message receipts; actual last place race | Full critical transition replay suite browser + concurrent API; support UI receipt proof separately | Partial |
| Q08-15 | Immutable versioned result publication; correction creates new version | DB and actual local unjudged plus judged immutable v1/v2 correction, exact source receipts, public safe projection | Hosted recovery/history and multi-project cases | Partial |

## Four golden journeys (blueprint §08)

| Journey | Local proof | Production acceptance |
|---|---|---|
| A — Team invite | Actual organizer approval, draft/publish, registration, invitation, acceptance, durable active membership and subsequent project submission; conversation and outsider denial | Open: hosted OAuth/operational and actual pilot; local race, supersession, task authority and voluntary departure verified |
| B — Judging/reporting | Nonjudged and complete two-judge weighted result and correction both pass, with public report | Open: hosted run, multi-project, tie and further negative cases |
| C — Recruiter interview | PR #19 actual isolated distinct Auth accounts passed consented discovery, shortlist, exact proposal, independent response, notification and withdrawal | Hosted schema and actual Stage A acceptance before opening recruitment; synthetic Admin Lab available |
| D — Sponsor interest | PR #19 actual isolated distinct Auth accounts passed package, interest, owner acceptance, scoped coordination, reported spend and published aggregate report | Hosted schema and actual Stage A acceptance before opening sponsorship; synthetic Admin Lab available |

## Next implementation boundaries

1. Preserve the qualified nonjudged organizer–participant journey, including the landing and application performance baseline.
2. Preserve the locally qualified judged path; expand multi-project/tie, revoked judge and correction coverage. Never aggregate incomplete legacy rows as zero or publish a rank from unsupported evidence.
3. Operational safety: retain verified private support response, implement block/unblock and moderation/recovery, exact source-linked evidence and native accessibility.
4. Hosted schema/history inventory, backup and restore rehearsal, all four Google OAuth entry paths, real permission matrix, then owner-authorized actual event pilot.
5. Only then enable recruitment and sponsorship with consent and independent approval; no marketplace or inferred hiring/attendance/sponsor revenue.

No historical/user data deletion, production migration, new live operator grant, merge, deployment or pilot is implied by this ledger.

### Stage A follow-up evidence
- PR #4 qualified report evidence, independent operator restriction/restore, privacy withdrawal and appeal, last-member archive and native recovery. Hosted migration 035 preserved existing data and no permissions were expanded.
- Candidate 036 replaces client timestamps with atomic immutable recipient acknowledgments; discovery and notification pagination preserve actual filters and role context. Qualification pending.
- PR #5 complete local discovery/inbox qualification and guarded hosted 036. Cross-recipient receipt denial and immutable server clocks now explicitly verified; 22-record paginated search/inbox exercised through actual browser.
- Next cockpit candidate selects nearest eligible event deadline, scopes membership and active project to exact event/team, displays real milestone times, and extends independent judging to three submitted projects, exact ties and revocation history. Acceptance remains pending combined verification.

### Organizer operations candidate
- Shared event navigation and exact current operational metrics, owner-only paged people/name/status/unteamed filters, and scoped team/project lists. Do not infer attendance or widen profile access. Event context persists across real organizer routes.
- Stable receipt forms replace route-remounted keyed forms in organizer updates, support, team tasks and messages; the originating form resets only after its own new receipt. Failed or unrelated revalidation retains drafts. Discovery duplicate-search regression is verified in PR #7 including live search.
- Migration 037 and whole-workflow qualification pending; do not count this candidate as hosted acceptance until verified.

### Participant collaboration candidate
Blueprint §02 team invitations specify recipient-only decisions, owner/inviter withdrawal, deadline/eligibility expiry, exact retry and supersession. This candidate preserves the legacy revoked status as withdrawal, adds exact revision-bound commands and effective status history, renders expired records without pretending they are actionable, and exposes ordinary task assignment. Cancellation retains historical project, message and team records; withdrawal remains available where authorized. Real verification and hosted promotion pending.

### Exact attention and retained history
Combined participant increment links a notification to its scoped invitation, specific published update or submitted project, exposes exact immutable revision contents without raw JSON, and sends deduplicated cancellation notifications transactionally to active registrants and assigned judges. Previously registered participants can read their cancelled event without restoring it to public discovery. Invalid, unrelated or no-longer-accessible contexts expose no additional records. Browser and hosted qualification remain pending.

### Conversation navigation and attention refresh
040 candidate: current-member-only message history with stable cursor, scoped latest-message summaries, monotonic explicit read receipts, read-only cancellation state, paused refresh for dirty forms/offline/hidden documents. Native browser quantity, scope and retained draft qualification pending.

PR #9, final head `d86908b`, all four checks passed ([actual native qualification](https://github.com/MitulPM/Hyfe/actions/runs/52489116249)): 45.2-second independent-account browser journey, exact restored 57 application/Auth tables, 134 unit tests, 39 migrations. Real disposable workflow proved invitation recipient/creator scope, ordinary assigned tasks, deadline expiry, exact notification targets, retained project versions and cancellation delivery. Hosted 038 and 039 applied using separately encrypted preflight snapshots and transactional data/identity/RLS guards. Still not a real event pilot or external OAuth qualification.

### Outcome export and pilot operation
Candidate: version-bound public/owner-only report downloads include actual stored counts, adjudicated results and methodology, preserve correction versions, and neutralize spreadsheet formulas. Owner-only historical exports do not expose inaccessible evidence. No invented attendance or rank. Pilot readiness checklist records outstanding live identity, staffing, policy and cohort verification rather than marking technical exercises as actual user adoption.

Account summary is a bounded, explicit self-only export, not a substitute for legal data portability or a complete archive. It omits credentials, other identities, raw platform records and operator reasons; support accepts additional privacy/data requests. Ordinary owner report downloads and personal summary must be verified using actual independent account resources.

PR #10 final `ea677d4` qualified [native communications](https://github.com/MitulPM/Hyfe/actions/runs/52490115043) (35.7s), stable older-page cursor and monotonic read markers, actual received update on focus without navigation, preserved draft and independent-account denials. 40 exact migrations, 134 unit tests, four green checks and exact 57-table isolated restore. Guarded hosted migration 040 applied. The pilot gate remains open.

### Product-wide interaction and accessibility
Candidate includes compact single-target conversation rows with accessible descriptions, role context preserved on shared links, date-labelled invitation status, current event section kept visible and role access text faithful to identity kind. An expanded ordinary populated browser suite checks WCAG-tagged axe, viewport overflow, keyboard command dialog focus restoration and a mobile composer. Passing automation cannot replace human assistive-technology or actual pilot verification.

Rejoin and project-draft negative cases are added to the same ordinary browser journey: explicit cancellation retains old registration before a new enrollment; incomplete description/link cannot submit, saved revision becomes eligible, cancelled project edits denied. The draft form has exact team scope, meaningful labels and allowed HTTP(S) links.

PR #11 exact `1e32799` all four checks passed ([native browser and restore](https://github.com/MitulPM/Hyfe/actions/runs/52491185596), 46.0s). Actual browser download checks verified own account summary and no unrelated identity, explicit privacy request, nonjudged CSV matching real counts, public judged correction history/JSON and owner-only export denial. 136 unit tests and exact isolated restore passed. Production promotion has no schema change.

PR #12 `b698b66`: four checks passed ([ordinary integrated browser qualification](https://github.com/MitulPM/Hyfe/actions/runs/52492123980), 50.4s, 137 unit tests, exact isolated restore). Eight populated accessibility surfaces passed WCAG-tagged automated checks and width tests; native keyboard focus restored, 375px composer and 768px roster verified; actual cancel/rejoin, invalid draft submit and blocked cancellation edits passed. The hosted-only legacy global registration constraint still needs parity correction before the ordinary live rejoin path can be called production-qualified. See [hosted schema parity](HOSTED_SCHEMA_PARITY.md).

PR #19 merge `3ba438d` passed all five PR workflows and verified restoration of 68 application tables plus auth users. Cloudflare code deployment verified; hosted migration inventory still ends at 041. This is not hosted relationship activation, customer adoption, or completion of all research/planning rows.
