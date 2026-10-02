# Critique 03: Organizer (12 specs)

This critique judges each spec against what Hyfe is **supposed to be**: the open version of the MLH Fellowship mechanism, run by an independent, often first-time organizer in a tier-3/4/5 city. That organizer has to fill seats, form teams, keep people informed, land sponsors and prove value afterwards, all in one place. It does not judge the specs against what the code does today.

Severity: **P0** breaks the core loop or makes a feature unreachable. **P1** is a wrong result, a spec violation or a broken flow. **P2** is a UX or visual gap against the Style Guide. **P3** is polish.

---

## Persona-level verdict (organizer)

The organizer persona has the richest toolset in the app: a per-event hub, auto-grouping, a broadcast composer, a roster, judging, sponsor matching, a QR link, a report and a playbook. But the **information architecture hides most of it**:

- **P0: There's no organizer home that lists events.** The dashboard features a single event (the first one with registrants), and its card **doesn't link to the event dashboard**. The only path into `/organizer/events/:id` is the public Event Detail's "Manage event" action.
- **P0: Create Event is effectively unreachable.** The only link to `/organizer/events/new` appears when the organizer has *no* events, and the demo organizer always has some.
- **P0: The Template Library is unreachable.** Nothing in the app links to `/organizer/templates`, not the composer, the dashboard or a nav item.
- **P1: There's no event switcher.** An organizer with several events can't move between them inside the organizer area.
- **P1: Owner guards are inconsistent.** Only Edit and Event Dashboard check `organizerId`. The composer, auto-grouping, sponsors, roster, judging and report open for *any* event id, so an organizer can auto-group or judge someone else's event.
- **P1: Mutations aren't reactive.** Most organizer writes mutate module-level arrays (`teams`, `events`, `broadcastItems`, `messageTemplates`, `event.sponsors`) and force a re-render with local `version` counters. Other mounted views don't update, and the effect of an action can't be seen anywhere else until you navigate away. The investments, judging and playbook stores are the exceptions.
- **P2: The flat-layout rule is broken everywhere.** Every organizer page is a stack of `Card`s, and the tool grid has bordered tiles inside a Card (card-in-card). The Style Guide asks for minimal structure and maximal polish.
- **P2: There are no skeleton states or route transitions on any organizer page.**

---

## 1. organizer/create-manage-event

**Supposed to be:** a guided, confidence-building form. A first-time organizer publishes a credible event with a valid timeline, real sponsorship tiers and a theme that feeds matching. Editing pre-fills the form, and non-owners are bounced.

### Technical
- **P1:** `buildEvent` hard-codes `status: "registration-open"`. A future `regOpen` should give `"upcoming"` under Decision B, so a newly created event can take registrations before its own open date. (`OrganizerCreateEvent.tsx`)
- **P1:** Missing `start`, `end` and `regOpen` silently default to *now*, which publishes an event that starts the moment it's created.
- **P1:** There's no date-order validation (`regOpen < regDeadline < start < end`). Edit has the same gap: `OrganizerEditEvent.save` writes whatever dates it's given.
- **P1:** Edit also never recomputes `status` after the dates change. Moving the end date into the past leaves the event "registration-open" forever, so the report and the "past" logic never unlock.
- **P1:** Edit lets capacity drop below `registeredParticipantIds.length` without a warning.
- **P2:** `Object.assign(event!, …)` mutates the shared record without notifying anyone. The Event Detail, Dashboard and Fuse search index keep stale copies until remount (the search index never refreshes; see 00).
- **P2:** Theme is free text, so `theme-skill-map` can't map custom themes and the theme→skill gap features degrade without telling anyone. It should be a select (with "Other").
- **P2:** `addTier` silently does nothing when the name or price is empty. There's no feedback.
- **P3:** Deleting a tier that an investor already expressed interest in leaves orphaned `investment.tier` strings.

### User persona
- **P0:** Unreachable from the UI. See the persona verdict.
- **P1:** Errors are a string list at the top of the form. The spec says inline per field, and on a long form the organizer can't see which field failed. The toast says "Fix the highlighted fields", but nothing is highlighted.
- **P1:** No draft state. The spec frames this as create/manage, but the only action is publish. A first-time organizer can't save half a form.
- **P2:** No help text tying the form to the playbook. The timeline advice (open about 4 weeks out, close 5 days before) and the tier pricing advice (Community/Growth/Anchor) exist in `lib/playbook.ts` but don't pre-fill or hint the form.
- **P2:** The cover image is a URL text field. Hyfe should offer generated or pattern covers instead.

