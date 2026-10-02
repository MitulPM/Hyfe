// Mirrors docs/Data Model.md — the single source of truth for entity shapes.
// Seeded client-side, then owned by the persisted data layer in src/lib/db/.

export type CityTier = 1 | 2 | 3 | 4 | 5

export type Role = "participant" | "organizer" | "recruiter" | "investor"

export interface User {
  id: string
  name: string
  avatar: string
  email: string
  city: string
  cityTier: CityTier
  roles: Role[] // student pool can hold ["participant", "organizer"]; recruiter/investor are single-role
  joinedDate: string
}

export interface TrustScoreBreakdown {
  overallScore: number // 0-100
  github: { reposShown: number; contributionsShown: number; starsShown: number }
  linkedin: { endorsementsShown: number; connectionsShown: number }
  hackathonHistory: { wins: number; participations: number }
  connected: { github: boolean; linkedin: boolean }
  connectedAt?: { github?: string; linkedin?: string } // when each source was verified (p4b-03)
}

export type ExperienceLevel = "newcomer" | "intermediate" | "experienced"

export interface ParticipantProfile {
  userId: string
  skills: string[]
  interests: string[]
  experienceLevel: ExperienceLevel
  portfolioLinks: { github?: string; linkedin?: string; website?: string }
  trustScore: TrustScoreBreakdown
  pastHackathons: { eventId: string; teamId: string; outcome: string }[]
  visibility?: ProfileVisibility // defaults to discoverable and open to contact
}

// A candidate's place in one recruiter's pipeline beyond what's derived (p5-01, p5-06).
export interface PipelineEntry {
  addedAt: string
  outcome?: string // e.g. "Moved forward", "Not now"
  closedAt?: string
}

// What recruiters can do with a participant's profile (p4b-04).
export interface ProfileVisibility {
  discoverable: boolean // appears in the recruiter talent directory
  openToContact: boolean // recruiters can message or request interviews
}

export interface OrganizerProfile {
  userId: string
  orgName: string
  isFirstTimeOrganizer: boolean
  eventsRun: string[]
}

export interface RecruiterProfile {
  userId: string
  companyName: string
  companyLogo: string
  industryTags: string[]
  savedSearches: { label: string; filters: Record<string, string> }[]
  shortlist: string[]
  openRoles: string[] // roles the company is hiring for, shown on its company page
}

export interface InvestorProfile {
  userId: string
  firmName: string
  firmLogo: string
  focusAreas: string[]
  followedEvents: string[]
  investments: string[] // Investment ids
}

export type EventMode = "online" | "offline" | "hybrid"
export type EventStatus =
  | "upcoming"
  | "registration-open"
  | "registration-closed"
  | "live"
  | "judging"
  | "past"

export interface SponsorshipTier {
  id: string
  name: string
  price: number
  perks: string[]
  slots?: number // how many sponsors this tier can take; unlimited when absent
}

// What an organizer is looking for from sponsors (Features.md: "organizer lists needs").
export type SponsorNeed = "Prize money" | "Venue" | "Mentors" | "Food & logistics" | "Swag" | "Cloud credits"

export interface EventSponsor {
  name: string
  logo: string
  tier: string
}

export interface Event {
  id: string
  title: string
  theme: string
  description: string
  rules: string
  coverImage: string
  mode: EventMode
  city: string
  cityTier: CityTier
  isUnderservedRegion: boolean
  dates: { regOpen: string; regDeadline: string; start: string; end: string }
  status: EventStatus
  organizerId: string
  capacity: number
  registeredParticipantIds: string[] // participant userIds registered for this event
  registeredAt: Record<string, string> // userId -> ISO time they registered (drives the real registration chart)
  teamSize: { min: number; max: number } // a team is complete at min, never larger than max
  sponsorNeeds: SponsorNeed[]
  prizes: string[]
  sponsors: EventSponsor[]
  sponsorshipTiers: SponsorshipTier[]
  teams: string[]
  leaderboard: { teamId: string; score: number; rank: number }[]
  judgingEnabled: boolean // opt-in per event (p3-03); off hides judging but keeps scores
  sponsorshipsHidden?: boolean // the organizer isn't seeking sponsors (p3-05)
}

export interface TeamMember {
  userId: string
  role: string // the skill-role they fill, e.g. "backend"
  joinedAt: string
}

export interface Team {
  id: string
  eventId: string
  name: string
  members: TeamMember[]
  status: "forming" | "complete"
  formedVia: "self-formed" | "auto-grouped"
  createdAt: string
  tasks: TeamTask[] // the team's checklist (p4-06)
  links: TeamLink[] // up to five pinned links (p4-08)
  chatLink?: string // the team's own WhatsApp/Discord/other chat (p4-09)
}

