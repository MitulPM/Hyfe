import type { Event, JudgeScore } from "@/lib/mock-data/types"

type LeaderboardEntry = Event["leaderboard"][number]
export type JudgeScores = Record<string, Record<string, JudgeScore>> // judgeId -> teamId -> score

export const RUBRIC_CRITERIA = ["innovation", "execution", "impact", "presentation"] as const
export type RubricCriterion = (typeof RUBRIC_CRITERIA)[number]

// One judge's score for a team as a 0–100 number: the rubric (four criteria, each
// 1–10, equal weight) when the event uses it and the judge filled it in, otherwise
// the judge's overall score.
export function judgeTeamScore(score: JudgeScore | undefined, rubricEnabled: boolean): number | undefined {
  if (!score) return undefined
  if (rubricEnabled && score.rubric) {
    const total = RUBRIC_CRITERIA.reduce((sum, c) => sum + score.rubric![c], 0)
    return Math.round(total * 2.5)
  }
  return score.overall
}

// A team's score is the average across every judge who scored it, so no judge
// overwrites another.
export function teamScore(teamId: string, scores: JudgeScores, rubricEnabled: boolean): number | undefined {
  const values = Object.values(scores)
    .map((byTeam) => judgeTeamScore(byTeam[teamId], rubricEnabled))
    .filter((v): v is number => v !== undefined)
  if (values.length === 0) return undefined
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length)
}

export function judgesWhoScored(teamId: string, scores: JudgeScores): string[] {
  return Object.entries(scores)
    .filter(([, byTeam]) => byTeam[teamId] !== undefined)
    .map(([judgeId]) => judgeId)
}

// Rank by descending average score; ties broken by team creation order (the order
// of `event.teams`).
export function computeLeaderboard(
  event: Pick<Event, "teams">,
  scores: JudgeScores,
  rubricEnabled = false
): LeaderboardEntry[] {
  return event.teams
    .map((teamId, creationIndex) => ({ teamId, score: teamScore(teamId, scores, rubricEnabled), creationIndex }))
    .filter((entry): entry is { teamId: string; score: number; creationIndex: number } => entry.score !== undefined)
    .sort((a, b) => b.score - a.score || a.creationIndex - b.creationIndex)
    .map(({ teamId, score }, i) => ({ teamId, score, rank: i + 1 }))
}
