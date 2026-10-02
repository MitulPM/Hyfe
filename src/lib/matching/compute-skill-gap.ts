import { db } from "@/lib/db/store"
import type { ParticipantProfile, Team } from "@/lib/mock-data"
import { SKILLS } from "@/lib/mock-data/pools"

export interface SkillGapEntry {
  skill: string
  present: boolean
}

// Per design.md: with no team yet, only the viewer's own skills count as "filled" —
// every other tag is a gap. With a team, every member's skills count.
export function computeSkillGap(viewer: ParticipantProfile, team?: Team): SkillGapEntry[] {
  const filledSkills = new Set<string>(viewer.skills)

  if (team) {
    for (const member of team.members) {
      const memberProfile = db().participantProfiles.find((p) => p.userId === member.userId)
      memberProfile?.skills.forEach((skill) => filledSkills.add(skill))
    }
  }

  return SKILLS.map((skill) => ({ skill, present: filledSkills.has(skill) }))
}
