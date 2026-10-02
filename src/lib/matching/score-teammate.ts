import type { ParticipantProfile } from "@/lib/mock-data"

// 90/10 complementary-role weighting — see the archived participant-team-matching change (openspec/changes/archive).
// A candidate whose skills don't overlap the viewer's at all scores 0.9 (pure complementarity);
// a candidate whose skills fully overlap the viewer's scores 0.1 (pure duplication).
export function scoreTeammate(viewer: ParticipantProfile, candidate: ParticipantProfile): number {
  if (candidate.skills.length === 0) return 0
  const overlapCount = candidate.skills.filter((skill) => viewer.skills.includes(skill)).length
  const overlap = overlapCount / candidate.skills.length
  const complementarity = 1 - overlap
  return 0.9 * complementarity + 0.1 * overlap
}
