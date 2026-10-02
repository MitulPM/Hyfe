# Data Model

Mock/seed data shapes — everything here is static TS/JSON, generated once as realistic seed data (see [Build Plan](./Build%20Plan.md), Phase 0). No backend, no persistence beyond `localStorage` for session-like conveniences (active role, draft form state). Page specs in the `Page Specs - *.md` files reference these entity names rather than repeating field lists.

## User (base)

```
id, name, avatar, email (display-only, mocked), city, cityTier (1-5, drives the "underserved region" framing),
roles: ("participant" | "organizer")[] | "recruiter" | "investor"   // student pool is dual-mode; recruiter/investor are single-role
joinedDate
```

## ParticipantProfile (extends User when role includes "participant")

```
skills: string[]            // tag-based, drives matching + search
interests: string[]
experienceLevel: "newcomer" | "intermediate" | "experienced"   // drives the no-newbie-with-veteran matching rule
portfolioLinks: { github?, linkedin?, website? }
trustScore: TrustScoreBreakdown
pastHackathons: { eventId, teamId, outcome }[]
```

No "current team" field: a participant can be on one team per event, at several events, so membership is always derived from that event's Team records (platform-foundations, 2026-10).

## TrustScoreBreakdown (mocked, not a real integration — see Decision Log)

```
overallScore: number (0-100)
github: { reposShown, contributionsShown, starsShown }
linkedin: { endorsementsShown, connectionsShown }
hackathonHistory: { wins, participations }
connected: { github: boolean, linkedin: boolean }   // drives the "Connect" CTA state before scoring exists
```

## OrganizerProfile (extends User when role includes "organizer")

```
orgName: string
isFirstTimeOrganizer: boolean     // drives whether the guided playbook surfaces
eventsRun: string[] (eventIds)
```

## RecruiterProfile

```
companyName, companyLogo, industryTags: string[]
savedSearches: { filters, label }[]
shortlist: string[] (participantIds)
```

## InvestorProfile

```
firmName, firmLogo, focusAreas: string[]
followedEvents: string[] (eventIds)
investments: Investment[]
```

## Event

```
id, title, theme, description, rules, coverImage
mode: "online" | "offline" | "hybrid"
city, cityTier (1-5), isUnderservedRegion: boolean
dates: { regOpen, regDeadline, start, end }
status: "upcoming" | "registration-open" | "registration-closed" | "live" | "judging" | "past"
        // derived from dates + whether results are published (src/lib/rules/event-status.ts)
organizerId
capacity
registeredParticipantIds: string[]
registeredAt: Record<userId, ISO time>   // real registration times; the count is registeredParticipantIds.length
teamSize: { min, max }                   // default 2–5; a team is complete at min, never above max
sponsorNeeds: ("Prize money" | "Venue" | "Mentors" | "Food & logistics" | "Swag" | "Cloud credits")[]
prizes: string[]
sponsors: { name, logo, tier }[]
sponsorshipTiers: { name, price, perks: string[], slots? }[]   // slots: how many sponsors a package takes
teams: string[] (teamIds)
leaderboard: { teamId, score, rank }[]
```

## Team

```
id, eventId, name, createdAt
members: { userId, role /* the skill-role they fill, e.g. "backend" */, joinedAt }[]
status: "forming" | "complete"
formedVia: "self-formed" | "auto-grouped"
```

## BroadcastItem (the organizer feed's one object model, multiple item types)

```
id, eventId, authorId, createdAt
type: "text" | "template" | "doc" | "photo" | "group" | "timer"
content: string                      // for text/template — template stores the raw {placeholder} string
attachmentUrl?: string                // for doc/photo
teamId?: string                       // for type "group" — lets viewers detect "is this MY group"
timerEndsAt?: string                  // for type "timer"
```

## MessageTemplate

```
id, organizerId, label, body   // body contains {name}, {eventTitle}, etc. placeholders
```

## SponsorInterest / Investment

```
id, eventId, investorId, tier, amountMock: number
status: "interested" | "confirmed" | "declined"   // declined stays on the investor's record
createdAt
expenseLedger: { label, amountMock, milestoneReached: boolean }[]   // frontend concept only, not real fund tracking
roiSnapshot: { impressions, engagement, leadsMock }
```

## InterviewRequest

```
id, recruiterId, participantId, eventId, createdAt, note?
slots: ISO time[]   // up to three proposed by the recruiter
scheduledAt?        // the slot the candidate picked
status: "requested" | "scheduled" | "declined" | "withdrawn"
```

## Notification

```
id, userId
type: "invite" | "team" | "deadline" | "broadcast" | "results" | "interest" | "sponsorship" | "interview" | "judging" | "report"
message, read: boolean, createdAt, linkTo (route)
```

Created by the data layer's actions whenever one person's action affects another (src/lib/db/actions.ts).

## PendingInvite

```
id, eventId, candidateUserId, senderUserId
```

## Submission

```
id, teamId, eventId, title, description, demoLink, repoLink?, techTags: string[]
status: "draft" | "published"
```

## JudgeInvitation

```
eventId, recruiterId, createdAt
status: "pending" | "accepted" | "declined"
```

## JudgeScore (one judge, one team)

```
overall?: 0–100            // default scoring
rubric?: { innovation, execution, impact, presentation }   // each 1–10, when the organizer enables the optional rubric
scoredAt
```

Stored as judging.scores[eventId][judgeId][teamId]. A team's score is the average across judges.

## Message

```
id, fromUserId, toUserId, body, createdAt, read
```

## Where the data lives

All of the above is seeded client-side (`src/lib/mock-data/`), then owned by one persisted store (`src/lib/db/`). It's written only through that store's actions and survives reloads; Settings → Reset data reseeds it. One pinned persona per role is applied to the seed (`personas.ts`).

## Seeding guidance for Phase 0

- Seed enough events (aim ~15-20) spanning a mix of `cityTier` values, `mode`, and `status`, so filters/feeds never look empty and the underserved-region filter has real results to show.
- Seed enough participant profiles (~30-40) with varied `skills`/`experienceLevel` so the matching engine's complementary-role logic has something real to compute against.
- Every seeded participant profile should have `trustScore.connected = true` with a populated breakdown, except a few left "not connected" to demonstrate that empty/CTA state.
