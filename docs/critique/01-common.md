# Critique — Common specs (11)

Judged against what Hyfe is **supposed** to be (`docs/Product Idea.md`, `Target User.md`, `Style Guide.md`, `Page Specs - Common.md`), not against what is currently built. Method: a code-level read of each spec and its implementation. No browser pass, so visual notes are inferred from the markup and classes.

Severity: **P0** breaks the demo or a core claim · **P1** major UX/quality gap · **P2** minor bug or inconsistency · **P3** polish.

---

## 1. `common/dashboard-shell` — `src/layouts/DashboardLayout.tsx`, `src/components/CommandPalette.tsx`, `src/lib/session.tsx`

**Supposed to be:** one shell skeleton shared by all four roles. It is the frame that makes Hyfe feel like *one platform*, so it must make each role's world navigable and make clear who you are.

**Technical**
- **P0 — Identity is hard-wired to `user-0`.** The avatar, the menu's name label and the unread count all read `DEMO_VIEWER_ID = "user-0"` (Aditya Mehta, a participant/organizer) regardless of role. As a recruiter or investor you are still "Aditya Mehta" in the header, and the bell counts *his* participant notifications. The session model only stores `activeRole`, not "which user". The codebase has grown five-plus local `DEMO_VIEWER_ID` constants, `demoRecruiter`/`demoInvestor` imports, and a separate non-reactive module variable for the investor (`lib/current-investor.ts`). It needs one `useViewer()` (role → user) source of truth.
- **P1 — `readStoredRole` casts any `localStorage` string to `Role` without validation.** A stale or garbage value passes the guard, and `Dashboard` then renders an empty `<h1>` with no widgets.
- **P1 — The command palette's Fuse index is built once at module load from `events`.** Events created later via Create Event never appear in palette search. `Search.tsx` has the same problem.
- **P2 — The palette's "How it works" jumps to `/about`, which is outside the shell** (BareLayout). The user leaves the app chrome with no way back except the browser's Back button.
- **P2 — The command palette is a hand-rolled overlay** (`fixed inset-0` div), not a Radix Dialog. There's no focus trap, no `aria-modal`, and no scroll lock. shadcn ships `CommandDialog` for exactly this.
- **P3 — Two `<Toaster />` instances** (Bare and Dashboard layouts). That works, but it's duplicated config.

**User persona**
- **P0 — No primary navigation for any role.** The header has the logo, a role badge, Search, the bell and the avatar, and nothing else. A recruiter can't reach Talent, Shortlist or Interviews, an organizer can't reach their events, templates or playbook, and an investor can't reach Discover or Portfolio, except through cards on `/dashboard` or by knowing a URL. Several finished pages (Inbox, Shortlist, Templates, Playbook, History, Trust score) are effectively orphaned. For a 45-page product this is the single biggest UX gap.
- **P1 — Inbox is unreachable.** No link exists anywhere: not in the nav, the palette, the dashboard, or the notifications.
- **P1 — The command palette is undiscoverable.** There's no hint ("⌘K"), and the header "Search" button routes to `/search` instead of opening it. Its static links don't include any role-specific page.
- **P2 — The role badge says "investor" while the Role Entry tile says "Investor / Sponsor".** Vocabulary drifts between the two.

**Visual**
- **P1 — Not responsive.** The header row (logo, badge, Search button with label, bell, avatar) has no `sm:`/`md:` handling or mobile menu. At phone width it will crowd or overflow.
- **P1 — The Style Guide says route changes animate ("nothing should pop").** The `<Outlet />` has no transition wrapper, so every navigation hard-cuts.
- **P2 — The avatar trigger is a bare `<button>`** with no visible focus ring styling and no `aria-label`.
- **P3 — No active-route indication anywhere,** since there's no nav to indicate it in.

**Quality**
- Sign-out and session hydration fixes are correct. The bell badge is properly store-driven.
- The shell spec itself is under-scoped. It never required navigation, so this gap passed spec review. The spec should be amended, not just the code.

---

## 2. `common/landing-page` — `src/pages/Landing.tsx`, `SplitHeading.tsx`, `useLenis.ts`

**Supposed to be:** the only page a logged-out visitor sees. It must make the four-role value chain legible within one scroll and carry the tier-3/4/5 mission. `Page Specs` also call for a 3–4 step "How it works" teaser.

