# UI/UX Audit (2026-10-02)

**Method:** a Playwright harness (`qa/audit.mjs`) visited **52 routes × 3 variants** (desktop light, desktop dark, mobile light) across the public pages and all four roles: 156 captures. For each it recorded:
- full-page screenshots (`qa/screenshots/`, git-ignored)
- console errors
- axe-core accessibility violations (desktop light)
- horizontal overflow
- broken images
- interactive-element counts
- small tap targets

On top of that, a manual visual review of the screenshots against the Style Guide and UX laws. The raw data is in `qa/report.json`.

## Clean
- **No runtime errors** apart from one warning (U01).
- No horizontal overflow on mobile, no broken images, no unexpected redirects, one H1 per page (except the organizer report).

## Findings → specs

| ID | Finding | Evidence | Law / principle | Spec |
|---|---|---|---|---|
| U01 | `next-themes` injects a `<script>` React 19 warns about, on every page | console, 52/52 routes | Quality | `ux-01-theme-provider` |
| U02 | Lime is everywhere: every "Registration open" badge, active tabs, the Edit button, three identical "Express interest" buttons. It no longer marks the one thing that matters | dashboard, event header, investor packages, profile skill chips | Von Restorff; Style Guide "accent sparingly" | `ux-02-status-badge-neutral`, `ux-03-one-primary-action` |
| U03 | Trust score numbers (yellow/orange) fail contrast; most of axe's 59 color-contrast hits | talent, roster, dashboard | WCAG 1.4.3 | `ux-04-score-color-contrast` |
| U04 | ARIA errors: `aria-label` on a plain span (6), progress bars without names (2), an invalid ARIA value on the composer tabs (1), QR svg without a name (1) | axe | WCAG 4.1.2 | `ux-05-aria-fixes` |
| U05 | Bare-layout pages (landing, start, invest, public report) have no `<main>`; links inside text aren't distinguishable; focus rings on custom links are faint | axe | WCAG 1.3.1 / 1.4.1 / 2.4.7 | `ux-06-landmarks-links-focus` |
| U06 | Small tap targets on mobile: 36 on Talent, 29 on Settings, 27 on Onboarding (sm buttons and chips are 24–28px) | `smallTapTargets` metric | Fitts's law; WCAG 2.5.8 | `ux-07-touch-targets` |
| U07 | Page titles are 24px, close to section text, so hierarchy is weak; the Style Guide asks for big scale jumps | all pages | Visual hierarchy | `ux-08-type-scale` |
| U08 | Landing: a huge empty gap under the hero; sections only appear on scroll (invisible to print, link previews and full-page capture); no product glimpse above the fold | landing captures | Aesthetic-usability; first impression | `ux-09-landing-hero`, `ux-10-reveal-fallback` |
| U09 | Mobile event tabs scroll off-screen with no hint (Sponsors and Report are hidden) | organizer mobile | Discoverability | `ux-11-scrollable-tabs-affordance` |
| U10 | Data: a team member's role still shows the pre-persona skill ("AR/VR" for Aarav, whose skills are Frontend/Product); trust history says "6 entered, 3 won" above a list of 2 without explaining off-platform counts | profile, my team | Consistency; honesty | `ux-12-persona-role-sync`, `ux-13-trust-history-label` |
| U11 | Team matching with no team lists 10 "gaps": noise, not guidance | team matching | Hick's law | `ux-14-focused-skill-gaps` |
| U12 | Talent: 34 tall rows (91 interactive elements, 3,400px); the filter column scrolls away | talent | Cognitive load; Hick | `ux-15-talent-density` |
| U13 | Disabled actions look merely dim and give no reason ("Publish results" with 0 scores; "Taken" packages) | judging, packages | Error prevention; feedback | `ux-16-disabled-reasons` |
| U14 | Desktop: content sits in the left ~60% with a dead right column on dashboards and detail pages | 1440px captures | Layout balance | `ux-17-content-width` |
| U15 | Organizer report has two H1s (event header + page) | h1 check | Structure | `ux-18-single-h1` |
| U16 | Status-colored left gutters and hover states are inconsistent across lists (some rows have hover, some don't) | review | Consistency (Jakob) | `ux-19-list-row-pattern` |
| U17 | After the fixes, the audit should run again, with axe violations at 0 serious/critical | — | Verification | `ux-20-audit-gate` |

Structural issues (scattered features, the Inbox not being a chat, the organizer's eight tabs, the recruiter's four lists) are **not** fixed here. They're the subject of Product Plan v2, phases P0–P7.

## Result (after ux-01 … ux-20)

| Metric (156 captures) | Before | After |
|---|---|---|
| Console errors | 156 | **0** |
| Serious/critical axe nodes | 71 | **0** |
| Moderate axe nodes | 7 | 0 (duplicate nav label fixed after the run) |
| Small tap targets on mobile (<32px, includes inline text links) | 347 | 157 (real controls ≥40px on coarse pointers; the rest are inline text links, which WCAG 2.5.8 exempts) |
| Mobile horizontal overflow | 0 | 0 |

The visual changes were confirmed by screenshot review:
- neutral status badges
- one primary action per view (a recommended sponsorship package)
- the 30–36px type scale
- the landing first screen
- focused skill gaps
- paged talent results with sticky filters
- the event detail side rail
- consistent list rows
