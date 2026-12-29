# Stage A pilot readiness — owner review required

This is an operational checklist, not a release claim. The current deployment is a restricted beta. Disposable independent-account test runs establish technical feasibility, not actual customer adoption or external Google OAuth qualification for each identity.

| Gate | Required evidence | Current state |
|---|---|---|
| Identity | Four Google sign-in entries checked on independent actual identities, correct callback destination; no self-grants | Owner's own sign-in confirmed; all four provider redirects verified; remaining independent external identity qualification open |
| Organizer | Named human operator, independently approved organizer, no self-approval | Disposable real-Auth exercise passes; live initial operator bootstrap verified Dec 29; independent organizer pending |
| Event | Owner creates an actual event with confirmed schedule, capacity, responsible organizer and safe participant invitation | No live event created |
| Participation | Eligible consenting actual participants register, form team, communicate and submit before deadlines | Independent disposable Auth workflow qualified |
| Outcomes | Owner reviews complete evidence and publishes an accurate report; registrations clearly distinguished from attendance | Both synthetic judged and nonjudged paths qualified; owner review required |
| Safety | Named incident contact, operator queue and appeal/recovery drill, no emergency-response claims | Technical workflow qualified in isolated stack; human staffing unconfirmed |
| Privacy | Owner-reviewed privacy/terms, controller/contact identity, retention and account deletion handling, external processors | Public draft notices are not a complete policy; owner review open |
| Recovery | Rehearsed exact backup/recovery, migration rollback plan, no changes to real identity grants | Repeated disposable restoration + guarded hosted schema-only promotion |
| Accessibility | Desktop/mobile meaningful tasks, keyboard navigation, native focus, assistive technology and reduced motion | Browser automated checks and mobile snapshots; human screen reader review open |
| Decision | Record actual participant/organizer experience, measured friction and owner acceptance | Not performed; initial pilot explicitly deferred |
| Stage B | Only start recruiter/sponsor relationship activation after actual Stage A acceptance | Held |

A public event directory alone is not a pilot. The intended pilot is a small invited organizer/participant cohort executing one legitimate event. Record time to register, time to form team, completion and abandonment, support friction and report trust. Do not infer attendance, hiring or financial outcomes.

The beta information screens describe current observable product behavior and link to private support, while explicitly leaving full policy/terms and retention decisions for owner review. They are not presented as legal approval.

Pre-pilot structural comparison exposed old hosted registration and conversation participant uniqueness plus two stale sponsor policies. 041 was applied with exact semantic parity (284 constraints, 187 indexes, 116 policies) and preserved existing records; no live event/relationship data created or deleted. Structural parity is now an explicit prerequisite for every hosted migration, alongside data/identity/RLS preservation.

## Founder walkthrough and real pilot

The owner can use the [Admin test workspace](https://hyfe.mitul-kumar.workers.dev/app/admin/preview) to exercise all four current role interfaces using one operator account. PR #14 passed the independent local Auth browser journey and was deployed at `164dbde`. Simulated interactions are isolated and do not satisfy the real pilot gate.

For the actual Stage A pilot: independently approve one eligible organizer; agree on event dates, audience, safety contact and policy/retention review; invite a small consenting cohort; record registration, team formation, draft/submission, support and outcome timestamps. The authorized organizer publishes an exact outcome snapshot and the operator records any incidents and recovery. Record failures and abandonment rather than only successful sessions. At the end, compare registration-to-team and team-to-submission conversion, median completion times, support requests and report discrepancies. No attendance or hiring inference. Record an explicit owner decision on Stage A acceptance before activating Stage B.

Event schedules use the organizer's explicitly selected named timezone, with local wall-clock input normalized to exact UTC instants. The public event detail, discovery, dashboard, workspace milestones and project deadlines agree on the event timezone and clock offset. Invalid dates and ambiguous/nonexistent daylight-saving times are rejected rather than silently shifted. Existing UTC input callers remain compatible; no hosted records are rewritten. Current organizer team coverage and project states use the existing scoped operations summary, not inferred attendance, distinct historical conversion or adoption metrics.
