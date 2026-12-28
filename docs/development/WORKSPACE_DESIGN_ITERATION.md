# Workspace design iteration

Baseline: deployed `2722963`. Scope: ordinary UI; authentication, role checks, SQL policies, mutation contracts and approved landing remain unchanged. Browser at `/app` redirected to sign-in; no hosted account session was available. Populated UI evaluation uses explicitly synthetic local data, not a claim of hosted workflow acceptance.

## 20 planning passes

Each pass changes the preceding proposal, not merely its vocabulary.

| Pass | Review finding → revised direction |
|---|---|
| 01 | Current paper dashboard feels disconnected from the landing → share carbon/acid-lime identity. |
| 02 | A cinematic marketing hero repeated daily would impede work → quiet matte surfaces, only one dimensional focal illustration. |
| 03 | Global dark overrides would risk the approved landing → scope all new tokens to workspace, public discovery and sign-in. |
| 04 | A flat sidebar mixes frequent and occasional tasks → group primary work, communication, and role tools. |
| 05 | Hiding all role tools makes discoverability worse → retain explicit organizer/judge access and gate only already-granted specialized roles. |
| 06 | Oversized navigation crowds 13-inch screens → compact controls with full hit targets and sticky header. |
| 07 | Navigation must support keyboard-first work → use existing Radix dialog for command navigation, with focus restoration and Escape. |
| 08 | Drawer overlay without containment lets focus escape → same tested dialog primitive on phones; desktop sidebar remains static. |
| 09 | Generic greeting wastes the first screen → primary next action based on actual registration or organizer work. |
| 10 | Event summary alone obscures handoff → show short event journey with real links, explain locked steps via absence rather than fake progress. |
| 11 | Three decorative KPI cards imply analytics not collected → compact linked operational figures, unknown explicitly distinguished. |
| 12 | Duplicated action cards waste attention → put queues and event list on one continuous surface. |
| 13 | Empty state must earn its space → contextual single next action, no invented event. |
| 14 | Unknown/error states must differ from empty → preserve failed source flags and show actionable recovery. |
| 15 | Discovery is a task, not a second marketing page → compact filter rail and browsable result list; public detail remains useful. |
| 16 | Form pages need hierarchy → consistent input/label/surface semantics and status text, focus treatment, no native control replacement. |
| 17 | Account and privacy should reveal consequences → separate identity, editable profile, consent, permissions; preserve explicit save boundary. |
| 18 | Notification list exposes resource IDs and false accepted/pending badges → human status and resource category; only route to known safe destinations. |
| 19 | Mobile should recompose, not shrink → single column, full-width section controls, no clipped event title, keyboard drawer/command focus. |
| 20 | Visual polish without integration evidence is insufficient → build and test real components with isolated synthetic fixture, browser snapshots and existing hosted permissions; disclose all unqualified journeys. |

Design: **Carbon / Signal**. Charcoal base, restrained acid-lime as a signal (not wallpaper), thin separators, typography-led task layouts, controlled transitions respecting reduced motion. Taste skill principles: start inside the task, pair controls with effects, sample data labelled, one action per state. OpenUI is a generative model renderer, not an appearance library; no model traffic or new API key is needed for ordinary UI.

## Implementation/review register


The following 30 targeted implementation/source-review passes track concrete changes and defects found as the revised design was built. They are not 30 independent browser usability studies. Browser evidence is tracked separately.

