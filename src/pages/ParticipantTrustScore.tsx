import { Briefcase, Code2, Trophy } from "lucide-react"
import { Link } from "react-router"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { setTrustConnection } from "@/lib/db/actions"
import { TRUST_WEIGHTS, trustContributions } from "@/lib/rules/trust"
import { scoreColor } from "@/lib/score-color"
import { useViewer } from "@/lib/viewer"

// See docs/Page Specs - Participant.md ("Trust score / verification") and
// openspec/specs/participant/trust-score. The score is computed from the breakdown
// by a documented formula (src/lib/rules/trust.ts), and connection state lives in
// the data layer, so every page that shows the score updates. Connecting is
// simulated — no OAuth call is made (Features.md: designed, not solved).
export function ParticipantTrustScore() {
  const { userId, participant: profile } = useViewer()
  if (!profile) return <p className="text-muted-foreground">No participant profile.</p>
  const score = profile.trustScore
  const parts = trustContributions(score)
  const anyConnected = score.connected.github || score.connected.linkedin

  const sources = [
    {
      key: "github" as const,
      label: "GitHub",
      icon: Code2,
      connected: score.connected.github,
      points: parts.github,
      max: TRUST_WEIGHTS.github,
      detail: `${score.github.reposShown} repos · ${score.github.contributionsShown} contributions · ${score.github.starsShown} stars`,
    },
    {
      key: "linkedin" as const,
      label: "LinkedIn",
      icon: Briefcase,
      connected: score.connected.linkedin,
      points: parts.linkedin,
      max: TRUST_WEIGHTS.linkedin,
      detail: `${score.linkedin.endorsementsShown} endorsements · ${score.linkedin.connectionsShown} connections`,
    },
  ]

  const tips = [
    !score.connected.github && "Connect GitHub — it's worth up to 45 points.",
    !score.connected.linkedin && "Connect LinkedIn for up to 25 more.",
    "Finish more hackathons: each one counts toward the 30 history points, and wins count double.",
    !anyConnected && "Until a source is verified, your score stays at 0 — history alone isn't verification.",
  ].filter(Boolean) as string[]

  return (
    <div className="flex max-w-3xl flex-col gap-10">
      <PageHeader
        title="Trust score"
        description="A verified-skill signal recruiters and teammates see, built from connected accounts and your hackathon record. Connecting is simulated: Hyfe doesn't contact GitHub or LinkedIn."
      />

      <div className="flex items-center gap-5">
        <span className="text-6xl font-semibold tracking-tight" style={{ color: scoreColor(score.overallScore) }}>
          {score.overallScore}
        </span>
        <div className="flex flex-1 flex-col gap-2">
          <Progress value={score.overallScore} className="h-2" aria-label={`Trust score ${score.overallScore} of 100`} />
          <span className="text-muted-foreground text-sm">out of 100</span>
        </div>
      </div>

      <Section title="Sources">
        <ul className="border-border divide-border divide-y rounded-lg border">
          {sources.map((s) => (
            <li key={s.key} className="flex flex-wrap items-center justify-between gap-4 p-4">
              <span className="flex items-start gap-3">
                <s.icon className="mt-0.5 size-5" />
                <span className="flex flex-col gap-0.5">
                  <span className="font-medium">{s.label}</span>
                  <span className="text-muted-foreground text-sm">{s.connected ? s.detail : "Not connected"}</span>
                </span>
              </span>
              <span className="flex items-center gap-3">
                <span className="text-sm">
                  <span className="font-semibold">{s.points}</span>
                  <span className="text-muted-foreground"> / {s.max} pts</span>
                </span>
                <Button size="sm" variant={s.connected ? "outline" : "default"} onClick={() => setTrustConnection(userId, s.key, !s.connected)}>
                  {s.connected ? "Disconnect" : `Connect ${s.label}`}
                </Button>
              </span>
            </li>
          ))}
          <li className="flex flex-wrap items-center justify-between gap-4 p-4">
            <span className="flex items-start gap-3">
              <Trophy className="mt-0.5 size-5" />
              <span className="flex flex-col gap-0.5">
                <span className="font-medium">Hackathon history</span>
                <span className="text-muted-foreground text-sm">
                  {score.hackathonHistory.participations} entered ({profile.pastHackathons.length} on Hyfe) · {score.hackathonHistory.wins} won
                </span>
              </span>
            </span>
            <span className="text-sm">
              <span className="font-semibold">{parts.history}</span>
              <span className="text-muted-foreground"> / {TRUST_WEIGHTS.history} pts</span>
            </span>
          </li>
        </ul>
      </Section>

      <Section title="How to raise it">
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
          {tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
        <Link to="/participant/history" className="text-sm underline-offset-4 hover:underline">
          See your hackathon history →
        </Link>
      </Section>
    </div>
  )
}
