# Pages

Page architecture: a shared common shell plus unique pages per role. **Core** pages are needed for the hero flow to feel real and complete end-to-end; **Secondary** pages round it out and are the first things to cut or leave as annotated wireframes if time runs short. See [Features](./Features.md) for what each page actually contains.

## Common pages (shared shell, role-aware content)

| Page | Priority | Notes |
|---|---|---|
| Landing/marketing page | Core | 4-way pitch + underserved-cities mission |
| Role entry ("continue as...") | Core | Replaces login; participant/organizer = same identity, dual mode |
| Onboarding / profile setup | Core | Role-specific fields |
| Home/dashboard shell | Core | Same skeleton, role-aware widgets |
| Event detail page | Core | Role-aware action bar (join/manage/judge/sponsor) |
| Profile page (own + public view) | Core | Same card pattern, different fields per role |
| Search/discovery page | Core | Shared filter-and-browse shell |
| Notifications center | Secondary | Deadlines, invites, interest, requests |
| Inbox / connection requests | Secondary | Interview requests, sponsor interest, contact threads |
| Settings/account page | Secondary | Profile edit, role switch, notification prefs |
| About / how it works | Secondary | Mechanic + mission explainer |

## Participant

| Page | Priority | Notes |
|---|---|---|
| Event feed (personalized suggestions) | Core | Location + skill ranked |
| Team matching / suggested teammates | Core | AI-weighted complementary-role suggestions |
| My team page | Core | Current team, pending invites, "YOUR GROUP" card |
| Event broadcast feed (viewer) | Core | Reads organizer's text/template/doc/photo/group/timer items |
| Trust score / verification page | Core | GitHub/LinkedIn connect (mocked) + score breakdown |
| Hackathon history/timeline | Secondary | Past events, badges |
| Submission/showcase page | Secondary | Project + demo, shareable |

## Organizer

| Page | Priority | Notes |
|---|---|---|
| Create/manage event | Core | Event setup form |
| Organizer dashboard | Core | Registrations, capacity, teamed vs. unteamed |
| Broadcast feed composer | Core | Compose text/template/doc/photo/group/timer items |
| Auto-grouping control | Core | Bulk-trigger matching engine, review before posting |
| Sponsor/investor matching page | Core | List needs, browse interested sponsors, generate shareable QR/link |
| Investor signup landing (from QR/link) | Core | Outside-app entry → auto-signup → event investment page |
| Message template library | Secondary | Saved templates with `{placeholder}` formulas |
| Participant roster | Secondary | Full registrant list |
| Judging/scoring + leaderboard | Secondary | Rubric input, live leaderboard |
| Post-event report | Secondary | Auto-generated ROI/summary |
| First-time organizer playbook | Secondary | Guided setup, templates, budget ranges |

## Recruiter

| Page | Priority | Notes |
|---|---|---|
| Talent directory (filterable) | Core | Location, skill, role, trust score |
| Candidate detail page | Core | Projects, GitHub, hackathon history |
| Interview requests / scheduling | Core | 1:1 fast-track action |
| Shortlist page | Secondary | Saved candidates |
| Mass-message composer | Secondary | Template send to filtered cohort |
| Judge invitation / judging view | Secondary | Recruiter-as-judge at an event |
| Company profile page | Secondary | Public-facing recruiter/company page |

## Investor / Sponsor

| Page | Priority | Notes |
|---|---|---|
| Event discovery/browse | Core | Filter by size/theme/location, underserved-region filter |
| Sponsorship tier/package detail | Core | What $X buys, per event |
| Investment tracking dashboard | Core | Spend ledger, milestone visualization (frontend concept only, not claimed real) |
| ROI/visibility report | Secondary | Post-event impressions/engagement |
| Portfolio view | Secondary | Across multiple sponsored/invested events |
| Investor/company profile page | Secondary | Public-facing page |

## Totals

~11 common + 7 participant + 11 organizer + 7 recruiter + 6 investor ≈ **40 unique screens**, with the shared shell (nav, layout patterns, card components) doing most of the reuse work so this doesn't mean building 40 things from scratch.