### Visual
- **P2:** Every form section is a separate Card, which makes for a heavy, boxed form. Use flat sections with headings and separators.
- **P2:** There's no preview of how the event will look on the public page.
- **P3:** The Save/Publish button is left-aligned at the bottom with no sticky action bar. On a long form, the action scrolls out of view.

### Quality
- **P2:** `Date.now()` ids. A cancel/unsaved-changes guard is missing.
- **P3:** Create and Edit share `EventForm`, but their save logic is duplicated (`buildEvent` vs the inline `Object.assign`). That makes it easy for the two to drift.

---

## 2. organizer/event-dashboard

**Supposed to be:** the single hub per event. At a glance: how full the event is, who still needs a team, sponsor status and what to do next. Every tool is one click away, with state-aware hints.

### Technical
- **P1:** The "Sponsors" stat counts every investment for the event, including ones that were declined and then re-expressed. Its hint (`sponsors.length - confirmed`) is accurate only because declines are deleted. That works by coincidence, not by design.
- **P2:** The deadline stat uses `regDeadline` only. For an upcoming event it reads "N days left" (to the deadline) even though registration hasn't opened. It should say "Opens in N days".
- **P2:** The status badge shows the raw enum (`registration-open`).
- **P3:** `teamedIds` counts only `complete` teams. Members of a forming team show as "unteamed", but the roster shows them as on a team. The two pages disagree.

### User persona
- **P1:** Not reachable from the organizer dashboard (see the verdict).
- **P1:** No "next best action". The spec intent is a hub, but every tool has equal weight. The page should surface: unteamed count → auto-group, pending sponsor interest → respond, round in progress → broadcast, event over → report.
- **P2:** Pending sponsor interest isn't actionable here. There's a number, but no link to the sponsors page with a count badge.
- **P2:** No recent broadcast activity, judging progress (N of M teams scored) or playbook progress for this event.

### Visual
- **P2:** Four stat Cards, then a chart Card, then a tools Card holding bordered tiles. That's card-in-card.
- **P2:** The composition bar chart uses `var(--border)` for "Open seats", which is nearly invisible in light mode. A single stacked horizontal bar would read better than three bars.
- **P3:** Tool tiles have only a border-color hover. There's no icon, press state or description.

### Quality
- **P3:** The disabled report tile is a `div` with opacity, so screen readers don't hear why it's disabled.

---

## 3. organizer/dashboard-widgets

**Supposed to be:** an organizer home: all of this organizer's events with status, a registration trend, sponsor interest needing a response, teams formed and a first-timer playbook nudge.

### Technical
- **P1:** `registrationRamp` invents a linear series (`registeredCount / 6 * (i+1)`) labelled with real dates. The event-dashboard spec explicitly rejected a time series because "any time series would be invented". The two organizer surfaces contradict each other, and this one is fabricated data presented as real.
- **P1:** `teamsFormed` counts every team for the event, including `forming` ones, under "Teams formed".
- **P2:** It features one event (the first with registrants). Other events are invisible.
- **P2:** The playbook callout depends on `isFirstTimeOrganizer = cityTier >= 3` for whichever organizer is `organizerProfiles[0]`. Whether the demo shows the playbook at all depends on the seed. Pin the demo organizer as a first-timer, since that's the headline persona.

### User persona
- **P0:** The event card title isn't a link to the event dashboard, and there's no "Manage" button.
- **P1:** The "Sponsor interest: N pending responses" widget isn't clickable.
- **P2:** There's no "Create another event" CTA when events exist, and no templates or playbook entry for non-first-timers.

### Visual
- **P2:** Stat cards with a 2xl number and a muted label are generic. The lime accent isn't used to draw the eye to the one number that needs action (pending interest).
- **P3:** The chart has no y-axis and no tooltip.

### Quality
- **P3:** `en-IN` date formatting is used here but `toLocaleDateString()` (no locale) on the event dashboard. Format dates the same way everywhere.

---

## 4. organizer/auto-grouping