**Technical**
- **P2 — Lenis runs a permanent `requestAnimationFrame` loop** while the page is mounted. That's acceptable, but there's no `prefers-reduced-motion` respect anywhere (Lenis, SplitHeading, `whileInView`).
- **P2 — The featured carousel filters `registration-open` events with no sort order** (insertion order), so "featured" is arbitrary.
- **P3 — Event card covers come from `picsum.photos`,** a network dependency. Offline or blocked, they show broken images (Event Detail too).

**User persona**
- **P1 — The "How it works" teaser section from Page Specs is missing.** There's only a text link. The value chain, Hyfe's core differentiator, never appears on the page a cold visitor actually sees.
- **P1 — All four "Who are you" cards link to `/start` with no role pre-selected.** A visitor who clicked "Recruiter" must choose again. The spec chose this deliberately, but it's a needless second decision.
- **P2 — The mission line is one sentence of subtext.** The tier-3/4/5 story and the MLH comparison (the research-backed "why") aren't on the landing page at all; they live only on `/about`.
- **P2 — No social proof or numbers** (events live, cities, underserved-region count), though the data exists to compute them honestly.

**Visual**
- **P1 — Below the fold it's sparse.** The hero is a full-viewport single word, then two plain card rows and a one-link footer. "Maximal polish" isn't felt beyond the headline reveal.
- **P2 — The "Underserved region" flag is plain text** in the card description, where it should be the accent-colored signal the Style Guide reserves the lime for.
- **P3 — The footer has no brand, mission line or nav,** just "About Hyfe".

**Quality**
- The spec's scenarios are met: one-shot reveal, no-loop below 3 slides, section omitted when empty. Hero animation on a single word plays as a single fade, so the word-by-word reveal has nothing to stagger.

---

## 3. `common/role-entry-onboarding` — `src/pages/RoleEntry.tsx`, `src/pages/Onboarding.tsx`

**Supposed to be:** the replacement for login. It's where a visitor declares who they are; for participants it's also where the matching engine's inputs (skills, experience, interests) should come from.

**Technical**
- **P1 — Onboarding collects data and then throws it away.** Name, city and company/firm name are validated, then discarded. The dashboard greets you as the seeded Aditya Mehta regardless of what you typed. The spec accepts "doesn't persist a user", but even session-local display of the entered name is absent, so the form feels fake.
- **P2 — Onboarding's role picker uses `Button`s as a radio group** with no `role="radiogroup"` or `aria-pressed`.

**User persona**
- **P0 — Participants never enter skills, interests or experience level anywhere.** The spec says these are "captured later, on the participant's own profile/trust-score flow", but no such flow exists. Settings edits only name and city, and Profile is read-only. Team matching and the event feed rank on skills the user can never set. The flagship engine's inputs are unreachable for the person it serves.
- **P1 — Role Entry lacks Page Specs' "Continue as [existing profile]" shortcut.** Returning visitors must re-pick a role.
- **P2 — The organizer "first-time" toggle is collected and ignored.** The playbook gating uses seed data, not this answer.

**Visual**
- **P2 — Role tiles are text-only cards with no icon or illustration;** four near-identical rectangles. Fine for "minimal", but no hover motion beyond a border color.
- **P3 — Onboarding is a narrow centered form with no progress cue or illustration.**

**Quality**
- Validation and conditional fields work as specced. The spec under-specifies the participant path, and that omission causes the P0.

---

## 4. `common/event-detail` — `src/pages/EventDetail.tsx`, `src/lib/event-actions.ts`

**Supposed to be:** the most-shared page. Every role lands here, and it must show complete event information plus the right next action for that role.

**Technical**
- **P1 — Spec violation: dates.** The spec requires `regDeadline`, `start` and `end`. Only the registration open/close date renders, so the page never says when the hackathon actually happens.
- **P1 — Spec violation: sponsors** must show logo + tier. They render as text badges with no logo.
- **P1 — Register is not idempotent in the UI.** `isRegistered` is computed but never passed to `getEventActions`, so after registering the button still says "Register", and clicking it again re-toasts "Registered!". The spec says Register shows *only if not yet registered*.
- **P1 — The broadcast preview renders raw `item.content`.** Template items show literal `{name}` placeholders, timer items show "Submission deadline" with no countdown, and doc/photo items show no attachment. It should reuse `BroadcastFeedItem` + `resolveTemplate`, the shared contract built specifically so feed renderings never diverge.
- **P1 — "View full feed →" links to `/participant/events/:id/feed` even for the owning organizer,** sending an organizer into a participant route. The organizer should go to the composer.
- **P1 — The recruiter's "View leaderboard" is `/events/:id#leaderboard`.** React Router doesn't scroll to hash anchors, and `PublicLeaderboard` (which carries `id="leaderboard"`) renders nothing for registration-open/upcoming events, so the button does nothing on most events.
- **P2 — The investor gets two buttons ("View sponsorship tiers", "Express interest") that go to the identical URL.**
- **P2 — Registration mutates the shared `events` array and forces a rerender with a dummy `useState` counter.** That's the same ad-hoc pattern seen elsewhere; there's no store, so other mounted views don't update.

