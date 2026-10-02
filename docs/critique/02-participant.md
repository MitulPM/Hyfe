# Critique — Participant specs (8)

Judged against what Hyfe is supposed to be for **Priya**, the participant (`docs/Target User.md`). Her refined pain is that *fragmentation across channels* and *not knowing whether a stranger's skills are real* matter more than "can't find anyone". The participant side carries the flagship differentiator: complementary-role matching plus a verified trust signal. Method: code-level read only. Severity: **P0** breaks the demo/core claim · **P1** major · **P2** minor · **P3** polish.

---

## 1. `participant/team-matching` — `src/pages/ParticipantTeamMatching.tsx`, `src/lib/matching/*`, `src/lib/invites-store.ts`

**Supposed to be:** the flagship. Pick an event, see who's missing from your team, and get complementary teammates ranked and explained, with trust signals attached.

**Technical**
- **P0 — The feature is unreachable from the UI.** The page needs `?eventId=`, but both in-app entry points (the dashboard "Find teammates →" widget and My Team's "Find teammates" CTA) link to bare `/participant/team-matching`, which renders "No event selected." Event Detail never links here, even after you register. Only a hand-typed URL works.
- **P1 — The skill-gap summary uses the global `viewer.currentTeamId`,** which can point at the viewer's team at a *different* event. On event X, "your team still needs" is computed from your team at event Y. This is the same bug class as the `isOnCompleteTeamForEvent` fix; it should resolve the viewer's team *for this event* from `Team` records.
- **P1 — No eligibility guard for the viewer.** You can open matching for an event you aren't registered for, or one where you're already on a complete team, and send invites from there. The spec scopes candidates but never states the viewer's own preconditions.
- **P2 — "Invite sent" pending state is session-only.** Fine per scope, but the toast-and-disable is the only feedback; the sender's side has no "sent invites" list anywhere.
- **P2 — The "AI-weighted" scoring isn't explained on the page.** Users see an ordered list and a "Fills your X gap" line, but nothing about *why* person A outranks person B (tier compatibility, trust tie-break).

**User persona**
- **P1 — Trust, the refined core pain, is only a number badge on each card.** There's no breakdown and no link to the candidate's history or submissions, so "can I trust this stranger's skills?" isn't actually answered here.
- **P2 — No way to view a candidate's profile from their card.** Names aren't links.
- **P2 — No filter by a specific missing skill** (e.g. "show only Designers").

**Visual**
- **P2 — A long vertical list of identical cards** (12+ on a full event). No grouping by gap filled, and no highlight for "best fit" or the top 3.
- **P3 — The trust badge colors only the number's text on a grey `secondary` badge.** Low contrast for the red/yellow end.

**Quality**
- The scoring, tier re-rank and invite store are correct and verified. The page's *reachability* undermines all of it.

---

## 2. `participant/my-team` — `src/pages/ParticipantMyTeam.tsx`, `invites-store.ts`

**Supposed to be:** where invites resolve into teams, and where the organizer's "YOUR GROUP" card lands.

**Technical**
- **P1 — Accepting an invite overwrites the single global `currentTeamId`.** A participant teamed at event-2 who accepts an invite for event-1 loses their event-2 team from this page entirely. It shows one team, while the participant may hold several across events.
- **P1 — `acceptInvite` has no team-size or duplicate guards.** The event rules say "Teams of 2–5", but accepting adds you to the sender's team regardless of size. It also adds you even if you're already on a team *at that same event*, making you a member of two teams at one event.
- **P2 — A team flips to `complete` at two members.** That's consistent with the seed, but it means "complete" really just means "not alone", while the rules say 2–5. The status vocabulary misleads; "forming" vs "has a team" is more honest, or the threshold should be tied to the rules.
- **P2 — An invite card doesn't say which event the invite is for,** though invites are event-scoped. Only "X invited you to team up".

**User persona**
- **P1 — No team workspace.** Page Specs and Features promise an "in-app team coordination space" to kill WhatsApp fragmentation (Priya's core pain). The page shows a roster and nothing to *do* with the team: no message, no links, no next step toward the event.
- **P2 — Members aren't links to their profiles,** and there's no contact affordance.
- **P2 — No "leave team" action,** which Page Specs list.

**Visual**
- **P2 — The "YOUR GROUP" card and the roster card show the same team name twice** in two stacked cards.
- **P3 — The confetti moment is good. The team roster is a plain name/role list** with no avatars, though avatars exist in the data.

**Quality**
- The confetti-on-transition fix and the seeded incoming invite are thoughtful. The data model's single `currentTeamId` underlies the remaining issues.

---

## 3. `participant/event-feed` — `src/pages/ParticipantEventFeed.tsx`, `src/lib/matching/rank-events.ts`, `theme-skill-map.ts`

**Supposed to be:** "so strong they don't need to search." The cure for fragmentation: one ranked, explained list of relevant hackathons.

**Technical**
- **P1 — The page is effectively orphaned.** Nothing links to `/participant/feed` except the History page's empty state. The dashboard's "Suggested for you" shows three events but never links to the full feed.
- **P2 — Only one match-reason chip per card.** `reason()` returns the first hit, skill before location, so an event that is both "near you" and "matches your skills" only says skills.
- **P2 — Includes `upcoming` events** (correct, but now that "upcoming" means registration isn't open yet) with no status, dates or "opens on" on the card. Priya can't tell what she can act on today.
- **P3 — Ties within a tier keep insertion order.** No secondary sort by deadline, so the urgent events aren't surfaced.

**User persona**
- **P1 — Cards show no dates, deadline, prize or registration state.** These are the facts that decide "should I sign up?". She must click into each event.
- **P2 — No bookmark/save,** which Page Specs list as Standard.
- **P2 — No indication of events she's already registered for.**

**Visual**
- **P2 — Every card is title + "city · mode" + one chip.** The Style Guide's accent should flag the underserved-region and skill-match signals; instead they're plain text and a grey badge.
- **P3 — The mode filter is a row of four buttons** with no count per filter.

**Quality**
- The ranking logic is clean, tiered, documented, and has the fallback. Presentation and reachability lag the logic.

---

## 4. `participant/trust-score` — `src/pages/ParticipantTrustScore.tsx`

**Supposed to be:** the verified-skill signal. It's the participant's answer to "prove it", and the data recruiters later weight. It's mocked, but it must be *convincingly* mocked.

**Technical**
- **P0 — Connecting a source reveals zeros.** The seed sets an unconnected source's breakdown to `0`, and "Connect" only flips the flag. So connecting GitHub shows "0 repos · 0 contributions · 0 stars": the mock visibly fails at its one job. The spec explicitly says connect "reveal[s] its already-seeded breakdown values".
- **P1 — `overallScore` never recomputes.** A profile seeded with neither source connected has score 0, and after connecting both it's still 0. The spec requires recomputation when the seed implies a change.
- **P1 — Connect state is component-local `useState`.** It resets on navigation, and Profile, Candidate Detail, the talent directory and the dashboard widget never see it. There is no persistence even for the session.
- **P2 — No formula or weights shown.** The page says it's "built from your connected accounts and hackathon history" but never shows how much each contributes.

**User persona**
- **P1 — Nothing for the participant to *do* to improve the score** beyond two connect buttons. No "add a past submission", "get an endorsement" or "complete a hackathon" guidance, so the score feels arbitrary.
- **P2 — No preview of what a recruiter sees from this score.** That's the whole reason it matters to Priya.

**Visual**
- **P2 — The headline score is a large colored number beside a plain `Progress` bar** in the default (lime) color. The bar doesn't use the score color, so the two signals disagree visually (a red 30 next to a green-lime bar).
- **P2 — Each source is a card with one button or one line of stats.** No source icons, no "verified ✓" state, no sense of an animated reveal on connect (the spec allows a "brief deliberate animation").

**Quality**
- The honest framing copy is present and good. The mock itself is broken, which is worse than no mock.

---

## 5. `participant/hackathon-history` — `src/pages/ParticipantHistory.tsx`

**Supposed to be:** Priya's record across events. It feeds the portable-reputation story ("this verified history is the same data recruiters browse").

**Technical**
- **P1 — Not actually reverse-chronological.** It reverses `pastHackathons` insertion order, which follows the seed's event-loop order, not event dates. The spec requires reverse-chronological.
- **P1 — Orphaned.** No link to `/participant/history` exists anywhere: not the dashboard, not Profile, not the nav.
- **P2 — `key={i}`** (array index) on a reorderable list.

**User persona**
- **P1 — No link to the project/submission for each hackathon.** Page Specs say "open past submission". Submissions exist (`mock-submissions.ts`), but participants can only reach them through a recruiter's page.
- **P2 — No dates and no "badges earned"** (Page Specs). An entry is just event, team and outcome.

**Visual**
- **P2 — "Timeline" is a vertical stack of cards.** No timeline axis, no year grouping, and outcomes (Winner/Finalist) aren't visually differentiated. A "Winner" should be the accent moment.

**Quality**
- Fails its own ordering requirement. Thin relative to its reputation role.

---

## 6. `participant/submission-showcase` — `src/pages/ParticipantSubmission.tsx`, `src/lib/mock-submissions.ts`

**Supposed to be:** the shareable artifact. It's the substance a recruiter evaluates, and the closest thing to real proof of skill.

**Technical**
- **P1 — The "Edit" button is a dead control:** no handler, no route, no state. A visible button that does nothing is a quality fail in a portfolio demo.
- **P1 — Share crashes when there's no clipboard API.** `navigator.clipboard?.writeText(...).then(...)`: when `clipboard` is undefined (plain-HTTP or embedded contexts), `undefined.then` throws a TypeError instead of showing the fallback toast. The optional chain stops one call too early.
- **P1 — Every submission's content is identical boilerplate.** Each is titled "<Team>'s Project", with the same description sentence and a `demo.example.com` link that leads nowhere. As the "proof" artifact, it proves nothing, and recruiters see the same text for every candidate.
- **P2 — The `draft` status exists in the type but is never produced or handled.** There's no draft vs published distinction, which the spec implies.
- **P2 — An invalid id shows "Submission not found"** with no way back.

**User persona**
- **P1 — Participants can't reach their own submissions.** The only inbound link is from the recruiter's Candidate Detail page.
- **P2 — No event context on the page:** which hackathon, which result. No link to the event, and team members aren't links.

**Visual**
- **P2 — No screenshot, demo embed or visual of the project.** A showcase page that's all text.

**Quality**
- Structurally to spec. Content and reachability make it a placeholder in practice.

---

## 7. `participant/dashboard-widgets` — `ParticipantDashboard` in `src/pages/Dashboard.tsx`

**Supposed to be:** the participant's home. Next action at a glance: deadline, team, trust, suggestions.

**Technical**
- **P0 (shared with item 1) — "Find teammates →" links to team matching without `?eventId=`:** a dead end.
- **P2 — "Next deadline" picks the soonest deadline among *all* registration-open events.** It's not one the viewer is registered for or that ranks for them, so it can surface an irrelevant event's deadline as "yours".
- **P2 — The team widget reads global `currentTeamId`.** Same single-team limitation as My Team.

**User persona**
- **P1 — None of the widgets link onward to the full surfaces:** no "see all events" to the feed, no link to History, no Inbox. The dashboard is a dead end instead of a hub.
- **P2 — No pending-invite signal on the dashboard.** An incoming invite is the most actionable thing a participant can have, but it only shows on My Team.

**Visual**
- **P2 — A 2×2 grid of plain cards with equal weight.** The most important action (form a team / register) has no visual priority.
- **P3 — The trust widget's `Progress` bar is again uncolored** by score.

**Quality**
- Meets its spec (and correctly reuses the feed ranking). The spec doesn't demand a real hub.

---

## 8. `participant/event-broadcast-viewer` — `src/pages/ParticipantBroadcastFeed.tsx`, `src/components/broadcast/BroadcastFeedItem.tsx`, `src/lib/broadcast/resolve-template.ts`

**Supposed to be:** the WhatsApp-group replacement on the participant side, the most direct answer to Priya's fragmentation pain.

**Technical**
- **P1 — The "YOUR GROUP" detection uses the wrong team.** `viewerTeamId = teams.find(t => t.members includes viewer)` is the first team the viewer is on at *any* event. A group card for their team at this event won't be tagged if that `find` hits their team from another event. The fix is `teams.some(t => t.id === item.teamId && t.members includes viewer)`. This is the global-scope bug class a fourth time.
- **P2 — The page header is "Event feed" with no event name.** An invalid or unknown `eventId` shows "Nothing posted yet" instead of "event not found".
- **P2 — No access guard.** Any role can open any event's feed by URL. The spec doesn't require one, but the feed is meant for registrants.
- **P2 — Each timer item runs its own 1-second `setInterval`.** The design called for one page-level clock, so N timers mean N intervals.
- **P3 — `resolveTemplate` knows only `name`/`eventTitle`/`roundNumber`.** The spec's own example uses `{hours}`, which would render literally.

**User persona**
- **P1 — Read-only, with no notification hook.** A new broadcast doesn't create a notification, so nothing tells Priya to check the feed. The "replace WhatsApp" promise needs a push signal.
- **P2 — No pinned or important items.** A deadline timer scrolls away under newer text posts.

**Visual**
- **P2 — Timestamps use raw `toLocaleString()`** rather than relative time. No author avatar, and every item type looks like the same card. Timers and group cards deserve distinct treatment; the Style Guide names live timers as an accent use.

**Quality**
- Delegating rendering to one shared component is the right architecture. The component's team check is the defect.
