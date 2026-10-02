// Every write in the app goes through here (platform-foundations). Each action that
// affects another person notifies them in the same update — the "connected
// platform" is only real if the other side actually hears about it.
import type {
  BroadcastItem,
  CityTier,
  Event,
  ExperienceLevel,
  InterviewRequest,
  InvestorProfile,
  JudgeScore,
  MessageTemplate,
  SponsorshipTier,
  Submission,
  Conversation,
  RequestKind,
  ProfileVisibility,
  Team,
  TeamLinkKind,
  User,
} from "@/lib/mock-data/types"
import { deriveStatus } from "@/lib/rules/event-status"
import { computeLeaderboard } from "@/lib/rules/leaderboard"
import { isTeamFull, teamForUserAtEvent, teamStatusFor } from "@/lib/rules/team"
import { computeTrustScore } from "@/lib/rules/trust"
import { logTask } from "@/lib/task-log"
import { addMessage, ensureConversation, ensureTeamConversation } from "@/lib/threads"
import { MAX_LINKS, starterTasks, taskId } from "@/lib/rules/team-tasks"
import { inviteExpired } from "@/lib/inbox"
import { canContact, visibilityOf } from "@/lib/visibility"
import { db, notify, update, type DbData } from "./store"

export interface ActionResult {
  ok: boolean
  reason?: string
}

const ok: ActionResult = { ok: true }
const fail = (reason: string): ActionResult => ({ ok: false, reason })

let idCounter = 0
const newId = (prefix: string) => `${prefix}-${Date.now()}-${idCounter++}`

const nameOf = (d: DbData, userId: string) => d.users.find((u) => u.id === userId)?.name ?? "Someone"
const findEvent = (d: DbData, eventId: string) => d.events.find((e) => e.id === eventId)

const TEAM_NAMES = [
  "Nimbus", "Catalyst", "Orbit", "Ember", "Pulse", "Vertex", "Loop", "Quasar", "Lattice", "Prism",
  "Beacon", "Comet", "Forge", "Drift", "Aurora", "Kite", "Ion", "Summit", "Tidal", "Zenith",
]

function freeTeamName(d: DbData, eventId: string): string {
  const used = new Set(d.teams.filter((t) => t.eventId === eventId).map((t) => t.name))
  const free = TEAM_NAMES.map((n) => `Team ${n}`).find((n) => !used.has(n))
  return free ?? `Team ${used.size + 1}`
}

// ---------- conversations (p1-02 … p1-16) ----------

const nowIso = () => new Date().toISOString()

// Either side's block stops messages and requests between the two (p1-14).
export const isBlocked = (d: DbData, a: string, b: string) => !!(d.blocks[a]?.includes(b) || d.blocks[b]?.includes(a))

function markReadIn(d: DbData, conversationId: string, userId: string) {
  ;(d.readMarkers[conversationId] ??= {})[userId] = nowIso()
}

// One bell item per thread until it's read (p1-15): a new message refreshes the
// existing item instead of stacking another one.
function threadNotify(d: DbData, userId: string, conversationId: string, message: string) {
  const id = `notif-thread-${conversationId}-${userId}`
  const existing = d.notifications.find((n) => n.id === id)
  if (existing) {
    existing.message = message
    existing.read = false
    existing.createdAt = nowIso()
    return
  }
  notify(d, userId, "message", message, `/inbox/${conversationId}`, id)
}

// Posts a request card into the two people's thread; returns the thread.
function postRequest(
  d: DbData,
  from: string,
  to: string,
  context: Conversation["context"],
  body: string,
  request: { kind: RequestKind; id: string }
): string {
  const conv = ensureConversation(d, from, to, context)
  addMessage(d, conv, from, body, request)
  markReadIn(d, conv, from)
  return conv
}

const threadOf = (d: DbData, kind: RequestKind, id: string) => {
  const conv = d.messages.find((m) => m.request?.kind === kind && m.request.id === id)?.conversationId
  return conv ? `/inbox/${conv}` : "/inbox"
}

export function getOrCreateConversation(a: string, b: string, context?: Conversation["context"]): string {
  logTask("action", "getOrCreateConversation")
  let id = ""
  update((d) => {
    id = ensureConversation(d, a, b, context)
  })
  return id
}

export function sendMessage(conversationId: string, authorId: string, body: string): ActionResult {
  logTask("action", "sendMessage")
  const text = body.trim()
  if (!text) return fail("Write a message first.")
  const d0 = db()
  const conv = d0.conversations.find((c) => c.id === conversationId)
  if (!conv || !conv.participantIds.includes(authorId)) return fail("You're not part of this conversation.")
  const others = conv.participantIds.filter((p) => p !== authorId)
  if (conv.kind === "direct" && others.some((o) => isBlocked(d0, authorId, o))) return fail("You can't message this person.")
  if (conv.context?.kind === "candidate" && conv.context.id !== authorId && !canContact(d0, conv.context.id))
    return fail("They've turned off contact from recruiters.")
  update((d) => {
    addMessage(d, conversationId, authorId, text)
    markReadIn(d, conversationId, authorId)
    const preview = text.length > 60 ? `${text.slice(0, 57)}…` : text
    others.forEach((o) => threadNotify(d, o, conversationId, `${nameOf(d, authorId)}: ${preview}`))
  })
  return ok
}

// Opening a thread reads it, and settles its bell items.
export function markConversationRead(conversationId: string, userId: string) {
  const d0 = db()
  const marker = d0.readMarkers[conversationId]?.[userId] ?? ""
  const hasNew = d0.messages.some((m) => m.conversationId === conversationId && m.authorId !== userId && m.createdAt > marker)
  const link = `/inbox/${conversationId}`
  const hasBell = d0.notifications.some((n) => n.userId === userId && !n.read && n.linkTo === link)
  if (!hasNew && !hasBell) return
  update((d) => {
    markReadIn(d, conversationId, userId)
    d.notifications.forEach((n) => {
      if (n.userId === userId && n.linkTo === link) n.read = true
    })
  })
}