**User persona**
- **P1 — After registering, the participant gets no next step.** The core loop is "register → find teammates", but there's no "Find teammates" CTA. The same applies when registered but not yet on a team.
- **P2 — No organizer name or link on the page.** Who runs this event? That matters for trust, especially in underserved regions.
- **P2 — No capacity or fill signal beyond a "x / y registered" text line.** No "almost full" urgency.

**Visual**
- **P2 — Every section is a Card stacked vertically** (About, Leaderboard, Sponsors, Updates), so it reads as a long form. No hero overlay, no key facts row (dates, mode, prizes) at a glance.
- **P2 — The sticky action bar is a bordered box with a single button,** so it looks like a toolbar, not a primary CTA.
- **P3 — The status badge shows raw enum text** (`registration-open`) rather than human copy.

**Quality**
- The role dispatch table in `event-actions.ts` is a good, readable pattern. The page has the most spec drift of any Common page.

---

## 5. `common/profile-page` — `src/pages/Profile.tsx`

**Supposed to be:** one template for viewing self and others. For participants it's the portable, verified reputation; per Product Idea, "this verified history is the same data recruiters/investors browse later."

**Technical**
- **P1 — `/profile/me` always resolves to `user-0`, regardless of role.** A recruiter or investor clicking "Profile" sees Aditya Mehta's participant profile marked "You". This is the identity P0 from the shell, surfacing here.
- **P2 — The investor's "Follow" is a toast only.** No state is kept and `InvestorProfile.followedEvents` is never written, so following does nothing observable.
- **P2 — "Request interview" links to the generic `/recruiter/interviews` list instead of opening a request for *this* candidate.** The candidate context is lost.

**User persona**
- **P1 — The participant profile shows skills, the score and a hackathon *count*, but not the hackathon history, submissions, team roles or portfolio links.** The "portable reputation" promise isn't visible on the page meant to carry it. Recruiters get a richer view on Candidate Detail, so this is two inconsistent views of the same person.
- **P2 — No edit-in-place.** "Edit profile" goes to Settings, which can't edit any profile-specific field (skills, org name, focus areas).

**Visual**
- **P2 — Card-per-profile-type stacking.** A dual-mode user sees two near-identical cards, which reads as a data dump more than a profile.
- **P3 — The trust score is a colored number plus a progress bar,** with no link to the breakdown from someone else's profile.

**Quality**
- The role-conditional actions match the spec. The page's reason to exist (portable verified reputation) is under-delivered.

---

## 6. `common/search-discovery` — `src/pages/Search.tsx`

**Supposed to be:** a generic cross-role finder (spec), or per Page Specs a role-aware filter-and-browse shell with a mobile filter drawer.

**Technical**
- **P1 — Static Fuse indexes** (built at module load) miss runtime-created events, and also anyone who registers or edits at runtime.
- **P2 — The People tab searches only `participantProfiles`.** Organizers, recruiters and investors can't be found. A participant can't find a recruiter's company, and an investor can't search for organizers.
- **P2 — Each list is capped with `slice(0, 8)` on an empty query,** with no "show more" or pagination.

**User persona**
- **P2 — Same results for every role.** A recruiter searching "ML" sees event cards first (the default tab), where they'd want people.
- **P3 — No recent searches and no filter chips.**

**Visual**
- **P2 — Plain cards with no avatar on people results and no status or date on event results** beyond a dot-separated string.

**Quality**
- Relevance thresholding is implemented as specced. This is a lightweight page that's honest about being generic.

---

## 7. `common/notifications-center` — `src/pages/Notifications.tsx`, `src/lib/notifications-store.ts`

**Supposed to be:** the single place deadline, invite, interest, interview and report signals arrive, per role.

**Technical**
- **P1 — Notifications exist only for `user-0`** (three seeded items), and the page filters to `user-0` regardless of role. Recruiters and investors see the participant's notifications.
- **P1 — Nothing generates notifications at runtime.** Sending an invite, a sponsor confirming, an interview request being accepted, a team forming: none of them create a notification. The center never changes, so the "single inbox for signals" is static.
- **P3 — Page Specs called for grouping by day.** That isn't done (a flat list).