export interface TeamTask {
  id: string
  title: string
  ownerId?: string
  due?: string // ISO date
  done: boolean
}

export type TeamLinkKind = "repo" | "design" | "doc" | "demo" | "other"

export interface TeamLink {
  id: string
  kind: TeamLinkKind
  url: string
}

export type BroadcastItemType = "text" | "template" | "doc" | "photo" | "group" | "timer"

export interface BroadcastItem {
  id: string
  eventId: string
  authorId: string
  createdAt: string
  type: BroadcastItemType
  content: string
  attachmentUrl?: string
  teamId?: string
  timerEndsAt?: string
}

export interface MessageTemplate {
  id: string
  organizerId: string
  label: string
  body: string
}

export interface Investment {
  id: string
  eventId: string
  investorId: string
  tier: string
  amountMock: number
  status: "interested" | "confirmed" | "declined" | "withdrawn"
  createdAt: string
  history: RequestTransition[]
  completedAt?: string // the investor closed out a past sponsorship (p6-10)
  expenseLedger: { label: string; amountMock: number; milestoneReached: boolean; reachedAt?: string }[]
  roiSnapshot: { impressions: number; engagement: number; leadsMock: number }
}

export interface InterviewRequest {
  id: string
  recruiterId: string
  participantId: string
  eventId: string
  // requested → scheduled (participant picked a slot) | declined (participant) | withdrawn (recruiter)
  status: "requested" | "scheduled" | "declined" | "withdrawn"
  createdAt: string
  slots: string[] // up to three ISO times the recruiter proposes
  scheduledAt?: string
  note?: string
  history: RequestTransition[] // recruiter's message with the request (recruiter/interview-requests form)
}

export type NotificationType =
  | "invite"
  | "team"
  | "deadline"
  | "broadcast"
  | "results"
  | "interest"
  | "sponsorship"
  | "interview"
  | "judging"
  | "report"
  | "message"

export interface Notification {
  id: string
  userId: string
  type: NotificationType
  message: string
  read: boolean
  createdAt: string
  linkTo: string
}

// A recruiter invited to score one event through the shared judging panel
// (recruiter/judge-invitation).
export interface JudgeInvitation {
  eventId: string
  recruiterId: string
  status: "pending" | "accepted" | "declined"
  createdAt: string
  history: RequestTransition[]
}

// One judge's score for one team. Hyfe doesn't dictate how events are judged
// (Mitul): an overall 0–100 score by default, or the optional four-part rubric
// (each 1–10) when the organizer switches it on for the event.
export interface JudgeScore {
  overall?: number
  rubric?: { innovation: number; execution: number; impact: number; presentation: number }
  scoredAt: string
}

// A direct message: recruiter outreach (one record per recipient) or a reply.
// One state change of a request: what it became, when, and who did it. Requests
// (interviews, sponsorships, team and judge invites) are stateful records, and
// this history is their audit trail (p1-01).
export interface RequestTransition {
  state: string
  at: string
  by: string
}

export type RequestKind = "interview" | "sponsorship" | "team-invite" | "judge-invite"

// A conversation between two people, or a team's group thread (p1-02). `context`
// is what the conversation is about, for the thread header.
export interface Conversation {
  id: string
  participantIds: string[]
  kind: "direct" | "team"
  context?: { kind: "event" | "candidate" | "sponsorship" | "judging" | "team"; id: string }
  createdAt: string
}

// A message in a conversation. A message can carry a request, which renders as an
// actionable card reading the request's live state (p1-07..10).
export interface Message {
  id: string
  conversationId: string
  authorId: string
  body: string
  createdAt: string
  request?: { kind: RequestKind; id: string }
  bulk?: boolean // sent as part of a recruiter's mass message
}

// A participant inviting another registrant to team up at one event.
// A participant inviting another registrant to team up at one event. Kept after
// it's answered (no longer deleted), so its card and history stay readable.
export interface TeamInvite {
  id: string
  eventId: string
  candidateUserId: string
  senderUserId: string
  status: "pending" | "accepted" | "declined" | "withdrawn"
  createdAt: string
  history: RequestTransition[]
}

// A team's project for one event (participant/submission-showcase). Not in the
// original Data Model doc — added there by the platform-foundations change.
export interface Submission {
  id: string
  teamId: string
  eventId: string
  title: string
  description: string
  demoLink: string
  repoLink?: string
  techTags: string[]
  status: "draft" | "submitted" | "published"
  submittedAt?: string // when the team submitted it for judging (p4-12)
}
