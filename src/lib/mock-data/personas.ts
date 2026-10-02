// Pinned, hand-written personas — one per role (Mitul's call, platform-foundations).
// Applied after generation and before the final derivation passes. Everything here
// is deterministic and rng-free, so the generated world around the personas never
// shifts. Each persona is given the state its role's pages need to be meaningful.
//
// Student (participant + organizer, one identity): a first-time organizer in
// Aligarh (tier 3), running their first hackathon with registration open — organizer
// mode exists so someone in a tier-3-or-below city can take the initiative where
// nobody runs hackathons (Mitul). As a participant they're teamed at one open event,
// unteamed at another, and have a past result.

import {
  events,
  interviewRequests,
  investments,
  investorProfiles,
  judgeInvitations,
  notifications,
  organizerProfiles,
  participantProfiles,
  recruiterProfiles,
  teams,
  users,
} from "./generate"
import type { Event, Notification, TeamInvite } from "./types"

export const STUDENT_ID = "user-0"
export const RECRUITER_ID = "recruiter-0"
export const INVESTOR_ID = "investor-0"

const DAY = 86_400_000
const daysAgo = (n: number) => new Date(Date.now() - n * DAY).toISOString()

function byId<T extends { id: string }>(list: T[], id: string) {
  return list.find((x) => x.id === id)
}

function register(event: Event, userId: string) {
  if (!event.registeredParticipantIds.includes(userId)) event.registeredParticipantIds.push(userId)
}

export const seedInvites: TeamInvite[] = []

