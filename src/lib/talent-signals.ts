import { db } from "@/lib/db/store"
import type { ParticipantProfile } from "@/lib/mock-data"

const OUTCOME_RANK: Record<string, number> = { Winner: 0, "Runner-up": 1, Finalist: 2, Participant: 3 }

export type PastHackathon = ParticipantProfile["pastHackathons"][number]

// The candidate's strongest placement — the hiring signal the recruiter pages surface,
// and the event an interview request is attributed to.
export function bestHackathon(candidate: ParticipantProfile): PastHackathon | undefined {
  return [...candidate.pastHackathons].sort(
    (a, b) => (OUTCOME_RANK[a.outcome] ?? 9) - (OUTCOME_RANK[b.outcome] ?? 9)
  )[0]
}

// Event an interview request is tied to: their best placement, else any event they
// registered for. InterviewRequest.eventId is required by the data model.
export function fastTrackEventId(candidate: ParticipantProfile): string {
  return (
    bestHackathon(candidate)?.eventId ??
    db().events.find((e) => e.registeredParticipantIds.includes(candidate.userId))?.id ??
    ""
  )
}

// The role this candidate filled on each past team (from Team.members), aggregated —
// e.g. [{ role: "Backend", count: 3 }] over 5 hackathons.
export function roleSummary(candidate: ParticipantProfile): { role: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const h of candidate.pastHackathons) {
    const role = db().teams.find((t) => t.id === h.teamId)?.members.find((m) => m.userId === candidate.userId)?.role
    if (role) counts.set(role, (counts.get(role) ?? 0) + 1)
  }
  return [...counts.entries()].map(([role, count]) => ({ role, count })).sort((a, b) => b.count - a.count)
}

// "Top performers this week" must actually mean this week: rank only candidates
// whose most recent on-platform hackathon ended within the window; if nobody
// qualifies, fall back to the overall top and say so (recent: false) so the label
// never claims recency the data doesn't have. See openspec/specs/recruiter/dashboard-widgets.
export function getRecentTopPerformers(
  participants: ParticipantProfile[],
  now = new Date(),
  windowDays = 7,
  limit = 5
): { performers: ParticipantProfile[]; recent: boolean } {
  const windowStart = now.getTime() - windowDays * 86_400_000
  const byScore = (a: ParticipantProfile, b: ParticipantProfile) =>
    b.trustScore.overallScore - a.trustScore.overallScore

  const recent = participants.filter((p) => {
    // Only hackathons that have actually ended count — a team can be recorded at an
    // event still in progress, and that mustn't push "most recent" into the future.
    const ends = p.pastHackathons
      .map((h) => db().events.find((e) => e.id === h.eventId)?.dates.end)
      .filter((d): d is string => Boolean(d))
      .map((d) => new Date(d).getTime())
      .filter((t) => t <= now.getTime())
    if (ends.length === 0) return false
    return Math.max(...ends) >= windowStart
  })

  // "Top" this week means how they placed first, then verified trust.
  const byPlacement = (a: ParticipantProfile, b: ParticipantProfile) =>
    (OUTCOME_RANK[bestHackathon(a)?.outcome ?? ""] ?? 9) - (OUTCOME_RANK[bestHackathon(b)?.outcome ?? ""] ?? 9) ||
    byScore(a, b)
  if (recent.length > 0) return { performers: [...recent].sort(byPlacement).slice(0, limit), recent: true }
  return { performers: [...participants].sort(byScore).slice(0, limit), recent: false }
}