| Pass | Implementation and reviewed correction |
|---|---|
| 01 | Scoped Carbon / Signal semantic tokens to the product; reviewed landing selectors remain untouched. |
| 02 | Reorganized chrome into task, inbox and event operations groups; removed redundant notification destination in footer. |
| 03 | Compact nav rows, active edge, account identity hierarchy, long names clipped only in identity control. |
| 04 | Replaced mobile bespoke menu with Radix focus-contained drawer and explicit close. |
| 05 | Added page-finding dialog only over authorized destination links. Reviewed no unsupported global sponsor ROI route. |
| 06 | Improved key handling: Ctrl/Cmd+K, actual first input focus, Escape/return focus and Enter for one filtered match. |
| 07 | Added visible pending navigation state; disabled motion under reduced motion preference. |
| 08 | Dashboard uses real active event/organizer draft as primary next move; excludes cancelled and ended registrations. |
| 09 | Created quiet original signal-network illustration with no third-party asset or simulated live activity. |
| 10 | Replaced repetitive metric cards with linked strip. Corrected unread count to exact count and list-bound 50+ labels. |
| 11 | Split overview into event work and attention. Promoted existing team workspace rather than start-over action. |
| 12 | Distinguished empty/error/source unavailable states. No missing data represented as known zero. |
| 13 | Reworked discovery as compact operational filter surface; reset controls on applied URL change. |
| 14 | Reworked public event detail into schedule/story and registration sidebar with sign-in CTA. |
| 15 | Differentiated owner's event, registered, ended and failed-registration-query states; cancellation requires explicit confirmation. |
| 16 | Event workspace now shows existing team membership with registered context, owner operations, scoped results and details. |
| 17 | Adapted workspace role operations on narrow devices; remove static navigation rather than squeezing layout. |
| 18 | Account settings use visual separation, explicit saved confirmation, pending saves and server-state consent resync. |
| 19 | Notifications become ordinary All/Unread queue, human statuses, no raw resource IDs, actual mark-read action. |
| 20 | Invitations become actionable response rows; preserve idempotency key and action contract, visible error state. |
| 21 | Messages become scannable conversation links with no fake “start conversation” capability. |
| 22 | Conversation detail gets labeled composer, readable sender row, return navigation and pending status. |
| 23 | Shared empty/error surfaces and status labels harmonized across all legacy role routes. |
| 24 | Linked unique visible form labels to fields across organizer, team, project, recruiter, sponsor and judge forms; scoring controls use per-criterion IDs. |
| 25 | Native format selector, multiline event/project description, consistent control height and mobile grid reflow. |
| 26 | Corrected dead recruiter pipeline/booth links and unknown stage/price display; removed claims of unsupported capture action. |
| 27 | Preserved event scope on rubric, sponsor-tier and participant submission creation; server-derived event identity and existing owner checks. |
| 28 | Scoped sponsor discovery/registration links to published event and active sponsor role. |
| 29 | Rebuilt ordinary sign-in entry without modifying OAuth destination; split editorial composition, single Google action, small-screen treatment. |
| 30 | Added realistic isolated fixture routes for empty/populated/error/long-name/organizer/multi-role states, real control tests, cross-browser visual captures, accessibility scan and production build review. |

### Verification boundary

- The signed-in component router exists only under `tests/fixtures/workspace`; the production route manifest is unchanged. Test fixture actions return a refusal and cannot call hosted services. Vite fixture uses an isolated environment directory. Synthetic names and metrics are explicitly labelled.
- Local fixture bundle compiled; 106 unit tests passed on initial candidate. Production TypeScript/build and browser CI must qualify the final exact revision.
- Local Chromium executable was absent; the cloud browser could not reach the isolated loopback server. The browser workflow runs actual Chromium/Firefox in GitHub Actions and uploads evidence. No hosted role grants or real database migrations were applied, no live signed-in account was accessible for this review.
- Existing backend gaps (including hosted migration 016/017 confirmation, full judging/criteria flow, and consent-backed recruiting workflow) are not claimed solved by visual change. ProductBrain is unaffected.

### First browser review and repair

PR #1, initial commit `eb647e7`: CI passed all 12 workspace browser scenarios in Chromium and Firefox (20.6 seconds), including real keyboard search, mobile navigation, role state, consent control gates, errors, responsive discovery and desktop axe checks. I inspected the actual synthetic desktop, phone and event renders. The old white hamburger on the dark mobile chrome was the clearest visual defect. The next revision fixes it, compacts sidebar vertical rhythm, makes the secondary discover action quieter, removes the redundant label from the signal composition, gives the event date an unambiguous reading format and adds a browser CSS regression for the corrected mobile control.
