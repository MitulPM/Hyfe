# Hyfe 2.0 — original blueprint reconciliation

This ledger supersedes any earlier blanket completion statement in project progress notes. The supplied master blueprint and launch pack are the acceptance baseline. The 14 substantive master sections match the corresponding pack files exactly. The design/performance baseline is main `0608e511`; the approved landing sculpture, motion and route-scoped design tokens remain unchanged by this batch.

## Implementation order

| Blueprint phase | Current disposition | Acceptance remaining |
|---|---|---|
| P0 foundation | Existing React Router / Cloudflare / Supabase stack; exact fresh migration replay added | Staging credentials, production migration inventory, rollback and security review |
| P1 identity/privacy | Four entry destinations; three identity kinds; one OAuth session; adult attestation and durable privilege requests; server and database restrictions | Hosted OAuth with distinct accounts, operator approval/revoke workflow and policy verification; production migration approval |
| P2 event lifecycle | Existing event creation, publication, registration, cancellation; corrected route parameters and organizer workspace | Registration windows, capacity concurrency and all owner/participant transitions; hosted two-account verification |
| P3 teams/submissions | Existing transactional team create/invite/accept/roster and task flow; participant workspace | Validate complete submission version/withdrawal, deadlines, scope and replay in ordinary browser |
| P4 communications | Existing participant inbox/conversation/notification building blocks | Owner event updates, explicit recipient authorization, delivery/read state, rate limits |
| P5 judging/reports | Existing scoped judging and reports; not stage acceptance | Assigned judge restrictions, weighted scoring, completeness, immutable publication and report denominators |
| P6 operational readiness | Existing RLS and private defaults; exact disposable replay and unit/browser checks | Moderation, abuse, backup/recovery, operator support, cross-account and pilot checklist |
| P7 recruiter | Dedicated entry and profile, approval request; obsolete jobs/direct scheduling disabled | After Stage A gate: eligible consented project directory, shortlist, explicit interview proposal and candidate response; withdrawal and audit |
| P8 sponsor | Dedicated entry and profile, approval request; obsolete booth/lead/ROI mutations disabled | After Stage A gate: organizer packages, explicit sponsor interest, response, conversation, reported spend and evidence-backed reports |
| P9 release | Existing deployed visual prototype remains available | Approved migration, staging qualification, owner launch authorization. No public release readiness claim |

## Authority and release boundary

The four experiences are not four independent identity stores. Students can use participant and approved organizer modes; recruiters and sponsors request approval independently. A judge assignment is event-scoped. A route or browser preference never authorizes a role. New accounts self-attest age 18+; no identity/age verification claim. Existing roles and records are retained, not automatically expanded. Legacy job/booth/lead/ROI contracts are retired without deleting historical data.

Migration 018 changes real permissions and onboarding. This candidate must be reviewed in an isolated database before production; apply no production migration, new privileged grants, pilot or release without owner approval. Historical syntax fixes enable exact clean migration replay; do not rerun old migrations on an existing database. Local PGlite has the PostgreSQL UUID extension and a synthetic auth.uid shim; this is not hosted Supabase or actual OAuth acceptance. Unit and browser component fixtures do not substitute for a distinct-account installed workflow.

## Next stage A gate

Exercise approved organizer: draft → publish → event discovery → eligible student's registration → team creation/invitation/acceptance → submission → update → assigned judging if enabled → outcome report. Reject outsider, unapproved role and revoked consent. Verify each mutation, status and error on mobile as well as desktop; preserve honest metric labels and explicit unknowns.