**Supposed to be:** one click that turns the unteamed pool into balanced teams using the same scoring engine as participant matching. The organizer can review and adjust, confirm, and every new team is announced on the feed and notified.

### Technical
- **P1:** The greedy algorithm always fills to 3 and dumps the remainder into a last team of 1 or 2. A pool of 4 gives a 3 and a 1. The 1-person team is created with `status: "forming"`, so a participant is "auto-grouped" into a team of one. Remainders should be balanced (for example, 4 → 2+2) or merged into the previous team.
- **P1:** `confirm` sets the global `currentTeamId` on each member. That's the known bug class: it overwrites the participant's team at another event.
- **P1:** It doesn't re-check the pool at confirm time. If someone joined a team after "Run", they get double-teamed.
- **P1:** No notifications or invites-store updates for grouped participants. The "auto-grouped" moment never reaches the participant's inbox or My Team.
- **P2:** Team names cycle through 7 names (`Team Nimbus` … `Team Loop`). The eighth team repeats "Nimbus" and could collide with seeded names.
- **P2:** The `moveMember` select lists only the existing teams. There's no "new team" option, and moving the last member out deletes the team silently.
- **P2:** `broadcastItems.push` appends, but the composer `unshift`s. Feed order depends on which one wrote last, unless the feed sorts by `createdAt`.
- **P3:** "Re-run" with no randomness gives the identical result. The button implies variety.

### User persona
- **P1:** The proposal shows no team-level quality signal (skill coverage, average match score, experience balance). The organizer can't judge whether a grouping is good. That's the whole point of "review and adjust".
- **P2:** After confirming, it navigates to the event dashboard with a toast only. There's no summary of the teams formed.
- **P2:** The empty state ("Nothing to do") has no page header and no link back. The card renders bare.
- **P3:** Confetti is reserved for "team fully forms". Arguably it should fire here (N teams formed at once), or at least on the participant side.

### Visual
- **P2:** The proposed teams are one Card each, holding a `Select` per member. That's dense and form-like. The spec intent suggests draggable member chips. At minimum, use compact rows with avatar, name and skill chips.
- **P2:** The skill-distribution chart uses angled labels. With many skills it becomes unreadable. Use a horizontal bar chart sorted by count.
- **P3:** auto-animate is applied to the groups list, but members moving between teams don't animate, because each team is a separate list.

### Quality
- **P3:** `key={teamIndex}` on proposed teams makes React reuse the wrong DOM nodes after a move or filter.

---

## 5. organizer/broadcast-feed-composer

**Supposed to be:** the "one consolidated briefing" tool from the playbook. Compose with templates and tokens, preview it exactly as participants will see it (including the live round timer), post it, and have it appear in every participant's feed and notifications.

### Technical
- **P1:** The preview resolves only `{name}` and `{eventTitle}`. `{roundNumber}` is never passed, so it shows raw.
- **P1:** The preview is a plain-text line, not `BroadcastFeedItem`, so "preview exactly as posted" isn't met.
- **P1:** There's no live timer preview, which the spec requires for the timer type.
- **P1:** Posting creates no notifications for registered participants. The broadcast is invisible unless a participant navigates to the (orphaned) feed page.
- **P1:** No owner guard. Any event id works.
- **P2:** The template picker is hidden when the organizer has no templates. There's no "Create a template" link, which is also the only reasonable entry point to the unreachable template library.
- **P2:** `broadcastItems.unshift` plus a `version` re-key is a manual reactivity hack.
- **P3:** No character limit, no Markdown or link support, and no scheduling. Scheduling is arguably in scope for "send 48h before kickoff".

### User persona
- **P1:** The organizer can't target an audience (all registrants, unteamed only, a specific team). A "group" type exists in the data, but the composer can't address a group.
- **P2:** There's no confirmation of reach ("Sent to 142 participants").
- **P2:** No way to edit or delete a posted broadcast. A typo is permanent.

### Visual
- **P2:** The history list is plain rows. It should reuse `BroadcastFeedItem` so the organizer sees the participant's view.
- **P3:** There's no type icon or colour in the type selector.

### Quality
- **P3:** Token resolution is implemented separately here and in the participant feed (see 01: raw `{name}` in the feed preview). It should be one shared `resolveTokens` used everywhere.

---

## 6. organizer/message-template-library

**Supposed to be:** reusable messages with tokens, created once and used from the composer, so a first-time organizer doesn't rewrite the same reminder every round.