export function markConversationUnread(conversationId: string, userId: string) {
  logTask("action", "markConversationUnread")
  update((d) => {
    const msgs = d.messages.filter((m) => m.conversationId === conversationId)
    const lastFromOthers = [...msgs].reverse().find((m) => m.authorId !== userId) ?? msgs[msgs.length - 1]
    if (!lastFromOthers) return
    ;(d.readMarkers[conversationId] ??= {})[userId] = new Date(new Date(lastFromOthers.createdAt).getTime() - 1).toISOString()
  })
}

export function blockUser(userId: string, blockedId: string) {
  logTask("action", "blockUser")
  update((d) => {
    const list = (d.blocks[userId] ??= [])
    if (!list.includes(blockedId)) list.push(blockedId)
  })
}

export function unblockUser(userId: string, blockedId: string) {
  update((d) => {
    d.blocks[userId] = (d.blocks[userId] ?? []).filter((x) => x !== blockedId)
  })
}

// Reports are recorded for a moderation team that would review them; there's no
// moderation backend in the mocked app, so they're stored and acknowledged.
export function reportConversation(conversationId: string, by: string, reason: string) {
  logTask("action", "reportConversation")
  update((d) => {
    d.reports.push({ id: newId("report"), by, conversationId, reason, at: nowIso() })
  })
}

function addMember(d: DbData, event: Event, team: Team, userId: string) {
  const profile = d.participantProfiles.find((p) => p.userId === userId)
  team.members.push({ userId, role: profile?.skills[0] ?? "Generalist", joinedAt: new Date().toISOString() })
  team.status = teamStatusFor(event, team.members.length)
  ensureTeamConversation(d, team.id, team.members.map((m) => m.userId))
}

// ---------- registration ----------

export function registerForEvent(eventId: string, userId: string): ActionResult {
  logTask("action", "registerForEvent")
  const event = getEventNow(eventId)
  if (!event) return fail("Event not found.")
  if (event.registeredParticipantIds.includes(userId)) return fail("You're already registered.")
  if (event.status !== "registration-open") return fail("Registration isn't open for this event.")
  if (event.registeredParticipantIds.length >= event.capacity) return fail("This event is full.")
  update((d) => {
    const e = findEvent(d, eventId)!
    e.registeredParticipantIds.push(userId)
    e.registeredAt[userId] = new Date().toISOString()
  })
  return ok
}

// ---------- team invites ----------

export function sendInvite(eventId: string, candidateUserId: string, senderUserId: string): ActionResult {
  logTask("action", "sendInvite")
  const d0 = db()
  if (
    d0.invites.some(
      (i) => i.eventId === eventId && i.candidateUserId === candidateUserId && i.senderUserId === senderUserId && i.status === "pending"
    )
  )
    return fail("Invite already sent.")
  if (isBlocked(d0, senderUserId, candidateUserId)) return fail("You can't invite this person.")
  const event = findEvent(d0, eventId)
  if (!event) return fail("Event not found.")
  const senderTeam = teamForUserAtEvent(d0.teams, senderUserId, eventId)
  if (senderTeam && isTeamFull(event, senderTeam)) return fail("Your team is already full.")
  update((d) => {
    const id = newId("invite")
    const at = nowIso()
    d.invites.push({ id, eventId, candidateUserId, senderUserId, status: "pending", createdAt: at, history: [{ state: "pending", at, by: senderUserId }] })
    const conv = postRequest(d, senderUserId, candidateUserId, { kind: "event", id: eventId }, `Want to team up for ${event.title}?`, { kind: "team-invite", id })
    notify(d, candidateUserId, "invite", `${nameOf(d, senderUserId)} invited you to team up for ${event.title}.`, `/inbox/${conv}`)
  })
  return ok
}

export function acceptInvite(inviteId: string): ActionResult {
  logTask("action", "acceptInvite")
  const d0 = db()
  const invite = d0.invites.find((i) => i.id === inviteId)
  if (!invite || invite.status !== "pending") return fail("This invite is no longer available.")
  if (inviteExpired(d0, invite)) return fail("This invite has expired.")
  const event = findEvent(d0, invite.eventId)
  if (!event) return fail("Event not found.")
  if (teamForUserAtEvent(d0.teams, invite.candidateUserId, event.id))
    return fail("You're already on a team for this event.")
  const senderTeam = teamForUserAtEvent(d0.teams, invite.senderUserId, event.id)
  if (senderTeam && isTeamFull(event, senderTeam)) return fail(`${senderTeam.name} is already full.`)

  update((d) => {
    const e = findEvent(d, event.id)!
    let team = d.teams.find((t) => t.id === senderTeam?.id)
    if (!team) {
      team = {
        id: newId("team"),
        eventId: e.id,
        name: freeTeamName(d, e.id),
        members: [],
        status: "forming",
        formedVia: "self-formed",
        createdAt: new Date().toISOString(),
        tasks: starterTasks(),
        links: [],
      }
      addMember(d, e, team, invite.senderUserId)
      d.teams.push(team)
      e.teams.push(team.id)
    }
    addMember(d, e, team, invite.candidateUserId)
    // Other invites to this person here now show as expired (they're on a team).
    const inv = d.invites.find((i) => i.id === inviteId)!
    inv.status = "accepted"
    inv.history.push({ state: "accepted", at: nowIso(), by: invite.candidateUserId })
    notify(d, invite.senderUserId, "team", `${nameOf(d, invite.candidateUserId)} joined ${team.name} for ${e.title}.`, threadOf(d, "team-invite", inviteId))
  })
  return ok
}

