# Critique 00: Cross-cutting (app-wide)

These issues don't belong to one spec. They recur across every persona file (01–05), and most of the P0/P1 findings there trace back to one of the root causes below. This is the most useful file for planning, because fixing a root cause here closes many spec-level findings at once.

Severity scale as in 01–05.

---

## A. Identity model (root cause of the most findings)

**What it is now:**
- Session state knows only the *role* (`useSession().activeRole`). The "who" is hard-wired per role:
  - `DEMO_VIEWER_ID = "user-0"` in `DashboardLayout` (avatar, notifications).
  - `demoParticipant`, `demoOrganizer` (= `organizerProfiles[0]`), `demoRecruiter`.
  - `getCurrentInvestor()` is a module variable.
- In every role, the header avatar, name and notification count are user-0's.

**Supposed to be:** one acting user per role, chosen at role entry (or a fixed persona per role), exposed through one reactive hook (`useViewer()`), and used by every page, store and guard.

**Findings:**
- **P0:** Every role shows user-0's avatar and notifications (01).
- **P1:** `getCurrentInvestor()` isn't reactive. Pages that read it don't update when it changes (05 §2, §4).
- **P1:** Owner guards compare against `demoOrganizer.userId` directly. Only 2 of 9 organizer routes check (03).
- **P1:** **No role gating on routes.** Any role can open `/organizer/*`, `/recruiter/*` and `/investor/*`. `DashboardLayout` only checks that *a* role exists.
- **P1:** "Switch to organizer/participant mode" changes the role but not the route. You stay on a page that belongs to the other role.
- **P2:** No ownership checks on investor tracking or ROI, or recruiter pages, by id (05).

---

## B. Navigation and information architecture

**What it is now:** a header with logo, role badge, Search, Bell and an avatar menu (Profile, Settings, Switch mode, Sign out). **There's no primary navigation for any role.** Pages are reached through dashboard card links, the command palette or deep links.

**Supposed to be:** a per-role nav (sidebar on desktop, bottom bar or drawer on mobile) listing that role's core pages, with active state and count badges. There should be an event switcher for organizers.

**Findings:**
- **P0:** Unreachable or nearly unreachable pages:
  - Inbox (01)
  - Organizer Create Event
  - Template Library
  - Organizer events list (03)
  - Participant Event Feed and History (02)
- **P0:** Organizer Dashboard → Event Dashboard has no link (03).
- **P1:** Team matching links omit `?eventId=` (02). Several "View all" links point at another role's route (01).
- **P1:** Cross-role leakage: recruiter "View project" → `/participant/submissions/:id`. Organizer "Share with sponsors" → an organizer-area URL (03, 04).
- **P2:** No breadcrumbs or back links on deep pages (tier detail, tracking, candidate detail, judging).
- **P2:** No `document.title` updates anywhere. Every tab reads the same title, and browser history is unreadable.

---

## C. State and reactivity architecture

**What it is now:** two patterns are mixed.
1. Zustand stores: invites, notifications, investments, judging, interview requests, shortlist, playbook.
2. Direct mutation of module-level seed arrays (`teams`, `events`, `broadcastItems`, `messageTemplates`, `users`, `participantProfiles`, `investorProfiles`, `event.sponsors`), with local `version` counters to force re-renders.

**Supposed to be:** one session data layer. Every entity the demo mutates lives in a store (or one store with slices), and every write goes through an action that also emits the runtime side-effects: notifications, feed items, confetti triggers.

**Findings:**
- **P1:** Writes through pattern 2 aren't visible to other mounted components:
  - auto-group teams
  - roster assignments
  - broadcasts
  - templates
  - confirmed sponsors on Event Detail
  - edited event fields
  - new events
  - QR-signup users
- **P1:** **Static indexes built at module load:**
  - The command palette Fuse index (01).
  - Recruiter `CITIES`/`EVENT_IDS` (04).
  - Investor `sponsorable` memo with `[]` deps (05).
  - Recruiter `CANDIDATES` (04).

  Anything created during the session is invisible to search and filters.
- **P1:** The `currentTeamId` bug class (global, single field) is **still written** by auto-grouping and roster assign (03), even though the readers were fixed. `currentTeamId` should be removed or derived per event, so nobody can write it again.
- **P1:** Team "complete" rules are inconsistent:
  - Roster: ≥2 members.
  - Auto-group: ≥2, but targets 3.
  - Roster dialog copy: "typical team of three".
  - Event Dashboard counts only `complete` teams, while the roster shows forming teams too.

  There should be one `teamRules` module.
