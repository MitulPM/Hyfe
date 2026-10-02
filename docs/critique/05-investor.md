# Critique 05: Investor / Sponsor (6 specs)

This critique judges each spec against what Hyfe is **supposed to be** for an investor or sponsor: **discover credible hackathons, especially in underserved tier-3/4/5 cities, back them at a clear tier, watch the money do what was promised, and see the return.** This persona is the money side of the MLH-Fellowship mechanism that Hyfe opens to independent organizers.

Severity scale as in 03/04.

---

## Persona-level verdict (investor)

The investor flow **runs end-to-end**: discover → event → tiers → interest → organizer accepts → portfolio → tracking → ROI. That's thanks to the shared `useInvestmentsStore` and `current-investor`. The transparency disclosure on tracking is honest and well placed. But:

- **P1: Interest and investment are conflated.** "Interested" records count as **₹ deployed** on the dashboard and in the portfolio, and they open a tracking page with an empty ledger ("Milestones reached: 0 of 0" over an empty chart).
- **P1: Investor matching uses no investor data.** `focusAreas` exists on every investor profile and is collected at QR signup, but nothing uses it. Discovery, dashboard matches and organizer-side matching all ignore it.
- **P1: No "first sponsor" or "QR signup" confetti** (two of the three Style Guide moments; see 03).
- **P1: Silent outcomes.** A decline deletes the record, so the investor's portfolio row vanishes. An accept creates no notification. The investor learns nothing.
- **P2: The investor has no navigation.** Portfolio and discovery are reachable only through dashboard links, and the tier page only through the Event Detail action bar.
- **P2: Visual sameness.** Every page is a Card stack with one bar chart. There's no money-forward visual language (deployed vs committed, milestone timeline), even though this persona cares most about polish and credibility.

---

## 1. investor/event-discovery

**Supposed to be:** a deal-flow browser. Credible, sponsorable events, filterable by region tier, theme, mode and size, ranked by fit to the investor's focus areas, with each card showing what the investor needs to decide (audience, tiers from ₹X, organizer track record, sponsors so far).

### Technical
- **P1:** `sponsorable` is memoised with `[]` deps over the module-level `events`. Events created this session (organizer Create Event) never appear until remount. It's the static-index bug class (00).
- **P2:** `"live"` (the hackathon is running right now) counts as sponsorable. Committing money to an event that's mid-hackathon, when the sponsor perks (logo placement, talks, booth) have already been missed, is questionable. Either drop it or label it "Running now: late-stage sponsorship".
- **P2:** No ranking at all. Results come in seed order. There's no fit to `focusAreas` and no sort (by deadline, size, cheapest tier).
- **P2:** Filter state is local `useState`, not in the URL (recruiter uses the URL). Back-navigation from an event loses the filters, and the two personas' filter patterns are inconsistent.
- **P3:** The city list is computed from sponsorable events only. That's fine, but it mixes tier labels in the card but not the filter (no tier filter beyond the underserved toggle).

### User persona
- **P1:** Cards link to the **public Event Detail**, not the tier page. The investor has to find "View sponsorship tiers" in the action bar, which has **two identical actions** ("View sponsorship tiers" and "Express interest" both go to the same URL). That's confusing and redundant.
- **P2:** Cards don't show the starting tier price, the sponsors-so-far count, the organizer, the dates or the theme. "Registered of capacity" is the only decision signal.
- **P2:** No "already backed / interest sent" marker on cards.
- **P2:** No save or follow action, even though `followedEvents` exists on `InvestorProfile` and is never used.

### Visual
- **P2:** The underserved toggle is a full-width `border-primary` Card: a heavy accent on a filter, while event cards get nothing. The accent should highlight the content (an underserved badge), not the control.
- **P2:** Event cards have no cover image, though events have `coverImage`. It's a text-only list.
- **P3:** The Select triggers have no labels or aria-labels (they rely on a placeholder that disappears once a value is chosen as "All …").

### Quality
- **P3:** The header comment explains a deviation from "the task's literal wording". That's build-process commentary, not code documentation.