export function declineInvite(inviteId: string) {
  logTask("action", "declineInvite")
  update((d) => {
    const invite = d.invites.find((i) => i.id === inviteId)
    if (!invite || invite.status !== "pending") return
    invite.status = "declined"
    invite.history.push({ state: "declined", at: nowIso(), by: invite.candidateUserId })
    const event = findEvent(d, invite.eventId)
    notify(d, invite.senderUserId, "team", `${nameOf(d, invite.candidateUserId)} declined your invite for ${event?.title ?? "an event"}.`, threadOf(d, "team-invite", inviteId))
  })
}

// ---------- organizer: teams ----------

export function assignToTeam(teamId: string, userId: string): ActionResult {
  logTask("action", "assignToTeam")
  const d0 = db()
  const team = d0.teams.find((t) => t.id === teamId)
  const event = team && findEvent(d0, team.eventId)
  if (!team || !event) return fail("Team not found.")
  if (teamForUserAtEvent(d0.teams, userId, event.id)) return fail(`${nameOf(d0, userId)} is already on a team here.`)
  if (isTeamFull(event, team)) return fail(`${team.name} is full (max ${event.teamSize.max}).`)
  update((d) => {
    const t = d.teams.find((x) => x.id === teamId)!
    addMember(d, findEvent(d, event.id)!, t, userId)
    notify(d, userId, "team", `The organizer added you to ${t.name} for ${event.title}.`, `/participant/events/${event.id}#team`)
  })
  return ok
}

// Turns reviewed auto-grouping proposals into teams. Anyone who joined a team since
// the proposal was made is skipped rather than double-teamed.
export function formTeams(eventId: string, groups: string[][]): Team[] {
  logTask("action", "formTeams")
  const created: Team[] = []
  update((d) => {
    const e = findEvent(d, eventId)
    if (!e) return
    for (const group of groups) {
      const members = group.filter((userId) => !teamForUserAtEvent(d.teams, userId, eventId)).slice(0, e.teamSize.max)
      if (members.length === 0) continue
      const team: Team = {
        id: newId("team"),
        eventId,
        name: freeTeamName(d, eventId),
        members: [],
        status: "forming",
        formedVia: "auto-grouped",
        createdAt: new Date().toISOString(),
        tasks: starterTasks(),
        links: [],
      }
      members.forEach((userId) => addMember(d, e, team, userId))
      d.teams.push(team)
      e.teams.push(team.id)
      d.broadcastItems.push({
        id: newId("broadcast"),
        eventId,
        authorId: e.organizerId,
        createdAt: new Date().toISOString(),
        type: "group",
        content: `${team.name} was formed by auto-grouping — say hi to your new team!`,
        teamId: team.id,
      })
      members.forEach((userId) =>
        notify(d, userId, "team", `You've been grouped into ${team.name} for ${e.title}.`, `/participant/events/${eventId}#team`)
      )
      created.push(structuredClone(team))
    }
  })
  return created
}

// ---------- organizer: broadcasts & templates ----------

export function postBroadcast(item: Omit<BroadcastItem, "id" | "createdAt">): BroadcastItem {
  logTask("action", "postBroadcast")
  const posted: BroadcastItem = { ...item, id: newId("broadcast"), createdAt: new Date().toISOString() }
  update((d) => {
    d.broadcastItems.push(posted)
    const e = findEvent(d, item.eventId)
    if (!e) return
    for (const userId of e.registeredParticipantIds) {
      notify(d, userId, "broadcast", `New update from ${e.title}.`, `/participant/events/${e.id}#updates`)
    }
  })
  return posted
}

export function createTemplate(organizerId: string, label: string, body: string) {
  update((d) => {
    d.messageTemplates.push({ id: newId("template"), organizerId, label, body })
  })
}

export function updateTemplate(id: string, patch: Pick<MessageTemplate, "label" | "body">) {
  update((d) => {
    const t = d.messageTemplates.find((x) => x.id === id)
    if (t) Object.assign(t, patch)
  })
}

export function deleteTemplate(id: string) {
  update((d) => {
    d.messageTemplates = d.messageTemplates.filter((t) => t.id !== id)
  })
}

// ---------- organizer: events ----------

export function createEvent(event: Event) {
  logTask("action", "createEvent")
  update((d) => {
    const status = deriveStatus(event.dates, false)
    d.events.push({ ...event, status })
    d.organizerProfiles.find((o) => o.userId === event.organizerId)?.eventsRun.push(event.id)
  })
}

export function updateEvent(eventId: string, patch: Partial<Event>) {
  logTask("action", "updateEvent")
  update((d) => {
    const e = findEvent(d, eventId)
    if (!e) return
    Object.assign(e, patch)
    e.status = deriveStatus(e.dates, d.judging.published[e.id] ?? false)
  })
}

// Judging is opt-in per event (p3-03). Turning it off hides judging and results
// everywhere but keeps every score, so turning it back on restores them.
export function setJudgingEnabled(eventId: string, enabled: boolean) {
  logTask("action", "setJudgingEnabled")
  update((d) => {
    const e = findEvent(d, eventId)
    if (e) e.judgingEnabled = enabled
  })
}

// For events that aren't seeking sponsors (p3-05); nothing is deleted.
export function setSponsorshipsHidden(eventId: string, hidden: boolean) {
  logTask("action", "setSponsorshipsHidden")
  update((d) => {
    const e = findEvent(d, eventId)
    if (e) e.sponsorshipsHidden = hidden
  })
}

