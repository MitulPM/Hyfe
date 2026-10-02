# Critique 04: Recruiter (7 specs)

This critique judges each spec against what Hyfe is **supposed to be** for a recruiter: **cross-event, proof-of-work hiring signal**. The recruiter isn't limited to the events their company sponsored, which is the MLH-Fellowship gap Hyfe opens. They find builders by skill, city and *demonstrated hackathon performance*, compare them, reach out, and judge events to see talent up close.

Severity scale as in 03: P0 breaks the loop or makes something unreachable; P1 is wrong, a spec violation or a broken flow; P2 is UX or visual; P3 is polish.

---

## Persona-level verdict (recruiter)

The recruiter side is the **most internally coherent persona**. URL-driven filters are shared between the directory and the mass message. The shortlist and interview stores are reactive. The recency of "top performers" is actually computed. But:

- **P1: The recruiter↔participant loop is one-sided.** Interview requests are answered by the *recruiter* ("Mark scheduled / Mark declined"). The participant's real answer lives only in the Inbox, which is unreachable (see 01). Mass messages deliver nothing, not even a notification. From the participant's chair, recruiter interest is invisible.
- **P1: Hyfe's differentiator is missing from the filters.** There's no "underserved region / city tier" filter and no experience-level filter. The product thesis is reaching tier-3/4/5 talent that walled networks miss, and the recruiter can't filter for it.
- **P1: "Proof of work" is thin.** Candidate signal is a trust number, a placement badge and a link to a submission page in the *participant* area, with boilerplate content (see 02). There's no project gallery, tech stack or judge score.
- **P2: There's no recruiter navigation.** The same IA gap as everywhere (01). The shortlist is reachable only from a directory button, and interviews from Candidate Detail after a request exists, or through the command palette.
- **P2: Card grids and tables throughout.** Flat but generic. There are no skeletons, and no list transitions except on the shortlist.

---

## 1. recruiter/talent-directory

**Supposed to be:** a fast, cross-event search over every builder on Hyfe, with structured filters (skill, city, region tier, experience, trust range, event, outcome) and fuzzy text search. Results lead with the hiring signal, and the filter state is shareable and reusable.

### Technical
- **P1:** `CITIES` and `EVENT_IDS` are computed **at module load** from the seed. Participants or events created during the session (QR signup, a new event) never appear in the filters. It's the same static-index bug class as the command palette's Fuse index (01).
- **P1:** `EVENT_IDS` comes only from `pastHackathons`. Events currently running or open (where a recruiter most wants to scout) can't be filtered on. The option label also doesn't distinguish past from current.
- **P2:** There's no validation that `scoreMin ≤ scoreMax`. Typing min 80 / max 20 silently returns zero, and the empty state blames "these filters" generically.
- **P2:** Every keystroke in search writes the URL (`replace: true`, so no history spam). That's fine, but Fuse is rebuilt on every render because `resolveTalent` constructs `new Fuse` per call. It's cheap at seed size, but it scales poorly.
- **P2:** Skills match with OR within the category. A recruiter looking for "React **and** Node" can't express AND. The spec says OR, but that's a weak choice for hiring.
- **P3:** No sort control. Results come in seed order unless a query is typed, then in Fuse score order. They should sort by trust or placement by default.
- **P3:** No pagination or virtualization (fine at seed size, but noted).

### User persona
- **P1:** No region-tier, underserved or experience filter (see the verdict).
- **P1:** No **"Save this search"** action, even though the dashboard has a "Saved searches" widget and `savedSearches` exists in the data model. The widget can never show anything but the seed.
- **P2:** No outcome filter (Winner / Finalist), although `bestHackathon` already ranks outcomes. "Show me winners in Lucknow" is the archetypal query.
- **P2:** Result cards don't offer quick actions (shortlist ☆, request interview). Every action needs a click-through to the detail page.
- **P2:** The skill chip row lists *every* skill in the pool as a full-width wall of buttons. Collapse it into a multi-select combobox with chips.

### Visual
- **P2:** The filter bar wraps unevenly. Inputs of mixed widths (search max-w-xs, city w-40, event w-56, two w-16 number inputs) give a ragged toolbar on mid widths. On mobile there's no filter sheet or drawer.
- **P2:** The trust number is a coloured badge with no label. A first-time viewer can't tell what "73" is.
- **P3:** The whole card is a `Link` wrapping a `Card`. The hover is a border colour only, with no press state.

### Quality
- **P3:** `standoutResult` uses `getEvent()` per card per render. That's fine.
- **P3:** The empty state duplicates the "Clear filters" button already in the toolbar.

---

## 2. recruiter/candidate-detail

**Supposed to be:** one page that makes the hiring case: who they are, verified signal (trust breakdown), what they built (projects), how they work (roles across teams), how they placed. Shortlist, interview and message actions are one click away.