export function applyPersonas() {
  // --- Student ---
  const student = byId(users, STUDENT_ID)!
  Object.assign(student, {
    name: "Aarav Gupta",
    email: "aarav.gupta@example.com",
    city: "Aligarh",
    cityTier: 3,
    avatar: "https://api.dicebear.com/9.x/notionists/svg?seed=AaravGupta",
  })
  const studentProfile = participantProfiles.find((p) => p.userId === STUDENT_ID)!
  Object.assign(studentProfile, {
    skills: ["Frontend", "Product"],
    interests: ["EdTech", "Social Impact"],
    experienceLevel: "intermediate",
    portfolioLinks: { github: "https://github.com/aaravgupta" },
  })
  // GitHub connected, LinkedIn not — so the connect flow has something to reveal.
  studentProfile.trustScore.connected = { github: true, linkedin: false }
  studentProfile.trustScore.github = { reposShown: 18, contributionsShown: 412, starsShown: 37 }
  studentProfile.trustScore.linkedin = { endorsementsShown: 11, connectionsShown: 240 }

  // Their role on every team is one of their (pinned) skills, not whatever the
  // generator assigned before the persona was applied (ux-12).
  for (const team of teams) {
    const me = team.members.find((m) => m.userId === STUDENT_ID)
    if (me && !studentProfile.skills.includes(me.role)) me.role = studentProfile.skills[0]
  }

  // Organizer side: exactly one event, their first — registration open, in Aligarh.
  const organizer = organizerProfiles.find((o) => o.userId === STUDENT_ID)!
  const firstEvent =
    events.find((e) => e.organizerId === STUDENT_ID && e.status === "registration-open") ??
    events.find((e) => e.status === "registration-open")!
  const otherOrganizer = organizerProfiles.find((o) => o.userId !== STUDENT_ID)!
  for (const event of events) {
    if (event.organizerId === STUDENT_ID && event.id !== firstEvent.id) {
      event.organizerId = otherOrganizer.userId
      otherOrganizer.eventsRun.push(event.id)
    }
  }
  Object.assign(organizer, {
    orgName: "Aligarh Builders Collective",
    isFirstTimeOrganizer: true,
    eventsRun: [firstEvent.id],
  })
  Object.assign(firstEvent, {
    organizerId: STUDENT_ID,
    title: "Aligarh Hack Day 2026",
    theme: "Campus Innovation Sprint",
    description:
      "Aligarh's first open hackathon: 36 hours to build something useful for the city — its colleges, markets and clinics. Open to every student, no experience needed.",
    mode: "offline",
    city: "Aligarh",
    cityTier: 3,
    isUnderservedRegion: true,
  })
  firstEvent.registeredParticipantIds = firstEvent.registeredParticipantIds.filter((id) => id !== STUDENT_ID)

  // Participant side. Teamed at another organizer's open event (already in the
  // seed), unteamed at a second open event with an incoming invite, plus a past result.
  const openElsewhere = events.filter(
    (e) => e.status === "registration-open" && e.organizerId !== STUDENT_ID && e.id !== firstEvent.id
  )
  const teamedAt = openElsewhere.find((e) =>
    teams.some((t) => t.eventId === e.id && t.members.some((m) => m.userId === STUDENT_ID))
  )
  const unteamedAt = openElsewhere.find(
    (e) => e.id !== teamedAt?.id && !teams.some((t) => t.eventId === e.id && t.members.some((m) => m.userId === STUDENT_ID))
  )
  if (unteamedAt) {
    register(unteamedAt, STUDENT_ID)
    const sender = unteamedAt.registeredParticipantIds.find(
      (id) => id !== STUDENT_ID && !teams.some((t) => t.eventId === unteamedAt.id && t.members.some((m) => m.userId === id))
    )
    if (sender) seedInvites.push({ id: "invite-seed-1", eventId: unteamedAt.id, candidateUserId: STUDENT_ID, senderUserId: sender, status: "pending", createdAt: daysAgo(1), history: [] })
  }
  const pastEvent = events.find((e) => e.status === "past" && e.teams.length > 0)
  const pastTeam = pastEvent && teams.find((t) => t.id === pastEvent.teams[0])
  if (pastEvent && pastTeam && !pastTeam.members.some((m) => m.userId === STUDENT_ID)) {
    register(pastEvent, STUDENT_ID)
    pastTeam.members.push({ userId: STUDENT_ID, role: "Frontend", joinedAt: "" })
    studentProfile.pastHackathons.push({ eventId: pastEvent.id, teamId: pastTeam.id, outcome: "Finalist" })
  }

  // --- Recruiter ---
  Object.assign(byId(users, RECRUITER_ID)!, { name: "Tanvi Pillai", email: "tanvi@nimbuslabs.com", city: "Bengaluru", cityTier: 1 })
  const recruiter = recruiterProfiles.find((r) => r.userId === RECRUITER_ID)!
  Object.assign(recruiter, { companyName: "Nimbus Labs", industryTags: ["Developer Tools", "Fintech"] })
  recruiter.shortlist = participantProfiles
    .filter((p) => p.userId !== STUDENT_ID && p.pastHackathons.some((h) => h.outcome === "Winner"))
    .slice(0, 3)
    .map((p) => p.userId)
  const judgingEvent = events.find((e) => e.status === "judging" && e.teams.length > 0)
  if (judgingEvent && !judgeInvitations.some((j) => j.recruiterId === RECRUITER_ID)) {
    judgeInvitations.push({ eventId: judgingEvent.id, recruiterId: RECRUITER_ID, status: "pending", createdAt: daysAgo(2), history: [] })
  }

  // --- Investor ---
  Object.assign(byId(users, INVESTOR_ID)!, { name: "Neha Kulkarni", email: "neha@banyan.vc", city: "Pune", cityTier: 1 })
  const investor = investorProfiles.find((i) => i.userId === INVESTOR_ID)!
  Object.assign(investor, { firmName: "Banyan Capital", focusAreas: ["EdTech", "Social Impact"] })
  // One pending interest, alongside the seeded active and past confirmed ones.
  const interestEvent = openElsewhere.find((e) => !investments.some((i) => i.eventId === e.id && i.investorId === INVESTOR_ID))
  if (interestEvent) {
    const tier = interestEvent.sponsorshipTiers[0]
    investments.push({
      id: "investment-pending-persona",
      eventId: interestEvent.id,
      investorId: INVESTOR_ID,
      tier: tier.name,
      amountMock: tier.price,
      status: "interested",
      createdAt: daysAgo(1),
      history: [],
      expenseLedger: [],
      roiSnapshot: { impressions: 0, engagement: 0, leadsMock: 0 },
    })
    investor.investments.push("investment-pending-persona")
  }

  // --- Cross-persona seed: a pending interview for the student from another recruiter ---
  const otherRecruiter = recruiterProfiles.find((r) => r.userId !== RECRUITER_ID)!
  if (pastEvent) {
    interviewRequests.push({
      id: "interview-pending-persona",
      recruiterId: otherRecruiter.userId,
      participantId: STUDENT_ID,
      eventId: pastEvent.id,
      status: "requested",
      createdAt: daysAgo(1),
      history: [],
      slots: [1, 2, 4].map((d) => new Date(Date.now() + d * DAY + 11 * 3_600_000).toISOString()),
      note: "Your team's project stood out — open to a 30-minute chat this week?",
    })
  }

  // --- Notifications for each persona, all backed by real records above ---
  const seeded: Omit<Notification, "id">[] = []
  if (unteamedAt && seedInvites.length) {
    seeded.push({ userId: STUDENT_ID, type: "invite", message: `You've been invited to team up for ${unteamedAt.title}.`, read: false, createdAt: daysAgo(1), linkTo: `/participant/events/${unteamedAt.id}#team` })
  }
  if (pastEvent) {
    seeded.push({ userId: STUDENT_ID, type: "interview", message: `${otherRecruiter.companyName} wants to fast-track you to an interview.`, read: false, createdAt: daysAgo(1), linkTo: "/inbox" })
  }
  const pendingOnFirstEvent = investments.find((i) => i.eventId === firstEvent.id && i.status === "interested")
  if (pendingOnFirstEvent) {
    const firm = investorProfiles.find((p) => p.userId === pendingOnFirstEvent.investorId)
    seeded.push({ userId: STUDENT_ID, type: "interest", message: `${firm?.firmName ?? "An investor"} is interested in sponsoring ${firstEvent.title}.`, read: false, createdAt: daysAgo(2), linkTo: `/organizer/events/${firstEvent.id}/sponsorships` })
  }
  if (judgingEvent) {
    seeded.push({ userId: RECRUITER_ID, type: "judging", message: `You've been invited to judge ${judgingEvent.title}.`, read: false, createdAt: daysAgo(2), linkTo: `/recruiter/judging/${judgingEvent.id}` })
  }
  const pastInvestment = investments.find((i) => i.investorId === INVESTOR_ID && events.find((e) => e.id === i.eventId)?.status === "past")
  if (pastInvestment) {
    seeded.push({ userId: INVESTOR_ID, type: "report", message: "Your ROI report is ready.", read: false, createdAt: daysAgo(3), linkTo: `/investor/sponsorships/${pastInvestment.eventId}#report` })
  }
  seeded.forEach((n, i) => notifications.push({ ...n, id: `notif-seed-${i}` }))
}