// ---------- sponsorship ----------

export function expressInterest(investorId: string, eventId: string, tier: SponsorshipTier): ActionResult {
  logTask("action", "expressInterest")
  const existing = db().investments.find((i) => i.investorId === investorId && i.eventId === eventId)
  if (existing?.status === "confirmed") return fail("Your sponsorship here is already confirmed.")
  const event = getEventNow(eventId)
  const tierTaken =
    event &&
    tier.slots !== undefined &&
    db().investments.filter((i) => i.eventId === eventId && i.tier === tier.name && i.status === "confirmed").length >= tier.slots
  if (tierTaken) return fail(`The ${tier.name} tier is already taken.`)
  if (event?.sponsorshipsHidden) return fail("This event isn't taking sponsors right now.")
  if (event && isBlocked(db(), investorId, event.organizerId)) return fail("You can't contact this organizer.")
  update((d) => {
    const e = findEvent(d, eventId)
    const firm = d.investorProfiles.find((p) => p.userId === investorId)?.firmName ?? "An investor"
    const current = d.investments.find((i) => i.id === existing?.id)
    let investmentId = current?.id ?? ""
    const reopened = !current || current.status !== "interested"
    if (current) {
      current.tier = tier.name
      current.amountMock = tier.price
      current.status = "interested" // re-expressing after a decline or withdrawal reopens it
      current.history.push({ state: reopened ? "interested" : `switched to ${tier.name}`, at: nowIso(), by: investorId })
    } else {
      const id = newId("investment")
      investmentId = id
      d.investments.push({
        id,
        eventId,
        investorId,
        tier: tier.name,
        amountMock: tier.price,
        status: "interested",
        createdAt: nowIso(),
        history: [{ state: "interested", at: nowIso(), by: investorId }],
        expenseLedger: [],
        roiSnapshot: { impressions: 0, engagement: 0, leadsMock: 0 },
      })
      d.investorProfiles.find((p) => p.userId === investorId)?.investments.push(id)
    }
    if (e) {
      const verb = reopened ? `is interested in the ${tier.name} tier` : `switched their interest to the ${tier.name} tier`
      const context = { kind: "sponsorship" as const, id: e.id }
      const conv = reopened
        ? postRequest(d, investorId, e.organizerId, context, `We'd like to support ${e.title} at the ${tier.name} tier.`, { kind: "sponsorship", id: investmentId })
        : ensureConversation(d, investorId, e.organizerId, context)
      if (!reopened) {
        addMessage(d, conv, investorId, `We've switched our interest to the ${tier.name} tier.`)
        markReadIn(d, conv, investorId)
      }
      notify(d, e.organizerId, "interest", `${firm} ${verb} for ${e.title}.`, `/inbox/${conv}`)
    }
  })
  return ok
}

// Returns whether this was the event's first confirmed sponsor (a confetti moment).
export function confirmSponsorship(investmentId: string): { firstSponsor: boolean } {
  logTask("action", "confirmSponsorship")
  let firstSponsor = false
  update((d) => {
    const inv = d.investments.find((i) => i.id === investmentId)
    if (!inv || inv.status === "confirmed") return
    firstSponsor = !d.investments.some((i) => i.eventId === inv.eventId && i.status === "confirmed")
    inv.status = "confirmed"
    inv.history.push({ state: "confirmed", at: nowIso(), by: findEvent(d, inv.eventId)?.organizerId ?? "" })
    // The spend plan a confirmed sponsorship is tracked against (investment-tracking
    // dashboard). Milestones are marked reached as the event actually progresses.
    if (inv.expenseLedger.length === 0) {
      inv.expenseLedger = [
        { label: "Venue deposit", amountMock: Math.round(inv.amountMock * 0.3), milestoneReached: false },
        { label: "Sponsor kits", amountMock: Math.round(inv.amountMock * 0.2), milestoneReached: false },
        { label: "Prize payout", amountMock: Math.round(inv.amountMock * 0.5), milestoneReached: false },
      ]
    }
    const e = findEvent(d, inv.eventId)
    const firm = d.investorProfiles.find((p) => p.userId === inv.investorId)
    if (e && firm && !e.sponsors.some((s) => s.name === firm.firmName)) {
      e.sponsors.push({ name: firm.firmName, logo: firm.firmLogo, tier: inv.tier })
    }
    notify(d, inv.investorId, "sponsorship", `${e?.title ?? "The organizer"} confirmed your ${inv.tier} sponsorship.`, threadOf(d, "sponsorship", inv.id))
  })
  return { firstSponsor }
}

// Declined interest stays on the investor's record, marked Declined (Mitul's call);
// they're told, and can express interest again.
export function declineSponsorship(investmentId: string) {
  logTask("action", "declineSponsorship")
  update((d) => {
    const inv = d.investments.find((i) => i.id === investmentId)
    if (!inv || inv.status !== "interested") return
    inv.status = "declined"
    const e = findEvent(d, inv.eventId)
    inv.history.push({ state: "declined", at: nowIso(), by: e?.organizerId ?? "" })
    notify(d, inv.investorId, "sponsorship", `${e?.title ?? "An event"} declined your ${inv.tier} interest.`, threadOf(d, "sponsorship", inv.id))
  })
}

// The investor takes back interest the organizer hasn't answered yet (p6).
export function withdrawInterest(investmentId: string) {
  logTask("action", "withdrawInterest")
  update((d) => {
    const inv = d.investments.find((i) => i.id === investmentId)
    if (!inv || inv.status !== "interested") return
    inv.status = "withdrawn"
    inv.history.push({ state: "withdrawn", at: nowIso(), by: inv.investorId })
    const e = findEvent(d, inv.eventId)
    const firm = d.investorProfiles.find((p) => p.userId === inv.investorId)?.firmName ?? "An investor"
    if (e) notify(d, e.organizerId, "interest", `${firm} withdrew their interest in ${e.title}.`, threadOf(d, "sponsorship", inv.id))
  })
}