- **P2:** Two sources of truth for judging (`event.leaderboard` mirror vs the store) (03 §8).
- **P2:** Decline deletes investment records instead of marking them `declined` (03, 05).

---

## D. Runtime notifications and cross-persona loops

**What it is now:** notifications are seeded for user-0 only (01). No action in the app creates a notification at runtime.

**Supposed to be:** Hyfe's thesis is a *connected* platform. Every cross-persona action should land on the other side:

| Action | Should notify |
|---|---|
| Organizer posts a broadcast | Registered participants |
| Organizer auto-groups or assigns | Grouped participants |
| Organizer publishes the leaderboard | Participants on the event, invited judges |
| Organizer accepts or declines sponsorship | That investor |
| Investor expresses interest | The organizer |
| Recruiter requests an interview, sends a mass message | The candidate(s) |
| Participant accepts or declines an interview | The recruiter |
| Organizer invites a judge (UI missing) | The recruiter |
| Team invite sent, accepted or declined | The other party |

**Findings:**
- **P0/P1:** None of these generate notifications. Combined with A (one viewer id), switching roles never shows the other side's reaction. **The core demo story ("one connected platform across personas") can't be seen in the running app.**
- **P1:** The mass message delivers nothing (04). Judge invitations can't be created (04).

---

## E. Seed realism and data honesty

- **P1:** Invented series are shown as real: the organizer dashboard's `registrationRamp` (03 §3).
- **P1:** ROI and sponsor metrics are seed snapshots unrelated to event reality. Runtime-confirmed sponsorships get zeros and empty ledgers (05).
- **P1:** "Attendance" is registration (03 §11). Pending interest is "deployed ₹" (05).
- **P1:** Submission content is boilerplate (02). Trust "connect" reveals zeros and never recomputes (02).
- **P2:** `Team.members.role` is filled with `skills[0]`, so "role" means "skill" (04).
- **P2:** Whether the demo organizer is a first-timer depends on the seed (`cityTier >= 3` for `organizerProfiles[0]`) (03). The headline personas (first-time tier-3 organizer, the demo participant, the demo recruiter, the demo investor) should be **pinned, hand-written records**, not RNG output, so the demo story is stable.
- **P2:** The rng-ordering fragility means any new seed code must avoid `rng()`. That's a maintenance trap. Hand-authored demo records appended after generation would avoid it.
- **P2:** `followedEvents`, `focusAreas`, `savedSearches` and `ref=organizer` are modelled but unused (04, 05).

---

## F. Visual system vs Style Guide

**Style Guide yardstick:** High Contrast · Fresh · Modern · Simple · Minimal Structure · Maximal Polish. Lime accent used sparingly. Flat, no card-in-card. Hover and press on every interactive element. Animated route and list transitions. Skeletons. Confetti only for the 3 moments. Dark mode inverts.

| Rule | Status | Evidence |
|---|---|---|
| Flat, no card-in-card | ❌ Broken almost everywhere | Every page is a Card stack. Bordered tiles inside Cards (Event Dashboard tools). Single-line Cards (Portfolio total). |
| Lime accent sparingly, on what matters | ⚠️ Misapplied | The accent sits on controls (the underserved toggle Card, `border-primary` selection) rather than on hero numbers or key status |
| Hover + press states | ⚠️ Partial | Most custom links have hover underline or border only. No press or active feedback. Linked cards have border-colour hover only. |
| Route transitions | ❌ Missing | `motion` is installed but used only on Landing and SplitHeading |
| List transitions | ⚠️ Partial | auto-animate is used on auto-grouping, playbook and shortlist only |
| Skeleton loading states | ❌ Missing | No `Skeleton` usage in any page. The lazy About route has a Suspense fallback only. |
| Confetti: team fully forms | ✅ | `ParticipantMyTeam.tsx` |
| Confetti: event's first sponsor | ❌ | Missing (03 §9) |
| Confetti: investor QR signup | ❌ | Missing (03 §10) |
| Dark mode inverts | ❌ No toggle | `.dark` tokens exist in `index.css`, but no theme provider or toggle is wired (`next-themes` is used only by the sonner wrapper). Hard-coded amber colours on the tracking page bypass tokens. |
| High contrast | ⚠️ | `var(--border)` and `var(--muted)` used as chart fills are nearly invisible (03 §2, 05 §3) |

