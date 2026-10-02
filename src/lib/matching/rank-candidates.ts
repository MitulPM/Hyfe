import { db } from "@/lib/db/store"
import type { ExperienceLevel, ParticipantProfile } from "@/lib/mock-data"
import { isOnCompleteTeamAtEvent } from "@/lib/rules/team"
import { scoreTeammate } from "./score-teammate"

const TIER_INDEX: Record<ExperienceLevel, number> = {
  newcomer: 0,
  intermediate: 1,
  experienced: 2,
}

// "Adjacent" tiers are compatible (newcomer<->intermediate, intermediate<->experienced);
// newcomer<->experienced is not. See design.md's Experience-tier compatibility requirement.
// Exported so organizer/auto-grouping reuses the same tier logic rather than a copy.
export function isTierCompatible(a: ExperienceLevel, b: ExperienceLevel): boolean {
  return Math.abs(TIER_INDEX[a] - TIER_INDEX[b]) <= 1
}

// "Already on a complete team" is scoped to the event being viewed — a participant
// teamed elsewhere is still a candidate here. Exported so organizer/auto-grouping's
// unteamed-pool check reuses it rather than a second copy.
export function isOnCompleteTeamForEvent(candidate: ParticipantProfile, eventId: string): boolean {
  return isOnCompleteTeamAtEvent(db().teams, candidate.userId, eventId)
}

// Ranks candidates for the viewer within one event: excludes the viewer and anyone
// already on a complete team for THIS event, re-ranks (does not hard-filter) by
// experience-tier compatibility, then by score, then breaks ties by trust score.
// See design.md — tier mismatch demotes, never hides.
export function rankCandidates(
  viewer: ParticipantProfile,
  candidates: ParticipantProfile[],
  eventId: string
): ParticipantProfile[] {
  return candidates
    .filter((c) => c.userId !== viewer.userId && !isOnCompleteTeamForEvent(c, eventId))
    .map((candidate) => ({
      candidate,
      score: scoreTeammate(viewer, candidate),
      tierCompatible: isTierCompatible(viewer.experienceLevel, candidate.experienceLevel),
    }))
    .sort((a, b) => {
      if (a.tierCompatible !== b.tierCompatible) return a.tierCompatible ? -1 : 1
      if (b.score !== a.score) return b.score - a.score
      return b.candidate.trustScore.overallScore - a.candidate.trustScore.overallScore
    })
    .map((entry) => entry.candidate)
}