// Closing out a sponsorship once the event is over (p6-10): it moves to Completed.
export function completeSponsorship(investmentId: string): ActionResult {
  logTask("action", "completeSponsorship")
  const inv = db().investments.find((i) => i.id === investmentId)
  const event = inv && findEvent(db(), inv.eventId)
  if (!inv || inv.status !== "confirmed" || !event) return fail("Only a confirmed sponsorship can be completed.")
  if (event.status !== "past") return fail("You can complete it once the event is over.")
  update((d) => {
    const i = d.investments.find((x) => x.id === investmentId)!
    i.completedAt = nowIso()
    i.history.push({ state: "completed", at: i.completedAt, by: i.investorId })
  })
  return ok
}

// QR signup: a new firm becomes a real investor account.
export function createInvestorAccount(firmName: string, focusArea: string): string {
  logTask("action", "createInvestorAccount")
  const userId = newId("user-investor")
  update((d) => {
    const avatar = `https://api.dicebear.com/9.x/shapes/svg?seed=${encodeURIComponent(firmName)}`
    const user: User = {
      id: userId,
      name: firmName,
      avatar,
      email: `${firmName.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@example.com`,
      city: "",
      cityTier: 1,
      roles: ["investor"],
      joinedDate: new Date().toISOString(),
    }
    const profile: InvestorProfile = {
      userId,
      firmName,
      firmLogo: avatar,
      focusAreas: focusArea ? [focusArea] : [],
      followedEvents: [],
      investments: [],
    }
    d.users.push(user)
    d.investorProfiles.push(profile)
  })
  return userId
}

// ---------- judging ----------

function refreshLeaderboard(d: DbData, eventId: string) {
  const e = findEvent(d, eventId)
  if (e) e.leaderboard = computeLeaderboard(e, d.judging.scores[eventId] ?? {}, d.judging.rubricEnabled[eventId] ?? false)
}

// Each judge's score is their own; clearing it removes only theirs.
export function setScore(eventId: string, judgeId: string, teamId: string, score: Omit<JudgeScore, "scoredAt"> | null) {
  logTask("action", "setScore")
  update((d) => {
    const byJudge = ((d.judging.scores[eventId] ??= {})[judgeId] ??= {})
    if (score === null) delete byJudge[teamId]
    else byJudge[teamId] = { ...score, scoredAt: new Date().toISOString() }
    refreshLeaderboard(d, eventId)
  })
}

export function setRubricEnabled(eventId: string, enabled: boolean) {
  update((d) => {
    d.judging.rubricEnabled[eventId] = enabled
    refreshLeaderboard(d, eventId)
  })
}

export function publishLeaderboard(eventId: string) {
  logTask("action", "publishLeaderboard")
  update((d) => {
    d.judging.published[eventId] = true
    const e = findEvent(d, eventId)
    if (!e) return
    d.submissions.forEach((sub) => {
      if (sub.eventId === eventId && sub.status === "submitted") sub.status = "published"
    })
    e.status = deriveStatus(e.dates, true)
    const members = new Set(d.teams.filter((t) => t.eventId === eventId).flatMap((t) => t.members.map((m) => m.userId)))
    members.forEach((userId) => notify(d, userId, "results", `Results for ${e.title} are out.`, `/events/${e.id}#leaderboard`))
    d.judgeInvitations
      .filter((j) => j.eventId === eventId && j.status === "accepted")
      .forEach((j) => notify(d, j.recruiterId, "results", `${e.title}'s organizer published the results you helped judge.`, `/events/${e.id}#leaderboard`))
  })
}

// Pulls results back to a draft to correct them.
export function unpublishLeaderboard(eventId: string) {
  update((d) => {
    d.judging.published[eventId] = false
    const e = findEvent(d, eventId)
    if (e) e.status = deriveStatus(e.dates, false)
  })
}

export function inviteJudge(eventId: string, recruiterId: string): ActionResult {
  logTask("action", "inviteJudge")
  if (db().judgeInvitations.some((j) => j.eventId === eventId && j.recruiterId === recruiterId && j.status !== "declined"))
    return fail("Already invited.")
  const organizerId = findEvent(db(), eventId)?.organizerId ?? ""
  if (isBlocked(db(), organizerId, recruiterId)) return fail("You can't invite this person.")
  update((d) => {
    const prior = d.judgeInvitations.find((j) => j.eventId === eventId && j.recruiterId === recruiterId)
    const at = nowIso()
    if (prior) {
      prior.status = "pending"
      prior.history.push({ state: "pending", at, by: organizerId })
    } else d.judgeInvitations.push({ eventId, recruiterId, status: "pending", createdAt: at, history: [{ state: "pending", at, by: organizerId }] })
    const e = findEvent(d, eventId)
    const conv = postRequest(d, organizerId, recruiterId, { kind: "judging", id: eventId }, `Would you judge ${e?.title ?? "our event"}? You'd score the teams' projects.`, {
      kind: "judge-invite",
      id: `${eventId}:${recruiterId}`,
    })
    notify(d, recruiterId, "judging", `You've been invited to judge ${e?.title ?? "an event"}.`, `/inbox/${conv}`)
  })
  return ok
}