---

## 2. investor/sponsorship-tier-detail

**Supposed to be:** a clear pricing page for one event. Tiers are compared side by side with perks, the audience is shown (registrants, skill mix, region), and the investor expresses interest in one tier, can switch while it's pending, and sees status through to confirmed.

### Technical
- **P1:** "Unavailable" shows for **every other tier once one is confirmed**, with no explanation. It also shows (wrongly) in a state that can't occur. Readable but opaque: it should say "You're confirmed at Growth".
- **P2:** It subscribes to `version` and then destructures the whole store (`useInvestmentsStore()` without a selector), which re-renders on every store change. That's harmless, but redundant with the version subscription.
- **P2:** `getCurrentInvestor()` is a module variable, not reactive state. If the investor identity changes (QR signup) while this page is mounted, it won't update.
- **P2:** Tiers have no capacity. Unlimited investors can pick "Anchor".
- **P3:** There's no withdraw-interest action.

### User persona
- **P1:** No audience context on the page (registrant count, skill or region mix, past results). The investor is asked to pick a price with no information about what they're buying.
- **P2:** No organizer info and no link to the organizer's company or profile page.
- **P2:** After expressing interest there's no next-step copy ("The organizer will review — you'll see it in your portfolio"), and no link to the portfolio.
- **P2:** No back link to the event.

### Visual
- **P2:** Three equal Cards. No "recommended" tier emphasis and no visual price ladder. The perks are `·`-prefixed text lines, not check icons. For a pricing page this is the opposite of "maximal polish".
- **P2:** On fewer or more than 3 tiers, `sm:grid-cols-3` leaves gaps or wraps awkwardly.
- **P3:** Selected-tier emphasis is `border-primary` only.

### Quality
- Store logic (one investment per investor per event, an in-place tier switch, confirmed records immutable) is clean and well commented.

---

## 3. investor/investment-tracking-dashboard

**Supposed to be:** the transparency concept. For a confirmed sponsorship, it shows how the money is being spent against milestones, honestly disclosed as illustrative.

### Technical
- **P1:** Reachable for **"interested"** investments (the portfolio links every non-past row here). `expenseLedger` is `[]` for those, so the page shows "Milestones reached: 0 of 0" and an empty chart. It should show a "Pending organizer confirmation" state.
- **P1:** No ownership check. Any investment id renders for whichever investor is active.
- **P1:** When the organizer confirms, the ledger is never generated. A newly confirmed sponsorship (created this session) shows an empty tracker forever. Only seeded records have ledgers.
- **P2:** Ledger rows use `key={i}`, with no dates and no percentage of the total.
- **P2:** The chart encodes "reached" by colour only (`--primary` vs `--muted`). `--muted` is nearly invisible on the card background, and colour alone fails accessibility.

### User persona
- **P2:** No "next milestone" or timeline framing. The investor wants "where are we now", not a bar chart of amounts.
- **P2:** No link to the event, the ROI report (if past) or the organizer contact.
- **P3:** No total shown (₹ spent of ₹ committed).

### Visual
- **P2:** The amber disclosure uses raw Tailwind amber colours outside the design-token system. In dark mode, `bg-amber-500/5` against the inverted palette needs checking. A `--warning` token should exist.
- **P2:** A vertical milestone timeline would carry the concept far better than a bar chart plus a list that repeats the same data.

### Quality
- The disclosure is load-bearing and correctly protected by the comment. Keep it.
- **P3:** The header comment references `openspec/changes/...` paths that are now archived.

---

## 4. investor/portfolio-view

**Supposed to be:** everything this investor backs: committed vs pending, by status and region, with clear routes to tracking (active) and ROI (past), and an impact summary (underserved reach).

