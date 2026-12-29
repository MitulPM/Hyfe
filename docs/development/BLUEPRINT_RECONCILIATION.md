# Hyfe 2.0 — original blueprint reconciliation

This ledger supersedes any earlier blanket completion statement in project progress notes. The supplied master blueprint and launch pack are the acceptance baseline. The 14 substantive master sections match the corresponding pack files exactly. The design/performance baseline is main `0608e511`; the approved landing sculpture, motion and route-scoped design tokens remain unchanged by this batch.

## Implementation order

| Blueprint phase | Current disposition | Acceptance remaining |
|---|---|---|
| P0 foundation | Existing React Router / Cloudflare / Supabase stack; exact fresh migration replay added | Staging credentials, production migration inventory, rollback and security review |
| P1 identity/privacy | Four entry destinations; three identity kinds; one OAuth session; adult attestation and durable privilege requests; server/database restrictions and audited operator-only grant/deny/revoke queue | Hosted OAuth with distinct accounts, actual owner-authorized operator review and policy verification; production migration approval |
| P2 event lifecycle | Event draft creation/edit, publication validation, transactional registration/cancellation, registration and submission dates, corrected canonical routes and scoped organizer roster | Concurrent multi-connection hosted capacity verification, ordinary owner/participant transition qualification; legacy-event schedule remediation |
| P3 teams/submissions | Transactional team create/invite/accept/roster and task flow, with adult/student eligibility enforced even on legacy RPCs; ordinary project detail, version-bound save/submit/withdraw, deadline and scoped read guards | Installed two-account UI workflow, draft creation history, all team request transitions and race testing |
| P4 communications | Participant inbox/conversation/notification building blocks; event owner/participant updates and transactional in-app delivery | Conversation/notification deep links and read markers, broader rate limits and actual authenticated delivery qualification |
| P5 judging/reports | Existing scoped judging; ordinary non-judged immutable outcome snapshots with real counts and no attendance/ranking claim | Assigned judge restrictions, weighted scoring, completeness, immutable publication and report denominators |
| P6 operational readiness | Existing RLS and private defaults; exact disposable replay and unit/browser checks | Moderation, abuse, backup/recovery, operator support, cross-account and pilot checklist |
| P7 recruiter | Dedicated entry and profile, approval request; obsolete jobs/direct scheduling disabled | After Stage A gate: eligible consented project directory, shortlist, explicit interview proposal and candidate response; withdrawal and audit |
| P8 sponsor | Dedicated entry and profile, approval request; obsolete booth/lead/ROI mutations disabled | After Stage A gate: organizer packages, explicit sponsor interest, response, conversation, reported spend and evidence-backed reports |
| P9 release | Existing deployed visual prototype remains available | Approved migration, staging qualification, owner launch authorization. No public release readiness claim |

## Authority and release boundary

The four experiences are not four independent identity stores. Students can use participant and approved organizer modes; recruiters and sponsors request approval independently. A judge assignment is event-scoped. A route or browser preference never authorizes a role. New accounts self-attest age 18+; no identity/age verification claim. Existing roles and records are retained, not automatically expanded. Legacy job/booth/lead/ROI contracts are retired without deleting historical data.

Migrations 018–025 change real permissions, onboarding and event registration. Existing published events with unknown schedules remain closed to new registrations; no dates are invented. This candidate must be reviewed in an isolated database before production; apply no production migration, new privileged grants, pilot or release without owner approval. Historical syntax fixes enable exact clean migration replay; do not rerun old migrations on an existing database. Local PGlite has the PostgreSQL UUID extension and a synthetic auth.uid shim; this is not hosted Supabase or actual OAuth acceptance. Unit and browser component fixtures do not substitute for a distinct-account installed workflow.

## Next stage A gate

Exercise approved organizer: draft → publish → event discovery → eligible student's registration → team creation/invitation/acceptance → submission → update → assigned judging if enabled → outcome report. Reject outsider, unapproved role and revoked consent. Verify each mutation, status and error on mobile as well as desktop; preserve honest metric labels and explicit unknowns.

## Stage A morning execution checkpoint
- First isolated CI run [52460686161](https://github.com/MitulPM/Hyfe/actions/runs/52460686161) at `00f1123` started real disposable Supabase Auth/PostgREST/Postgres on loopback; the built Worker used only the local publishable key. Five separate local Auth sessions passed adult confirmation, organizer request and independent operator browser approval. The next browser step stopped on a strict Playwright locator matching both the form textarea and the page meta description. This is a test-harness failure, not a completed event journey. No hosted OAuth or production migration exercised.
- Candidate migrations 026–027 add version-bound event transition authority and deny direct browser update/delete/publication and obsolete professional relationship reads. Existing records and private self-profile access remain; no production migration or privilege action. Replay tests explicitly deny raw mutation, stale revision, revoked role request replay, and retired relationship reads.
- Re-run the isolated journey against the hardened candidate. Static checks and PGlite evidence remain distinct from actual local Auth/PostgREST/browser acceptance.
