import type { Event, Team } from "@/lib/mock-data/types"

// One source of truth for team-size rules (Mitul's call, platform-foundations):
// a team is complete once it reaches the event's minimum and can never exceed its
// maximum. Default 2–5, matching the seeded "Teams of 2–5" rules text.
export const DEFAULT_TEAM_SIZE = { min: 2, max: 5 }

export function teamStatusFor(event: Pick<Event, "teamSize">, memberCount: number): Team["status"] {
  return memberCount >= event.teamSize.min ? "complete" : "forming"
}

export function isTeamFull(event: Pick<Event, "teamSize">, team: Team): boolean {
  return team.members.length >= event.teamSize.max
}

// Membership is always derived from one event's Team records — never from a
// global "current team" pointer, which can't represent someone teamed at several
// events (the bug class the critique found four times).
export function teamForUserAtEvent(teams: Team[], userId: string, eventId: string): Team | undefined {
  return teams.find((t) => t.eventId === eventId && t.members.some((m) => m.userId === userId))
}

export function teamsForUser(teams: Team[], userId: string): Team[] {
  return teams.filter((t) => t.members.some((m) => m.userId === userId))
}

export function isOnCompleteTeamAtEvent(teams: Team[], userId: string, eventId: string): boolean {
  return teamForUserAtEvent(teams, userId, eventId)?.status === "complete"
}