export function respondToJudgeInvite(eventId: string, recruiterId: string, accept: boolean) {
  logTask("action", "respondToJudgeInvite")
  update((d) => {
    const inv = d.judgeInvitations.find((j) => j.eventId === eventId && j.recruiterId === recruiterId)
    if (!inv || inv.status !== "pending") return
    inv.status = accept ? "accepted" : "declined"
    inv.history.push({ state: inv.status, at: nowIso(), by: recruiterId })
    const e = findEvent(d, eventId)
    const company = d.recruiterProfiles.find((r) => r.userId === recruiterId)?.companyName ?? "A recruiter"
    if (e)
      notify(d, e.organizerId, "judging", `${nameOf(d, recruiterId)} (${company}) ${accept ? "accepted" : "declined"} your invite to judge ${e.title}.`, threadOf(d, "judge-invite", `${eventId}:${recruiterId}`))
  })
}

// ---------- recruiter ----------

export function sendInterviewRequest(
  recruiterId: string,
  participantId: string,
  eventId: string,
  slots: string[],
  note?: string
): InterviewRequest | undefined {
  logTask("action", "sendInterviewRequest")
  const active = db().interviewRequests.find(
    (r) =>
      r.recruiterId === recruiterId &&
      r.participantId === participantId &&
      (r.status === "requested" || r.status === "scheduled")
  )
  if (active || !eventId || slots.length === 0 || isBlocked(db(), recruiterId, participantId) || !canContact(db(), participantId)) return undefined
  const request: InterviewRequest = {
    id: newId("interview"),
    recruiterId,
    participantId,
    eventId,
    status: "requested",
    createdAt: new Date().toISOString(),
    slots: slots.slice(0, 3),
    history: [{ state: "requested", at: nowIso(), by: recruiterId }],
    ...(note?.trim() ? { note: note.trim() } : {}),
  }
  update((d) => {
    d.interviewRequests.push(request)
    const company = d.recruiterProfiles.find((r) => r.userId === recruiterId)?.companyName ?? "A company"
    const conv = postRequest(
      d,
      recruiterId,
      participantId,
      { kind: "candidate", id: participantId },
      request.note ?? `Hi ${nameOf(d, participantId).split(" ")[0]} — your hackathon work stood out. Could we set up a short interview?`,
      { kind: "interview", id: request.id }
    )
    notify(d, participantId, "interview", `${company} wants to fast-track you to an interview — pick a time.`, `/inbox/${conv}`)
  })
  return request
}

// The participant answers (Mitul's call): picking one of the proposed slots
// schedules the interview; no slot means declined.
export function respondToInterview(id: string, slot: string | null) {
  logTask("action", "respondToInterview")
  update((d) => {
    const r = d.interviewRequests.find((x) => x.id === id)
    if (!r || r.status !== "requested") return
    if (slot && r.slots.includes(slot)) {
      r.status = "scheduled"
      r.scheduledAt = slot
    } else {
      r.status = "declined"
    }
    r.history.push({ state: r.status, at: nowIso(), by: r.participantId })
    const when = r.scheduledAt
      ? ` for ${new Date(r.scheduledAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}`
      : ""
    const outcome = r.status === "scheduled" ? `scheduled your interview${when}` : "declined your interview request"
    notify(d, r.recruiterId, "interview", `${nameOf(d, r.participantId)} ${outcome}.`, threadOf(d, "interview", r.id))
  })
}

export function withdrawInterview(id: string) {
  logTask("action", "withdrawInterview")
  update((d) => {
    const r = d.interviewRequests.find((x) => x.id === id)
    if (!r || r.status === "declined" || r.status === "withdrawn") return
    r.status = "withdrawn"
    r.history.push({ state: "withdrawn", at: nowIso(), by: r.recruiterId })
    const company = d.recruiterProfiles.find((p) => p.userId === r.recruiterId)?.companyName ?? "The recruiter"
    notify(d, r.participantId, "interview", `${company} withdrew their interview request.`, threadOf(d, "interview", r.id))
  })
}

// Recruiter outreach: each recipient gets the message in their own thread with the
// recruiter (the same thread as any interview request). Blocked recipients are skipped.
export function sendMessages(fromUserId: string, toUserIds: string[], bodyFor: (userId: string) => string): number {
  logTask("action", "sendMessages")
  const reachable = toUserIds.filter((to) => !isBlocked(db(), fromUserId, to) && canContact(db(), to))
  update((d) => {
    const company = d.recruiterProfiles.find((r) => r.userId === fromUserId)?.companyName ?? nameOf(d, fromUserId)
    for (const toUserId of reachable) {
      const conv = ensureConversation(d, fromUserId, toUserId, { kind: "candidate", id: toUserId })
      addMessage(d, conv, fromUserId, bodyFor(toUserId)).bulk = true
      markReadIn(d, conv, fromUserId)
      threadNotify(d, toUserId, conv, `New message from ${company}.`)
    }
  })
  return reachable.length
}

export function setVisibility(userId: string, patch: Partial<ProfileVisibility>) {
  logTask("action", "setVisibility")
  update((d) => {
    const p = d.participantProfiles.find((x) => x.userId === userId)
    if (p) p.visibility = { ...visibilityOf(p), ...patch }
  })
}

// Closing a candidate records how it ended (p5-06); reopening returns them to the
// stage their records imply.
export function closeCandidate(recruiterId: string, candidateId: string, outcome: string) {
  logTask("action", "closeCandidate")
  update((d) => {
    const entries = (d.pipeline[recruiterId] ??= {})
    const entry = (entries[candidateId] ??= { addedAt: nowIso() })
    entry.outcome = outcome
    entry.closedAt = nowIso()
  })
}

export function reopenCandidate(recruiterId: string, candidateId: string) {
  logTask("action", "reopenCandidate")
  update((d) => {
    const entry = d.pipeline[recruiterId]?.[candidateId]
    if (!entry) return
    delete entry.outcome
    delete entry.closedAt
  })
}

