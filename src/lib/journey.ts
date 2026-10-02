import type { DbData } from "@/lib/mock-data/seed"
import type { Event, Submission, Team } from "@/lib/mock-data/types"
import { formatDate } from "@/lib/format"
import { openInvitesFor } from "@/lib/inbox"
import { THEME_SKILL_MAP } from "@/lib/matching/theme-skill-map"
import { isTeamFull, teamForUserAtEvent } from "@/lib/rules/team"

// A participant's path through one event (p4-01 … p4-15): milestones, the one next
// action, and the rules the journey page's sections follow. Derived from the store.

export type MilestoneState = "done" | "current" | "upcoming" | "optional" | "n/a"
export interface Milestone {
  key: "registered" | "team" | "building" | "submitted" | "results"
  label: string
  state: MilestoneState
}

export const teamsCanForm = (event: Event) => event.status === "registration-open" || event.status === "registration-closed"
export const registrationCancellable = (event: Event) => event.status === "registration-open"
const building = (event: Event) => event.status === "live"
const over = (event: Event) => event.status === "judging" || event.status === "past"

export interface JourneyContext {
  event: Event
  team?: Team
  submission?: Submission
  registered: boolean
  resultsPublished: boolean
}

export function journeyContext(d: DbData, eventId: string, userId: string): JourneyContext | undefined {
  const event = d.events.find((e) => e.id === eventId)
  if (!event) return undefined
  const team = teamForUserAtEvent(d.teams, userId, eventId)
  return {
    event,
    team,
    submission: team ? d.submissions.find((s) => s.teamId === team.id) : undefined,
    registered: event.registeredParticipantIds.includes(userId),
    resultsPublished: event.judgingEnabled && (d.judging.published[eventId] ?? false),
  }
}

export function milestones({ event, team, submission, resultsPublished }: JourneyContext): Milestone[] {
  const started = building(event) || over(event)
  const submitted = started && (submission?.status === "submitted" || submission?.status === "published")
  const teamDone = team?.status === "complete"
  return [
    { key: "registered", label: "Registered", state: "done" },
    { key: "team", label: "Team", state: teamDone ? "done" : teamsCanForm(event) || event.status === "upcoming" ? "current" : "n/a" },
    {
      key: "building",
      label: "Building",
      state: submitted || over(event) ? (team ? "done" : "n/a") : building(event) ? "current" : "upcoming",
    },
    { key: "submitted", label: "Submitted", state: submitted ? "done" : !team && over(event) ? "n/a" : building(event) ? "current" : over(event) ? "n/a" : "upcoming" },
    {
      key: "results",
      label: "Results",
      state: !event.judgingEnabled ? "optional" : resultsPublished ? "done" : event.status === "judging" ? "current" : "upcoming",
    },
  ]
}

export interface NextAction {
  label: string
  to?: string // a link…
  action?: "start-project" // …or something the page does
}

export function nextAction(d: DbData, ctx: JourneyContext, userId: string): NextAction {
  const { event, team, submission } = ctx
  const base = `/participant/events/${event.id}`
  const invites = openInvitesFor(d, userId, event.id)
  if (!team && invites.length) {
    const conv = d.messages.find((m) => m.request?.kind === "team-invite" && m.request.id === invites[0].id)?.conversationId
    return { label: `Reply to ${invites.length} team invite${invites.length === 1 ? "" : "s"}`, to: conv ? `/inbox/${conv}` : "/inbox" }
  }
  if (teamsCanForm(event) && !team) return { label: "Find teammates", to: `/participant/team-matching?eventId=${event.id}` }
  if (teamsCanForm(event) && team && team.status !== "complete")
    return { label: `Find ${event.teamSize.min - team.members.length} more teammate${event.teamSize.min - team.members.length === 1 ? "" : "s"}`, to: `/participant/team-matching?eventId=${event.id}` }
  if (event.status === "upcoming" || teamsCanForm(event)) return { label: `Get ready for kickoff on ${formatDate(event.dates.start)}`, to: `${base}#team` }
  if (building(event)) {
    if (!team) return { label: "Follow the event's updates", to: `${base}#updates` }
    if (!submission) return { label: "Start your project page", action: "start-project" }
    if (submission.status === "draft") return { label: `Submit your project before ${formatDate(event.dates.end)}`, to: `${base}#project` }
    return { label: "Project submitted — keep an eye on updates", to: `${base}#updates` }
  }
  if (ctx.resultsPublished) return { label: "See how your team placed", to: `${base}#results` }
  if (event.status === "judging" && event.judgingEnabled) return { label: "Judging is under way — results soon", to: `${base}#results` }
  if (submission && submission.status !== "published") return { label: "Publish your project to your profile", to: `${base}#project` }
  return { label: "Find your next event", to: "/participant/feed" }
}

// ---------- submission checklist (p4-12) ----------

const isUrl = (s: string) => /^https?:\/\/\S+\.\S+/.test(s.trim())

export function submissionChecklist(s: Submission, team: Team): { label: string; done: boolean; required: boolean }[] {
  return [
    { label: "A project name", done: s.title.trim().length > 0 && s.title !== `${team.name}'s project`, required: true },
    { label: "What it does (a few sentences)", done: s.description.trim().length >= 40, required: true },
    { label: "A working demo link", done: isUrl(s.demoLink), required: true },
    { label: "Source code link", done: isUrl(s.repoLink ?? ""), required: false },
    { label: "Tech used", done: s.techTags.length > 0, required: false },
  ]
}

export const canSubmit = (s: Submission, team: Team) => submissionChecklist(s, team).every((c) => !c.required || c.done)

// ---------- skill coverage (p4-05) ----------

export function skillCoverage(d: DbData, event: Event, team: Team) {
  const needed = THEME_SKILL_MAP[event.theme] ?? []
  const have = new Set(team.members.flatMap((m) => d.participantProfiles.find((p) => p.userId === m.userId)?.skills ?? []))
  const covered = needed.filter((s) => have.has(s))
  const gaps = needed.filter((s) => !have.has(s))
  // Registrants here who aren't on a full team and bring a missing skill.
  const teamed = new Set(d.teams.filter((t) => t.eventId === event.id && t.status === "complete").flatMap((t) => t.members.map((m) => m.userId)))
  const suggestions = isTeamFull(event, team) || !teamsCanForm(event)
    ? []
    : d.participantProfiles
        .filter((p) => event.registeredParticipantIds.includes(p.userId) && !teamed.has(p.userId) && !team.members.some((m) => m.userId === p.userId))
        .filter((p) => p.skills.some((s) => gaps.includes(s)))
        .slice(0, 3)
  return { needed, covered, gaps, suggestions }
}