### Technical
- **P0:** The route is unreachable from the UI.
- **P2:** Mutates `messageTemplates` in place. A `version` key re-mounts the whole Table.
- **P2:** No token validation. Unknown tokens such as `{teamName}` are accepted and will render raw.
- **P3:** The `DialogTrigger` wraps the "New template" button, and `openCreate` also sets `open`. That's redundant, though harmless.

### User persona
- **P1:** No empty state. A new organizer sees a bare table header with zero rows.
- **P1:** Delete is instant, with no confirmation or undo.
- **P2:** No starter templates (round reminder, briefing, judging starts, results). The playbook's "consolidated briefing" advice should ship as a default template.
- **P2:** No "Use in composer" action from a template row.
- **P2:** No token insertion chips. Tokens are typed by hand from a hint line.

### Visual
- **P2:** The table's truncated body column hides the content that matters most. Card or list rows with a two-line clamp and a live token preview would serve better.
- **P3:** The Edit and Delete buttons sit side by side with no spacing class, so they touch.

### Quality
- **P3:** There's no length limit, and the label isn't checked for uniqueness.

---

## 7. organizer/participant-roster

**Supposed to be:** a searchable, filterable list of everyone registered, with team status and trust. The organizer can place stragglers into teams manually, and the list exports for check-in.

### Technical
- **P1:** `assign` sets the global `currentTeamId` (the same bug class as auto-grouping).
- **P1:** `assign` doesn't remove the participant from another team at this event. The guard only covers rows where `team` is undefined, so it's safe today, but there's no store-level guard.
- **P1:** "Complete" status is set at ≥2 members, which conflicts with the 3-person target size used in auto-grouping and in the dialog copy ("typical team of three"). There's no single source of truth for team-completeness rules.
- **P2:** A Fuse threshold of 0.3 plus a post-filter at `< 0.4` is double filtering. Skill searches like "react" can miss "React Native" ordering.
- **P2:** The assign Select only appears when the event has teams. With zero teams there's no way to create one from the roster.
- **P3:** `useMemo` depends on `version` but the linter can't see it (there's a comment). This is fragile.

### User persona
- **P1:** No filters (unteamed only, experience level, skill), even though the spec's job is finding stragglers. There's also no sorting by column.
- **P2:** No export (CSV) and no check-in column. Those are the two most common real roster jobs.
- **P2:** Names don't link to participant profiles.
- **P2:** Trust is a coloured number with no label or tooltip explaining what it means.
- **P2:** No bulk action ("auto-group the selected").

### Visual
- **P2:** A wide 5-column table on mobile. There's no responsive collapse into cards.
- **P3:** No avatars in rows. The team badge uses the raw status enum.

### Quality
- **P3:** `data-testid` attributes are left in production markup. That's harmless, but it's inconsistent across pages.

---

## 8. organizer/judging-leaderboard

**Supposed to be:** structured scoring for every team, by the organizer and invited recruiter judges, rolled into a fair leaderboard that's a draft until deliberately published. Publishing reaches participants.

### Technical
- **P1:** One score per team, and the last writer wins. When a recruiter judge and the organizer both score, each overwrites the other. There's no per-judge score and no averaging, even though the recruiter judge-invitation spec implies several judges.
- **P1:** No rubric (innovation, execution, impact, presentation). A single 0–100 number per team is shallow for the persona and for the "fair judging" promise.
- **P1:** Inputs are uncontrolled (`defaultValue`) with store writes. If the store changes from elsewhere (a recruiter scoring in the same session), the input shows a stale value.
- **P2:** `setScore` mirrors into `event.leaderboard` while the store also holds scores: two sources of truth that can drift (for example, a seeded leaderboard for a team no longer in `event.teams`).
- **P1:** Publishing creates no notifications, no feed item and no "results are out" broadcast. Participants never learn about it.
- **P1:** No owner guard on the organizer route.
- **P2:** There's no unpublish or correction path after publishing.
- **P2:** The judging window isn't enforced. You can score an event that is registration-open and hasn't started.
- **P2:** A toast on every invalid keystroke (typing "1000") spams toasts.