export function toggleShortlist(recruiterId: string, participantId: string) {
  logTask("action", "toggleShortlist")
  update((d) => {
    const list = (d.shortlists[recruiterId] ??= [])
    const i = list.indexOf(participantId)
    const entries = (d.pipeline[recruiterId] ??= {})
    if (i >= 0) {
      list.splice(i, 1)
      // Un-shortlisting someone you never contacted takes them off the pipeline.
      if (!entries[participantId]?.closedAt) delete entries[participantId]
    } else {
      list.push(participantId)
      entries[participantId] ??= { addedAt: nowIso() }
    }
  })
}

// ---------- notifications, playbook, profile ----------

export function markNotificationRead(id: string) {
  update((d) => {
    const n = d.notifications.find((x) => x.id === id)
    if (n) n.read = true
  })
}

export function markAllNotificationsRead(userId: string) {
  update((d) => {
    d.notifications.forEach((n) => {
      if (n.userId === userId) n.read = true
    })
  })
}

export function togglePlaybookStep(eventId: string, stepId: string) {
  update((d) => {
    const done = (d.playbookDone[eventId] ??= [])
    const i = done.indexOf(stepId)
    if (i >= 0) done.splice(i, 1)
    else done.push(stepId)
  })
}

export function setTrustConnection(userId: string, source: "github" | "linkedin", connected: boolean) {
  logTask("action", "setTrustConnection")
  update((d) => {
    const p = d.participantProfiles.find((x) => x.userId === userId)
    if (!p) return
    p.trustScore.connected[source] = connected
    const at = (p.trustScore.connectedAt ??= {})
    if (connected) at[source] = nowIso()
    else delete at[source]
    p.trustScore.overallScore = computeTrustScore(p.trustScore)
  })
}

function getEventNow(eventId: string) {
  return db().events.find((e) => e.id === eventId)
}

export function updateUser(userId: string, patch: { name?: string; city?: string; cityTier?: CityTier }) {
  update((d) => {
    const u = d.users.find((x) => x.id === userId)
    if (u) Object.assign(u, patch)
  })
}

export function updateParticipantProfile(
  userId: string,
  patch: {
    skills?: string[]
    interests?: string[]
    experienceLevel?: ExperienceLevel
    portfolioLinks?: { github?: string; linkedin?: string; website?: string }
  }
) {
  update((d) => {
    const p = d.participantProfiles.find((x) => x.userId === userId)
    if (p) Object.assign(p, patch)
  })
}

export function updateOrganizerProfile(userId: string, patch: { orgName?: string; isFirstTimeOrganizer?: boolean }) {
  update((d) => {
    const p = d.organizerProfiles.find((x) => x.userId === userId)
    if (p) Object.assign(p, patch)
  })
}

export function updateRecruiterProfile(
  userId: string,
  patch: { companyName?: string; industryTags?: string[]; openRoles?: string[] }
) {
  update((d) => {
    const p = d.recruiterProfiles.find((x) => x.userId === userId)
    if (p) Object.assign(p, patch)
  })
}

export function updateInvestorProfile(userId: string, patch: { firmName?: string; focusAreas?: string[] }) {
  update((d) => {
    const p = d.investorProfiles.find((x) => x.userId === userId)
    if (p) Object.assign(p, patch)
  })
}

export function setPreferences(userId: string, patch: Partial<{ deadlineReminders: boolean; emailDigest: boolean }>) {
  update((d) => {
    const current = d.preferences[userId] ?? { deadlineReminders: true, emailDigest: true }
    d.preferences[userId] = { ...current, ...patch }
  })
}

export function updateSubmission(
  id: string,
  patch: Partial<Pick<Submission, "title" | "description" | "demoLink" | "repoLink" | "techTags" | "status">>
) {
  logTask("action", "updateSubmission")
  update((d) => {
    const sub = d.submissions.find((x) => x.id === id)
    if (sub) Object.assign(sub, patch)
  })
}

// ---------- team space (p4-06 … p4-11) ----------

const findTeam = (d: DbData, teamId: string) => d.teams.find((t) => t.id === teamId)
const isMemberOf = (d: DbData, teamId: string, userId: string) => !!findTeam(d, teamId)?.members.some((m) => m.userId === userId)

export function addTask(teamId: string, actorId: string, title: string, ownerId?: string, due?: string): ActionResult {
  logTask("action", "addTask")
  if (!title.trim()) return fail("Name the task.")
  if (!isMemberOf(db(), teamId, actorId)) return fail("Only team members can edit the checklist.")
  update((d) => {
    findTeam(d, teamId)?.tasks.push({ id: taskId(), title: title.trim(), done: false, ...(ownerId ? { ownerId } : {}), ...(due ? { due } : {}) })
  })
  return ok
}

export function updateTask(teamId: string, taskId: string, patch: { done?: boolean; ownerId?: string | null; due?: string | null }) {
  logTask("action", "updateTask")
  update((d) => {
    const task = findTeam(d, teamId)?.tasks.find((t) => t.id === taskId)
    if (!task) return
    if (patch.done !== undefined) task.done = patch.done
    if (patch.ownerId !== undefined) {
      if (patch.ownerId) task.ownerId = patch.ownerId
      else delete task.ownerId
    }
    if (patch.due !== undefined) {
      if (patch.due) task.due = patch.due
      else delete task.due
    }
  })
}

export function removeTask(teamId: string, taskId: string) {
  logTask("action", "removeTask")
  update((d) => {
    const team = findTeam(d, teamId)
    if (team) team.tasks = team.tasks.filter((t) => t.id !== taskId)
  })
}

