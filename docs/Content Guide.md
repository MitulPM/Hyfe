# Content Guide

Hyfe's UI copy follows four rules (p7-04). They apply to labels, empty states, toasts, errors and dialogs.

1. **Plain.** Use the words a student in Aligarh would use. Say "team up", not "collaborate synergistically". Raw enums never reach the screen: every status goes through `statusLabel()`.
2. **Specific.** Name the thing and the number: "3 people don't have a full team for Aligarh Hack Day", not "Some participants need attention".
3. **Action-first.** Buttons are verbs that say what happens ("Submit project", "Withdraw interest", "Record outcome & close"), never "OK" or "Submit".
   - An empty state says what's missing, why it matters, and the next step, usually as a button.
   - A dead end always has a way out ("Go to Today", "Your events").
4. **Honest.** Say "Registered", not "attended", because there are no check-ins. Estimates are labelled ("organizer-reported"). Anything simulated says so ("Connecting is simulated", "the report is recorded for review").

**Errors and confirmations**
- An error says what went wrong and how to fix it, in one sentence: "Enter a full link starting with https://".
- Never blame the person, and never show error codes.
- A destructive confirmation names the consequence: "Your teammates will be told, and any tasks assigned to you become unassigned."
- A toast confirms the outcome in the past tense ("Interest withdrawn."). Where it helps, it adds what happens next ("— the organizer will reply in your conversation").

**Tone**
- Warm, brief, no exclamation marks except for genuine celebrations: a full team, a first sponsor.
- No manufactured urgency: when nothing is pending, say so ("You're all caught up").
