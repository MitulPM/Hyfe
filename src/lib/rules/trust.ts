import type { TrustScoreBreakdown } from "@/lib/mock-data/types"

// Documented trust formula (platform-foundations design.md): GitHub 45, LinkedIn 25,
// hackathon history 30, each normalised against a cap. Unverified profiles score 0 —
// on-platform history alone doesn't make a profile "verified".
const CAPS = { repos: 40, contributions: 900, stars: 120, endorsements: 30, connections: 500, participations: 9, wins: 4 }

const ratio = (value: number, cap: number) => Math.min(value, cap) / cap

export const TRUST_WEIGHTS = { github: 45, linkedin: 25, history: 30 }

// Each source's points toward the score, for explaining it (the trust page).
export function trustContributions(b: Omit<TrustScoreBreakdown, "overallScore">) {
  if (!b.connected.github && !b.connected.linkedin) return { github: 0, linkedin: 0, history: 0 }
  const github = b.connected.github
    ? 45 * (0.4 * ratio(b.github.reposShown, CAPS.repos) +
        0.4 * ratio(b.github.contributionsShown, CAPS.contributions) +
        0.2 * ratio(b.github.starsShown, CAPS.stars))
    : 0
  const linkedin = b.connected.linkedin
    ? 25 * (0.6 * ratio(b.linkedin.endorsementsShown, CAPS.endorsements) +
        0.4 * ratio(b.linkedin.connectionsShown, CAPS.connections))
    : 0
  const history =
    30 * (0.5 * ratio(b.hackathonHistory.participations, CAPS.participations) +
      0.5 * ratio(b.hackathonHistory.wins, CAPS.wins))
  return { github: Math.round(github), linkedin: Math.round(linkedin), history: Math.round(history) }
}

export function computeTrustScore(b: Omit<TrustScoreBreakdown, "overallScore">): number {
  const c = trustContributions(b)
  return c.github + c.linkedin + c.history
}