### Technical
- **P1:** "₹X across N events" sums `amountMock` over **interested + confirmed** investments, so pending interest is shown as deployed money. The dashboard widget has the same bug.
- **P1:** Declined interest is deleted by the organizer action (03), so a row disappears with no "declined" status or history.
- **P2:** `getCurrentInvestor()` isn't reactive (see §2).
- **P2:** Routing: past → ROI, else → tracking. Interested + past (never confirmed) routes to an ROI report full of zeros (`roiSnapshot` zeros for new records).
- **P3:** `cursor-pointer` sits on the whole TableRow, but only the title is a link. Clicking elsewhere on the row does nothing.

### User persona
- **P1:** No split between "Committed" and "Pending interest".
- **P2:** No impact framing: no underserved events backed, no builders reached, no cities. That's Hyfe's thesis, and the investor's reason to be here.
- **P2:** No filter or sort, and the status badges show the raw enum.

### Visual
- **P2:** The total is a Card with only a CardHeader (a whole card for one line). The table has no event thumbnails or city or tier columns.
- **P2:** The empty state has no page header.

### Quality
- Small and clear, apart from the money-semantics bug.

---

## 5. investor/roi-report

**Supposed to be:** proof of return for one sponsorship: reach, engagement, leads, standout teams and talent seen, credible and shareable. It's the mirror of the organizer's sponsor report.

### Technical
- **P1:** The **organizer's "sponsor view" report and this ROI report are two different pages showing different numbers.** The organizer view aggregates every sponsor's snapshot, and this shows one investment's. A sponsor who gets the organizer's share link lands in the organizer area (03 §11). Pick one: the investor ROI report *is* the sponsor view, and the organizer's share link should point here (or to a public report route).
- **P1:** The metrics are seed snapshots unrelated to event reality (registrations, teams, broadcasts). A newly confirmed sponsorship gets all zeros.
- **P2:** Impressions (thousands) and leads (tens) share one linear bar chart, so leads are invisible. The chart adds nothing the three big numbers don't say.
- **P2:** No ownership check.

### User persona
- **P1:** No standout teams or talent (the leaderboard top 3 and finalists linking to profiles), although the organizer report has them. For an investor, the talent is the return.
- **P2:** No cost-per-lead or per-impression framing (₹ / lead), which is the number a sponsor actually reports internally.
- **P2:** No export or share.

### Visual
- **P2:** Two Cards (numbers + a redundant chart). It should be a one-page report with a hero ROI line, a podium and a quote. The same "doesn't look like a report" issue as 03 §11.

### Quality
- **P3:** The not-yet-available state is good. The header comment's openspec path is stale.

---

## 6. investor/dashboard-widgets

**Supposed to be:** the investor's home: portfolio summary (committed vs pending), new matching events by focus area and region, responses from organizers, and reports ready to read.

### Technical
- **P1:** "Portfolio ₹X" includes pending interest (same as §4).
- **P1:** "New matching events" are just the first 3 underserved, non-past events. There's no focus-area matching and nothing is "new". The label overclaims, unlike the recruiter dashboard, which carefully avoids that.
- **P2:** "across N events" counts investments, not distinct events. That's equivalent under the one-per-event rule. Fine, but fragile.

### User persona
- **P1:** No widget for organizer responses (accepted or declined) or for "reports ready" (past confirmed investments).
- **P2:** There's no portfolio link when the investor has investments. It only appears in the empty state.

### Visual
- **P2:** Two half-width Cards. Sparse compared with the organizer and recruiter dashboards. No event imagery, no accent on the hero number.

### Quality
- Correctly reads the live store.

---

## Investor summary

| Severity | Count (approx.) | Themes |
|---|---|---|
| P0 | 0 | The flow is reachable end to end |
| P1 | ~20 | Interest counted as deployed money, tracking/ROI shown for unconfirmed records, no ledger or ROI generated for runtime confirmations, `focusAreas`/`followedEvents` unused, "new matching" overclaims, two divergent sponsor reports, no ownership checks, silent accept/decline, static discovery list, discovery cards bypassing the tier page with duplicate actions |
| P2 | ~30 | Pricing page polish, no audience context, raw amber colours outside tokens, colour-only chart encoding, URL-less filters, no impact framing, Card-only layouts |
| P3 | ~8 | Stale openspec comments, row cursor, labels |