### Technical
- **P1:** "View project" links to `/participant/submissions/:id`, a **participant-area route**. The recruiter leaves their own layout and context, and the page there shows a member-only Edit button when the viewer is on the team (`isMember`), using participant identity logic. Projects need a role-neutral read view.
- **P1:** `onRequestInterview` silently attributes the request to `fastTrackEventId(candidate)` (best placement, else any registration, else `""`). If the candidate has no events, the request is created with `eventId: ""`. The Interview Requests table then shows "—", and the Inbox thread context breaks.
- **P2:** The trust breakdown shows `*Shown` values. If the seed's "Shown" fields are zeros for unconnected profiles, the 02 trust-score bug class (zeros revealed) repeats here once a participant connects at runtime, because the score never recomputes.
- **P2:** `roleSummary` reads `Team.members.role`, which auto-grouping and the roster fill with `skills[0]`. "Played React in 3 of 5" reads as a skill, not a role.
- **P3:** "Not found" handling is good. The page has no `<title>` or document title update (that's app-wide; see 00).

### User persona
- **P1:** No way to message just this one candidate. The mass composer only takes a filter query, so a single-person message isn't possible.
- **P1:** No project content inline (name, one-liner, stack, demo/repo links, judge score). The recruiter has to leave the page to see any work.
- **P2:** No private recruiter notes or tags on the candidate.
- **P2:** Interview requests get no note or event choice here. The full dialog lives only on the Interview Requests page, so the two entry points behave differently.
- **P2:** There's no "similar candidates".

### Visual
- **P2:** Card-in-page stacking (trust Card, history Card). The trust breakdown is three small text columns, with no visual weighting or radial or bar representation. That's a missed "maximal polish" moment for the single most important number.
- **P3:** Outcome badges: Winner is `default`, everything else is `secondary`. Finalist and Runner-up aren't distinguished.

### Quality
- **P3:** Shortlist and interview logic is duplicated between `Profile.tsx` and this page (the same store calls and toasts).

---

## 3. recruiter/shortlist

**Supposed to be:** the recruiter's working pipeline. Saved candidates with notes and stage, side-by-side comparison on the dimensions that matter, and bulk next actions.

### Technical
- **P2:** Compare shows only trust, skills and experience. Hackathon outcomes, wins, role pattern, city or region tier, and GitHub/LinkedIn signal (the data that differentiates candidates) are missing.
- **P2:** The `comparing` toggle stays true when selection drops below 2, then reappears unexpectedly when a second candidate is re-selected.
- **P2:** The shortlist store is seeded from `demoRecruiter.shortlist` and not written back. It's consistent with the session model, but Profile, Candidate Detail and the Dashboard read different sources (the dashboard has no shortlist widget at all).
- **P3:** Remove has no undo, which is cheap to add with a sonner action.

### User persona
- **P1:** No bulk actions on the selection: "Message selected", "Request interviews". Comparison is a dead end.
- **P2:** No pipeline stage (saved → contacted → interviewing) and no notes.
- **P2:** Not reachable from the dashboard. There's no shortlist count widget.

### Visual
- **P2:** The compare table sits inside a Card above the grid, pushing the grid down. A sticky compare tray or a dedicated compare view would read better.
- **P2:** Selected cards use `border-primary` only. That's a subtle selection state, with no background tint.
- **P3:** The empty state is a lone centred Card with no page header.

### Quality
- Clean. Selection pruning (`activeSelection`) is correctly derived.

---

## 4. recruiter/interview-requests

**Supposed to be:** fast-track outreach. The recruiter requests, the **candidate** accepts or declines, scheduling happens, and both sides see the same status in real time.

### Technical
- **P1:** **The recruiter sets the candidate's answer.** "Mark scheduled / Mark declined" belong to the participant (or to a scheduling step after acceptance). The participant side exists only in the Inbox, which is unreachable from navigation (01), so in practice the recruiter role-plays both sides.
- **P1:** No notification is created for the participant when a request is sent.
- **P2:** The status model has no `accepted` state, and no proposed times or scheduled time. "Scheduled" carries no date.
- **P2:** `STATUS_ORDER` sorts by status only. There's no `createdAt` on requests, so recency can't be shown or sorted.
- **P2:** The `NewRequestDialog` candidate Select lists **every participant** in one unsearchable Radix Select. It's unusable past a few dozen names. It should be a searchable combobox.
- **P3:** Labels on the Candidate and Event selects aren't associated with them (`<Label>` without `htmlFor`). They rely on `aria-label`.

### User persona
- **P1:** You can't withdraw a request, and declined is terminal for that row (re-send is allowed only through a new request).
- **P2:** No filter tabs (Requested / Scheduled / Declined). The header shows counts but they aren't clickable.
- **P2:** The note is truncated in the table and visible only as a `title` tooltip.

### Visual
- **P2:** A 5-column table on mobile with no responsive collapse.
- **P3:** The "—" placeholder in the actions column is visual noise.

### Quality
- **P3:** `id: interview-${Date.now()}-${participantId}` is fine for the demo.

---

## 5. recruiter/mass-message-composer

**Supposed to be:** reach a filtered cohort in one go, personalised with tokens and previewed per recipient. It lands in each candidate's inbox and notifications, and is tracked afterwards.

### Technical
- **P1:** **Nothing is delivered anywhere.** No notification, no inbox thread, no record. The page itself says "Demo only — nothing was actually delivered." Every other mock action in Hyfe (invites, interest, interview requests) writes to a session store, so this is the one action whose effect is simulated by text alone. It breaks the "connected platform" demo.
- **P1:** It can't be launched from the shortlist (the most natural cohort). The composer only accepts directory filters.
- **P2:** With no filters it targets "everyone on Hyfe". That's allowed with only a subtitle warning, and needs a confirm step.
- **P2:** Token handling is a separate `resolveName` from the broadcast composer's resolver. Unknown tokens render raw with no warning. There should be one shared token resolver (see 03 and 01).
- **P3:** There's no sent history, so after leaving the page there's no record a message went out.

### User persona
- **P2:** The preview shows only the first recipient. There's no "preview as…" cycling.
- **P2:** No templates for recruiter outreach, although the organizer has a template library.
- **P2:** Nothing guards against a re-send to the same cohort (sending is single-use per mount only).

### Visual
- **P2:** The recipient chips cap at 12 plus "+N more", which is good. The preview is a Card under the textarea, and side-by-side on desktop would read better.
- **P3:** The sent confirmation Card uses `border-primary`. That's fine, but it's the only success moment, and it has no motion.

### Quality
- Clean, well-reasoned reuse of `resolveTalent`.

---

## 6. recruiter/judge-invitation

**Supposed to be:** a recruiter invited by an organizer to judge sees the invite, accepts it, scores teams with full project context, and gets privileged early sight of talent: a key recruiter value in the MLH model.

### Technical
- **P1:** Invitations are static seed data. The organizer has **no UI to invite a judge** (none of the organizer judging, event dashboard or roster pages invites), so the invite side of the loop doesn't exist.
- **P1:** Scores overwrite the organizer's, because there's one score per team (see 03 §8). A recruiter judge and the organizer clobber each other.
- **P2:** There's no accept or decline for the invitation itself. Being invited equals being a judge.
- **P2:** The page isn't gated by event status. You can "judge" a registration-open event with no submissions.

### User persona
- **P1:** The judge sees team names and member counts only. There's no submission content, no members and no link to the candidates. The recruiter value ("see talent up close") is lost: judging should link each team's members to Candidate Detail.
- **P2:** No judging instructions or rubric from the organizer, and no deadline.
- **P2:** The not-invited state is well handled (it lists the events where you *are* invited).

### Visual
- Inherits all JudgingPanel visuals (03 §8).

### Quality
- Good reuse of `JudgingPanel` with `canPublish={false}`.

---

## 7. recruiter/dashboard-widgets

**Supposed to be:** the recruiter's morning view. Fresh top performers (cross-event), saved searches with new-match counts, pipeline status (shortlist, interview responses) and judging invites.

### Technical
- **P1:** "Saved searches" renders a **bare number** (`demoRecruiter.savedSearches.length`) or an empty message. No labels and no links. Saved searches can't be created anywhere (§1).
- **P2:** The top-performers recency logic is correct and honest (with a good fallback label). It ranks by trust score, not by how they placed in that recent event. "Top performers this week" should prefer placement.
- **P2:** The judging-invitations badge shows the raw status enum.

### User persona
- **P1:** No pipeline widgets: shortlist count, interviews awaiting response, recently scheduled.
- **P2:** No "new since last visit" framing anywhere.

### Visual
- **P2:** Three Cards with mixed density: a rich list, a bare number, a list. The "Saved searches" card is visually empty and looks broken.
- **P3:** Performer rows use underline-on-hover for the whole row. A row hover background would read better.

### Quality
- Clean, and `getRecentTopPerformers` takes an injectable `now`, which is good.

---

## Recruiter summary

| Severity | Count (approx.) | Themes |
|---|---|---|
| P0 | 0 | All routes are reachable somehow (through the directory, palette or dashboard) |
| P1 | ~17 | One-sided interview loop, mass message delivers nothing, no organizer-side judge invite, judge scores overwrite, the region/experience filter missing (the product thesis), no saved-search creation, project links into the participant area, static filter option lists, `eventId: ""` requests, no single-candidate message, no shortlist bulk actions |
| P2 | ~30 | Unsearchable candidate Select, filter toolbar layout, thin compare, no pipeline stages or notes, raw enums, tables on mobile |
| P3 | ~10 | Duplicated shortlist/interview logic in Profile, label associations, sort defaults |