### User persona
- **P1:** The judge can't see the submission next to the score input (project name, repo, demo). They're scoring a team name. The participant submission spec exists but isn't linked from judging.
- **P2:** No progress indicator ("7 of 12 teams scored") and no list of the judges who were invited.
- **P2:** The public "View leaderboard" anchor issue is in 01 (`#leaderboard` exists only when published or in progress).

### Visual
- **P2:** Four stacked Cards (status, scores, leaderboard, distribution). The leaderboard has no podium treatment or rank emphasis, and no use of the accent for #1.
- **P3:** The distribution chart buckets are fine, but there's no tooltip.

### Quality
- **P2:** The seed treats a "judging" event's existing leaderboard as a draft, while a "past" event is published. That's reasonable, but undocumented in the UI.

---

## 9. organizer/sponsor-investor-matching

**Supposed to be:** the marketplace half of the MLH-Fellowship mechanism. The organizer sees tiers, sees who's interested (with enough context to decide), accepts or declines, and confirmed sponsors appear on the public page, with the first sponsor celebrated.

### Technical
- **P1:** The **first-sponsor confetti** (one of the three Style Guide confetti moments) is missing. `accept` only toasts.
- **P1:** `confirmSponsorship` pushes into `event.sponsors` (a non-reactive array) and matches by `firmName` string. Event Detail doesn't render sponsor logos at all (see 01), so a confirmation is never seen publicly.
- **P1:** Declining *deletes* the investment. The investor's tracking dashboard loses the record without trace. There's no "declined" status, and the investor never learns about it.
- **P1:** No notifications to the investor on accept or decline.
- **P1:** No owner guard.
- **P2:** It doesn't check tier capacity. Several investors can be confirmed at "Anchor".
- **P2:** `firmName` falls back to "Unknown firm" for seed mismatches.

### User persona
- **P1:** An interested party shows only the firm name and tier. There's no focus area, past sponsorships or firm link (the company page exists at `/company/:id`, but it isn't linked here). The organizer can't make an informed accept or decline.
- **P2:** No "suggested investors to reach out to" (investors whose focus areas match the event theme). The spec name says "matching", but the page only *receives* interest and doesn't match.
- **P2:** The empty-state copy says "share your investor QR/link **below**", but the generator renders **above** the list.

### Visual
- **P2:** Every interested party is its own Card. The tiers are a run-on text line ("Gold — ₹50,000 (perk, perk)"). Tiers deserve a small visual tier ladder.
- **P3:** The confirmed list uses a default `Badge`. There are no logos, though `firmLogo` exists.

### Quality
- **P3:** The page comment still references the `openspec/changes/...` path, but the change has been archived.

---

## 10. organizer/investor-qr-signup-link

**Supposed to be:** a QR or link that drops an investor straight onto the event's sponsorship tiers with near-zero signup friction, and celebrates their arrival.

### Technical
- **P1:** The **QR-signup confetti** (one of the three confetti moments) is missing. Submit only toasts.
- **P1:** `ensureInvestment` auto-creates an "interested" record at the entry tier the moment the visitor lands or continues. The investor never chose to express interest. This inflates the organizer's pending count and contradicts the "investor decides" framing.
- **P1:** "Returning investor" is approximated by `activeRole === "investor"`. Anyone who happens to be in investor mode continues as `getCurrentInvestor()`, which is whoever was last set. There's no choice of identity.
- **P2:** `navigator.clipboard` is used without a guard (in the generator). The `.catch` handles rejection, but not `navigator.clipboard` being undefined on insecure origins (LAN IP), which throws synchronously. It's the same crash class as the participant Share button.
- **P2:** The QR encodes `window.location.origin`, so on localhost it can't be scanned (known and logged). There's no "download QR" (PNG/SVG) for posters, which is the real-world use.
- **P2:** The created `User` has an empty `city` and `cityTier: 1`. The email is derived from the firm name, with no validation and no duplicate check (two signups called "Acme" become two users).
- **P3:** `ref=organizer` is never read.

### User persona
- **P1:** The landing page is bare: title, description and a two-field form. For an investor deciding in 10 seconds, it lacks the pitch: audience size, tier prices, past sponsors, the organizer's name and credibility, and the underserved-region impact. That's the value proposition of Hyfe itself.
- **P2:** Focus area is free text, not the same taxonomy used elsewhere.
- **P2:** There's no "skip, just browse" path.

