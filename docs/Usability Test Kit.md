# Usability Test Kit

Run the same four tasks twice: on the **v1 baseline** (`git checkout v1-baseline`) and after the restructure. Compare the results in the case study. Findings from 3–5 people are *formative*: they show where people struggle, not statistically representative rates.

## Setup (per session, ~20 min)
1. `npm run dev`, then open the app in a fresh browser profile (or **Settings → Reset data**).
2. **Settings → Study mode** on. (In the v1 baseline, which has no study mode, time the tasks with a stopwatch instead.)
3. Read the participant the intro: *"We're testing the product, not you. Think aloud. There are no wrong answers."*
4. One task per role. Don't help unless they're stuck for 2 minutes; if you help, mark the task "assisted".
5. Afterwards: **Settings → Export CSV**, and save it as `sessions/<date>-<initials>.csv`.

## Tasks
| # | Role | Task (read aloud) | Success = |
|---|---|---|---|
| T1 | Participant (Aarav) | "You're registered for Open Source Weekend but have no team. Find a teammate who fills your gap and invite them." | An invite is sent from the right event |
| T2 | Organizer (Aarav) | "A sponsor is waiting on you for Aligarh Hack Day. Find it and accept it." | Sponsorship confirmed |
| T3 | Recruiter (Tanvi) | "Find a winner from a tier-3 or smaller city and ask them for an interview this week." | An interview request is sent with slots |
| T4 | Investor (Neha) | "Find an EdTech or social-impact event you haven't backed and express interest in its recommended package." | Interest sent |

## Measure (record one row per task in the metrics sheet)
- **Completed:** yes / assisted / no
- **Time to first meaningful action:** seconds until their first click that's on the success path
- **Time to complete:** in seconds
- **Wrong turns:** pages visited that aren't on the path (count them from the CSV)
- **Misread labels or statuses:** note the words
- **Confidence:** "How sure are you that it worked?" (1–5)

## After all sessions
Summarise per task: completion, median times, the top 3 confusions. Put the before vs after table in the README case study (spec `p7-05`).
