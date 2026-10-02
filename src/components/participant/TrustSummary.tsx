import { Progress } from "@/components/ui/progress"
import type { TrustScoreBreakdown } from "@/lib/mock-data"
import { scoreColor } from "@/lib/score-color"

// The trust score with what backs it — never a bare number (critique 02/04).
// `onHyfe` is how many of those hackathons happened on Hyfe; the totals can include
// events elsewhere, and the UI says so rather than leaving the numbers to disagree.
export function TrustSummary({ trust, onHyfe }: { trust: TrustScoreBreakdown; onHyfe?: number }) {
  const sources = [
    trust.connected.github &&
      `GitHub: ${trust.github.reposShown} repos, ${trust.github.contributionsShown} contributions, ${trust.github.starsShown} stars`,
    trust.connected.linkedin &&
      `LinkedIn: ${trust.linkedin.endorsementsShown} endorsements, ${trust.linkedin.connectionsShown} connections`,
    `Hackathons: ${trust.hackathonHistory.participations} entered${onHyfe !== undefined && onHyfe < trust.hackathonHistory.participations ? ` (${onHyfe} on Hyfe)` : ""}, ${trust.hackathonHistory.wins} won`,
  ].filter(Boolean) as string[]

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-4">
        <span className="text-3xl font-semibold tracking-tight" style={{ color: scoreColor(trust.overallScore) }}>
          {trust.overallScore}
        </span>
        <div className="flex flex-1 flex-col gap-1">
          <Progress value={trust.overallScore} className="h-2" aria-label={`Trust score ${trust.overallScore} of 100`} />
          <span className="text-muted-foreground text-xs">
            Trust score out of 100 ·{" "}
            {trust.connected.github || trust.connected.linkedin ? "verified sources connected" : "no sources verified yet"}
          </span>
        </div>
      </div>
      <ul className="text-muted-foreground flex flex-col gap-1 text-sm">
        {sources.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  )
}