### Visual
- **P2:** BareLayout with a centred form is minimal but not "maximal polish". There's no brand mark, cover image or tier preview. This is the one page an outsider sees first, from a printed QR.
- **P3:** The generator's QR is 96px, and the URL is truncated with no full view.

### Quality
- **P3:** The page comment references `openspec/changes/...`, which is archived.

---

## 11. organizer/post-event-report

**Supposed to be:** the proof-of-value artifact that earns the next sponsorship: reach, engagement, attendance and standout teams. There's an organizer view and a shareable sponsor view.

### Technical
- **P1:** The **"Share with sponsors" link points to `/organizer/events/:id/report?view=sponsor`.** That's an organizer-area route, so a sponsor (investor role) opening it lands inside the organizer layout, or gets role-gated. There's no public or investor route for the shared report.
- **P1:** All the reach numbers are summed `roiSnapshot` mock values from investments. "Nothing is invented" is true only in the sense that the seed is the source. Impressions don't relate to attendance, broadcast views or anything that happened during the event.
- **P1:** Attendance is `registeredCount` labelled as attendance. Registration isn't attendance, and there's no check-in data (see the roster: no check-in).
- **P2:** Shows a divide-by-zero NaN% when capacity is 0, though the form requires capacity, so this is unlikely.
- **P2:** Teams formed, auto-grouped vs self-formed, underserved-region reach and the skill mix are all available in the data and all missing. They're Hyfe's differentiators.

### User persona
- **P1:** The sponsor view doesn't name the sponsor or show *their* numbers. It's the aggregate, not "what *your* sponsorship delivered", even though that's the title.
- **P2:** No PDF or print export. Sponsors expect an attachment.
- **P2:** No narrative highlights (winning project, quotes, photos).

### Visual
- **P2:** It doesn't look like a report. It's the same Card stack as every page. It should read as a polished one-pager with a hero metric, the lime accent on the key number, and print-friendly styles.
- **P3:** The per-sponsor chart x-axis labels overlap with long firm names.

### Quality
- **P3:** The organizer and sponsor views branch on many inline ternaries. Two small components would be clearer.

---

## 12. organizer/first-time-playbook

**Supposed to be:** a first-time organizer's step-by-step guide (timeline, budget, sponsor outreach), grounded in research. Each step links to the tool that does it, and progress shows on the dashboard.

### Technical
- **P2:** Progress is a manual checkbox. Steps the app can detect (registration opened, investor link copied, teams auto-grouped, report shared) aren't auto-completed, so the playbook is disconnected from what the organizer actually did.
- **P2:** `eventId = demoOrganizer.eventsRun[0]`. Action links point at the first event, not the one being worked on.
- **P2:** Playbook state isn't per event (a "done" item stays done across events).
- **P3:** Items without an action (open-reg, prize-pool, first-email, follow-up) could link to create or edit event, or to a template (cold email).

### User persona
- **P1:** The playbook advice doesn't flow into the forms (see create-manage-event): suggested dates, the tier price ladder, a cold-email template. "Grounded advice" stays text instead of becoming defaults.
- **P2:** No completion moment once all 9 are done.

### Visual
- **P2:** Three section Cards with checkboxes is a fine checklist, but plain. A vertical timeline (week -4 → event → after) would match "Timeline" better and look more polished.
- **P3:** Sorting completed items to the bottom moves the item the user just clicked out from under the cursor. auto-animate softens it, but it's disorienting on a long list.

### Quality
- Clean, small, well commented. No defects beyond the ones above.

---

## Organizer summary

| Severity | Count (approx.) | Themes |
|---|---|---|
| P0 | 4 | No events list, dashboard→event hub link missing, Create Event unreachable, Template Library unreachable |
| P1 | ~45 | Missing owner guards on 6 routes, global `currentTeamId` writes (auto-group, roster), no runtime notifications (broadcast, auto-group, publish, accept/decline), 2 of 3 confetti moments missing, invented registration ramp, a single-score judging model, the sponsor share link pointing into the organizer area, the QR landing auto-expressing interest, decline deleting records, status never recomputed from dates |
| P2 | ~50 | Card-in-card layouts, no skeletons or transitions, inline validation, no filters/export, previews not using the real feed component, bare QR landing |
| P3 | ~20 | Stale `openspec/changes` comments, keys, date formatting consistency, toast spam |