**User persona**
- **P1 — Recruiter and investor notification types** (new top performer, interest confirmed, judging invitation, ROI report ready) are absent entirely.

**Visual**
- **P3 — The type badge plus message line is functional but flat,** with no icon per type and no relative timestamps ("2h ago").

**Quality**
- Store-shared read state works correctly. The data and the event sources are the gap.

---

## 8. `common/inbox-connection-requests` — `src/pages/Inbox.tsx`

**Supposed to be:** the connective tissue of the marketplace. It's where recruiter↔participant and organizer↔investor connections are accepted.

**Technical**
- **P0 — The page is unreachable.** Nothing links to `/inbox` (see the shell, item 1). A finished feature that can't be found doesn't exist in a demo.
- **P2 — The thread list is rebuilt every render** with closures inside objects. That's fine at this scale but untidy.
- **P2 — `declineSponsorship` and `confirmSponsorship` live in `lib/sponsorship-actions.ts`,** while the interview actions go through the store. There are two mutation styles for one page.

**User persona**
- **P1 — An interview accepted here has no follow-on.** No scheduling and no time slots. The Page Specs promise ("proposed slots") isn't represented anywhere.
- **P2 — The organizer↔investor "thread" has no reply or note capability.** That's acceptable per the spec, but the word "Inbox" sets an expectation of messaging.

**Visual**
- **P2 — The Sheet detail is sparse:** one paragraph and a badge. No event card, no counterpart avatar, no link to the counterpart's profile or company page.

**Quality**
- The role-correct accept/decline gating is well done and matches the spec. The page is wasted without an entry point.

---

## 9. `common/settings-account` — `src/pages/Settings.tsx`

**Supposed to be:** minimal account management.

**Technical**
- **P2 — "Save changes" saves nothing.** It's a toast plus page-local state, documented as accepted in the spec. But combined with Onboarding also discarding input, *no* user-entered profile data persists anywhere in the app.
- **P2 — The notification toggles affect nothing.** No page reads them.

**User persona**
- **P1 — Settings has no fields for the things each role actually needs to set:**
  - Participant: skills, interests, experience, portfolio links.
  - Organizer: org name.
  - Recruiter: company and industries.
  - Investor: firm and focus areas.

  This is the missing "later flow" that the onboarding spec deferred to (see item 3).

**Visual**
- **P3 — Fine for its scope.** It uses the uppercase section labels consistently.

**Quality**
- Behaves to spec. The spec is too thin for the product's needs.

---

## 10. `common/about-how-it-works` — `src/pages/About.tsx`

**Supposed to be:** the narrative home. Mission, mechanism, and the honest MLH framing.

**Technical**
- **P2 — reactflow (127 KB) is lazy-loaded for a static, non-interactive 4-node diagram.** Panning, zoom and dragging are all disabled. An inline SVG would be lighter and fully theme-aware.
- **P2 — Lives in BareLayout,** so logged-in users reaching it from the palette lose the app chrome (see item 1).

**User persona**
- **P2 — No path back into the app or to `/start`.** The page ends after the diagram; there's no CTA.
- **P3 — No research evidence surfaced.** The Problem Statement's citations (the WhatsApp/Discord chaos, cold-email sponsor outreach) would make the "why" concrete.

**Visual**
- **P2 — The Page Specs' scroll-triggered reveals aren't implemented.** It's two paragraphs and a box.
- **P2 — Diagram node labels are long sentences in small fixed-size boxes.** At narrow widths reactflow's `fitView` will shrink them to unreadable sizes.

**Quality**
- Content claims now match the spec. Thin as a "narrative home".

---

## 11. `common/company-firm-profile` — `src/pages/CompanyProfile.tsx`

**Supposed to be:** two-directional discovery. Participants learn who's recruiting them, organizers learn who's sponsoring them. Page Specs also list open roles and past hiring-hackathon involvement.

**Technical**
- **P2 — Only reachable from Profile's recruiter and investor cards.** Inbox threads, sponsor badges on Event Detail, Candidate Detail and the investor pages don't link to it.

**User persona**
- **P1 — No substance a counterpart could act on.** Page Specs' "open roles" and "past hiring-hackathon involvement" for companies, and "past-backed events" plus a credibility signal for investors, were all dropped from the spec. The page shows a name, tags and a contact line. An organizer vetting a sponsor learns nothing.

**Visual**
- **P3 — A logo avatar, a tag card and a contact card.** Minimal to the point of placeholder-like.

**Quality**
- Meets its (thin) spec.
