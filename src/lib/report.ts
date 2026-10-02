import type { DbData } from "@/lib/db/store"
import { computeLeaderboard } from "@/lib/rules/leaderboard"

const PLACED = new Set(["Winner", "Runner-up", "Finalist"])

// One report model for an event (organizer/post-event-report and investor/roi-report
// read the same numbers). Everything is derived from what happened on Hyfe —
// registrations, teams, projects, results. The only figures that aren't are the
// organizer-reported impressions, and they're returned separately so the UI can
// label them as estimates.
export function eventReport(eventId: string, data: DbData) {
  const event = data.events.find((e) => e.id === eventId)
  if (!event) return undefined
  const registered = event.registeredParticipantIds.length
  const fromSmallCities = event.registeredParticipantIds.filter(
    (uid) => (data.users.find((u) => u.id === uid)?.cityTier ?? 1) >= 3
  ).length
  const teams = data.teams.filter((t) => t.eventId === eventId)
  const projects = data.submissions.filter((s) => s.eventId === eventId && s.status === "published")
  const talentLeads = data.participantProfiles.filter((p) =>
    p.pastHackathons.some((h) => h.eventId === eventId && PLACED.has(h.outcome))
  )
  const skillCounts = new Map<string, number>()
  event.registeredParticipantIds.forEach((uid) =>
    data.participantProfiles.find((p) => p.userId === uid)?.skills.forEach((s) => skillCounts.set(s, (skillCounts.get(s) ?? 0) + 1))
  )
  const published = data.judging.published[eventId] ?? false
  const confirmed = data.investments.filter((i) => i.eventId === eventId && i.status === "confirmed")
  return {
    event,
    registered,
    capacity: event.capacity,
    fromSmallCities,
    teams: teams.length,
    autoGrouped: teams.filter((t) => t.formedVia === "auto-grouped").length,
    projects,
    talentLeads,
    topSkills: [...skillCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
    updatesPosted: data.broadcastItems.filter((b) => b.eventId === eventId).length,
    podium: published
      ? computeLeaderboard(event, data.judging.scores[eventId] ?? {}, data.judging.rubricEnabled[eventId] ?? false).slice(0, 3)
      : [],
    confirmed,
    estimatedImpressions: confirmed.reduce((n, i) => n + i.roiSnapshot.impressions, 0),
  }
}
