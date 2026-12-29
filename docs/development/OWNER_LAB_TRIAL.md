# Owner's four-role walkthrough (synthetic)
 
This walkthrough is for inspecting the ordinary role interfaces in a **disposable in-memory Admin test workspace**, not for a live founder trial, account impersonation, policy approval, real events, recruiter consent, sponsorship agreements, bookings, or external payments. It does not qualify actual OAuth for four independent people. Do not enter real personal or company information.

Open Hyfe, sign in to the existing operator account and go to Account settings → Admin test workspace (`/app/admin/preview`). Press **Reset** before starting. The preview uses the real route components with synthetic data and an isolated memory router. Role switches preserve the disposable state; reset/reload discards it. Keep all four journeys in this tab. The actual deployed application may lag a candidate branch; record the version under review.

| Step | Switch to | Do | What to verify |
|---|---|---|---|
| A1 | Organizer | My events → create a private draft; enter sample dates, named timezone, registration window, submission cutoff, capacity and team size. | Draft remains private; invalid windows fail. Publish only when correct. |
| A2 | Participant | Discover → find the published sample event → Register → Open workspace. | Explicit registration confirmation; correct event schedule; no automatic registration on navigation. |
| A3 | Participant | Start a team; select that event; use a fictional name. | Team appears in the event workspace; team membership is not created in unrelated events. Inspect invitations and scoped collaboration. |
| A4 | Participant | Open the event's Projects or create a project draft directly from the workspace; enter fictional details and an example.test URL. Submit the saved version. | Draft and submission are separate actions; submitted receipt/history visible; event progress and team context remain correct. |
| A5 | Organizer | Open the same event; inspect People, Teams, Projects, Updates; send a synthetic organizer update. | Registration is not attendance. Team coverage and actual submitted counts match the lab state; no cross-event data is attributed. |
| A6 | Participant | Reopen event and read updates/history. | Correct event and timestamp; submitted evidence remains visible. |
| B1 | Participant | Account settings → enable synthetic talent visibility and recruiter contact consent, save. | Choices independent; defaults should not imply consent. |
| B2 | Recruiter | Talent → Alex Rivera → inspect sample evidence → Shortlist → propose exact future interview time and named timezone. | Scoped evidence, explicit proposal receipt; date/time is not external booking. |
| B3 | Participant | Interviews → accept exact time. | Review full time and context; acceptance explicit. |
| B4 | Recruiter | Pipeline → corresponding proposal. | Same accepted time and decision. No hiring or offer claim. |
| B5 | Organizer | My events → Signal / Build Weekend → Sponsorship → Create package (fictional name, description and INR 500). | Indicative terms, not checkout. |
| B6 | Sponsor | Opportunities → Signal / Build Weekend → express sample interest. | Interest submitted, no payment or entitlement. |
| B7 | Organizer | Same event → Sponsorship → open exact interest → accept interest. | Human decision, correct relationship and history. |
| B8 | Sponsor | Interests → sample event → View relationship report. | Scoped relationship only; no published outcome until organizer publishes. |
| A7 | Organizer | Advance time in toolbar; review ended event outcomes and publish when evidence is complete. | Ended event moves to Event history; registration/team/project counts accurate. No attendance inference. |
| A8 | Participant | Return to My events → Event history and view retained project/outcome. | Historical links remain; no new team/project actions when closed. |
| Reset | All | Reset then switch across roles. | Created sample values disappear; initial fixtures restored; no real roles granted. |

## Owner observation sheet

For each step note pass/fail, exact route/title, what you expected, what happened, time and number of clicks, and whether you could proceed without help. Mark confusing visual choices specifically (hierarchy, copy, missing action, focus, contrast or mobile overflow). Use fictional screenshots only. Test narrow width and keyboard as well as desktop. Severity: blocker (cannot finish), major (wrong or ambiguous result), friction (extra effort), polish. Do not infer customer adoption from an operator preview.

The actual beta pilot requires independent consenting real accounts and explicit owner activation, approved privacy/terms and retention, incident coverage, hosted OAuth verification, and a genuine event; see [pilot readiness](PILOT_READINESS.md). Stage B hosted relationships remain gated. The owner preview does not authorize these activities.
