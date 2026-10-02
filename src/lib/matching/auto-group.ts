import type { ParticipantProfile } from "@/lib/mock-data"
import { isTierCompatible } from "./rank-candidates"
import { scoreTeammate } from "./score-teammate"

// Matches the seeded data's typical team size (docs/Data Model.md seeding guidance).
const TARGET_TEAM_SIZE = 3

// Greedy grouping over the same scoring engine participant/team-matching uses — not
// a separate or simplified algorithm. Groups fill toward the target size, then any
// leftover group below the event's minimum is folded into the others (never a
// "team" of one), within the event's maximum.
export function autoGroup(pool: ParticipantProfile[], teamSize = { min: 2, max: 5 }): ParticipantProfile[][] {
  const target = Math.min(Math.max(TARGET_TEAM_SIZE, teamSize.min), teamSize.max)
  const remaining = [...pool].sort((a, b) => b.trustScore.overallScore - a.trustScore.overallScore)
  const groups: ParticipantProfile[][] = []

  while (remaining.length > 0) {
    const seed = remaining.shift()!
    const group = [seed]

    while (group.length < target && remaining.length > 0) {
      const ranked = remaining
        .map((candidate) => ({
          candidate,
          avgScore: group.reduce((sum, member) => sum + scoreTeammate(member, candidate), 0) / group.length,
          tierCompatible: group.every((member) => isTierCompatible(member.experienceLevel, candidate.experienceLevel)),
        }))
        .sort((a, b) => {
          if (a.tierCompatible !== b.tierCompatible) return a.tierCompatible ? -1 : 1
          return b.avgScore - a.avgScore
        })

      const next = ranked[0].candidate
      group.push(next)
      remaining.splice(remaining.indexOf(next), 1)
    }

    groups.push(group)
  }

  return balanceGroups(groups, teamSize)
}

// Folds an undersized last group into the others while they have room; if they
// don't, it stays as a smaller team rather than overfilling anyone.
export function balanceGroups<T>(groups: T[][], teamSize: { min: number; max: number }): T[][] {
  const result = groups.map((g) => [...g])
  const last = result[result.length - 1]
  if (result.length < 2 || !last || last.length >= teamSize.min) return result
  result.pop()
  for (const member of last) {
    const roomiest = result.filter((g) => g.length < teamSize.max).sort((a, b) => a.length - b.length)[0]
    if (roomiest) roomiest.push(member)
    else result.push([member])
  }
  return result.filter((g) => g.length > 0)
}