const validUrl = (url: string) => /^https?:\/\/\S+\.\S+/.test(url.trim())

export function addTeamLink(teamId: string, actorId: string, kind: TeamLinkKind, url: string): ActionResult {
  logTask("action", "addTeamLink")
  const team = findTeam(db(), teamId)
  if (!team || !isMemberOf(db(), teamId, actorId)) return fail("Only team members can pin links.")
  if (team.links.length >= MAX_LINKS) return fail(`A team can pin up to ${MAX_LINKS} links.`)
  if (!validUrl(url)) return fail("Enter a full link starting with https://")
  update((d) => {
    findTeam(d, teamId)?.links.push({ id: newId("link"), kind, url: url.trim() })
  })
  return ok
}

export function removeTeamLink(teamId: string, linkId: string) {
  update((d) => {
    const team = findTeam(d, teamId)
    if (team) team.links = team.links.filter((l) => l.id !== linkId)
  })
}

export function setTeamChatLink(teamId: string, actorId: string, url: string): ActionResult {
  logTask("action", "setTeamChatLink")
  if (!isMemberOf(db(), teamId, actorId)) return fail("Only team members can set the chat link.")
  if (url.trim() && !validUrl(url)) return fail("Enter a full link starting with https://")
  update((d) => {
    const team = findTeam(d, teamId)
    if (!team) return
    if (url.trim()) team.chatLink = url.trim()
    else delete team.chatLink
  })
  return ok
}

// Leaving is allowed while teams can still form (p4-11). The last member leaving
// dissolves the team; anyone remaining is told.
export function leaveTeam(teamId: string, userId: string): ActionResult {
  logTask("action", "leaveTeam")
  const d0 = db()
  const team = findTeam(d0, teamId)
  const event = team && findEvent(d0, team.eventId)
  if (!team || !event || !isMemberOf(d0, teamId, userId)) return fail("You're not on this team.")
  if (event.status !== "registration-open" && event.status !== "registration-closed") return fail("Teams are locked once the event starts.")
  update((d) => {
    const t = findTeam(d, teamId)!
    const e = findEvent(d, t.eventId)!
    t.members = t.members.filter((m) => m.userId !== userId)
    if (t.members.length === 0) {
      d.teams = d.teams.filter((x) => x.id !== teamId)
      e.teams = e.teams.filter((x) => x !== teamId)
      d.conversations = d.conversations.filter((c) => !(c.kind === "team" && c.context?.id === teamId))
      return
    }
    t.status = teamStatusFor(e, t.members.length)
    ensureTeamConversation(d, t.id, t.members.map((m) => m.userId))
    t.tasks.forEach((task) => {
      if (task.ownerId === userId) delete task.ownerId
    })
    t.members.forEach((m) =>
      notify(d, m.userId, "team", `${nameOf(d, userId)} left ${t.name}.`, `/participant/events/${e.id}#team`)
    )
  })
  return ok
}

// Cancelling registration needs you off any team first (p4-14).
export function cancelRegistration(eventId: string, userId: string): ActionResult {
  logTask("action", "cancelRegistration")
  const d0 = db()
  const event = findEvent(d0, eventId)
  if (!event || !event.registeredParticipantIds.includes(userId)) return fail("You're not registered for this event.")
  if (event.status !== "registration-open") return fail("Registration has closed, so it can't be cancelled here.")
  if (teamForUserAtEvent(d0.teams, userId, eventId)) return fail("Leave your team first.")
  update((d) => {
    const e = findEvent(d, eventId)!
    e.registeredParticipantIds = e.registeredParticipantIds.filter((u) => u !== userId)
    delete e.registeredAt[userId]
    d.invites.forEach((i) => {
      if (i.eventId === eventId && i.status === "pending" && (i.candidateUserId === userId || i.senderUserId === userId)) {
        i.status = "withdrawn"
        i.history.push({ state: "withdrawn", at: nowIso(), by: userId })
      }
    })
  })
  return ok
}

// Submitting (p4-12) timestamps the project for the organizer and judges; it can
// still be edited until the event ends.
export function submitProject(id: string, userId: string): ActionResult {
  logTask("action", "submitProject")
  const d0 = db()
  const sub = d0.submissions.find((x) => x.id === id)
  const team = sub && findTeam(d0, sub.teamId)
  const event = sub && findEvent(d0, sub.eventId)
  if (!sub || !team || !event || !isMemberOf(d0, team.id, userId)) return fail("Only the team can submit this project.")
  if (Date.now() > new Date(event.dates.end).getTime()) return fail("Submissions closed when the event ended.")
  update((d) => {
    const s = d.submissions.find((x) => x.id === id)!
    s.status = "submitted"
    s.submittedAt = nowIso()
    const t = findTeam(d, s.teamId)!
    t.members
      .filter((m) => m.userId !== userId)
      .forEach((m) => notify(d, m.userId, "team", `${nameOf(d, userId)} submitted ${s.title} for ${event.title}.`, `/participant/events/${event.id}#project`))
  })
  return ok
}

// Making a submitted project public on the team's profiles. Results publishing does
// this for every submitted project too.
export function publishProject(id: string) {
  logTask("action", "publishProject")
  update((d) => {
    const s = d.submissions.find((x) => x.id === id)
    if (s && s.status === "submitted") s.status = "published"
  })
}

// A team's project record, created the first time someone on the team starts it.
export function createSubmission(teamId: string, eventId: string, title: string): string {
  logTask("action", "createSubmission")
  const id = `submission-${teamId}`
  update((d) => {
    if (d.submissions.some((x) => x.id === id)) return
    d.submissions.push({ id, teamId, eventId, title, description: "", demoLink: "", techTags: [], status: "draft" })
  })
  return id
}