**Other visual findings:**
- **P2:** Raw enums are shown as UI text (`registration-open`, `interested`, `forming`) in badges across the organizer, recruiter and investor pages. There should be one `statusLabel()` map.
- **P2:** Charts have no tooltips, inconsistent axes and colour-only encoding.
- **P2:** Empty states are inconsistent. Some have a page header, a CTA and an explanation, and others are a lone centred Card with no header (auto-group, portfolio, shortlist, judging).
- **P2:** Dates are formatted three different ways (`en-IN` short, default `toLocaleDateString()`, ISO). There should be one `formatDate` helper, and `date-fns` is already installed.
- **P3:** External images (DiceBear avatars, picsum covers) need network access. The demo breaks offline or on a slow conference Wi-Fi, and there's no fallback cover image.

---

## G. Responsiveness

- **P2:** Data tables with 4–5 columns (roster, interview requests, portfolio, template library, the shortlist compare) have no mobile collapse or horizontal scroll container.
- **P2:** Filter toolbars (talent directory, investor discovery) wrap raggedly. There's no mobile filter sheet, though `vaul` is installed for drawers and unused.
- **P2:** No mobile navigation, since there's no navigation at all (B).
- **P3:** The header crowds on narrow widths (Search button with text, bell, avatar and role badge).

---

## H. Accessibility

- **P2:** No `prefers-reduced-motion` handling for Lenis smooth scroll, motion animations, auto-animate or confetti.
- **P2:** Colour-only encodings: trust score colour, chart reached/not-reached, the selected card border.
- **P2:** Several Selects have no label association (interview dialog, investor discovery). Disabled tool tiles are `div`s with opacity.
- **P2:** The avatar menu trigger is a bare `<button>` with no `aria-label`.
- **P2:** No `aria-live` announcements for async-feeling changes. Toasts cover some, but not filter result counts.
- **P3:** The judging inputs' `aria-invalid` is set imperatively through the DOM, outside React state.

---

## I. Code quality and build

- **P2:** **Bundle: one 1.3 MB main JS chunk.** Every page is imported eagerly in `router.tsx`, and only About is lazy. recharts, reactflow (About only), Fuse, the QR code and motion all ship in the main chunk. Lazy-load per role route group.
- **P2:** Unused or under-used dependencies:
  - `vaul`, `embla-carousel-react`, `react-day-picker`: no usage found outside `components/ui`.
  - `react-hook-form`, `zod`: only Landing and Onboarding, while the bigger forms (EventForm, templates, QR signup) hand-roll validation.
  - `cn` (a separate npm package alongside the local `cn` util), worth checking.
- **P2:** Duplicated logic:
  - Token resolution in three places (feed preview, composer, mass message).
  - Shortlist and interview actions in Profile and Candidate Detail.
  - Create and Edit save paths.
  - Two sponsor-report implementations.
- **P2:** Validation styles are inconsistent. Toast-only, a top-of-form string list and per-field are all used. Pick per-field validation via react-hook-form + zod everywhere.
- **P3:** Many header comments still reference `openspec/changes/...` paths, but all changes are archived under `openspec/specs/...`.
- **P3:** `Date.now()`-based ids everywhere. They collide if two are created in the same millisecond inside loops; auto-group appends the index, so it's fine there.
- **P3:** `data-testid` attributes are inconsistent (some pages have them, most don't). Keep them or drop them consistently.

---

## Root-cause → findings map (for planning)

| Root cause | Closes findings in |
|---|---|
| A. A `useViewer()` identity per role + route role-gating + owner guards | 01 (P0 identity), 03 (6 guards), 05 (ownership, reactivity) |
| B. A per-role nav + organizer events list and switcher + fixed cross-role links | 01, 02 (orphaned pages, `eventId`), 03 (4 P0s), 04, 05 |
| C. A single session data layer (stores for teams, events, broadcasts, templates, sponsors) + live indexes + `currentTeamId` removal + `teamRules` | 01 (palette), 02, 03 (most P1 reactivity), 04 (static filters), 05 (static discovery) |
| D. A notifications emitter inside every store action | 01 (runtime notifications), 02, 03, 04 (interview, mass message), 05 |
| E. Pinned hero personas + derived metrics (ledger/ROI on confirm) + honest labels | 02 (trust, submissions), 03 (ramp, attendance), 05 (₹ deployed, ROI) |
| F. Design pass: flat layouts, status labels, skeletons, route transitions, dark toggle, the 2 missing confetti moments | Every file's Visual section |
| G/H/I. Responsive tables, reduced motion, code splitting, shared helpers | Every file's Quality section |
