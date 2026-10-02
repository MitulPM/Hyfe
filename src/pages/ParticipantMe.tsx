import { useEffect, useState } from "react"
import { Briefcase, Code2, Eye, Trophy } from "lucide-react"
import { Link, useLocation } from "react-router"
import { cn } from "cn"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { StatBlock } from "@/components/app/StatBlock"
import { HackathonHistoryList } from "@/components/participant/HackathonHistoryList"
import { ParticipantPublicView } from "@/components/participant/ParticipantPublicView"
import { SafetyTips } from "@/components/participant/SafetyTips"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Switch } from "@/components/ui/switch"
import { setTrustConnection, setVisibility } from "@/lib/db/actions"
import { formatDate } from "@/lib/format"
import { TRUST_WEIGHTS, trustContributions } from "@/lib/rules/trust"
import { scoreColor } from "@/lib/score-color"
import { useViewer } from "@/lib/viewer"
import { visibilityOf } from "@/lib/visibility"

// Me (p4b-01, Product Plan v2): one reputation hub in four parts. Identity is what
// you say about yourself; Verification is what connected sources confirm, kept
// apart from it; Track record is what you've done on Hyfe; Visibility is who can
// find and contact you — with a preview of exactly what a recruiter sees.
export function ParticipantMe() {
  const { userId, user, participant: p } = useViewer()
  const { hash } = useLocation()
  const [preview, setPreview] = useState(false)

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" })
  }, [hash])

  if (!user || !p) return <p className="text-muted-foreground">No participant profile.</p>

  const visibility = visibilityOf(p)

  if (preview)
    return (
      <div className="flex max-w-3xl flex-col gap-10">
        <div className="border-border bg-muted/40 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm" role="status">
          <span className="flex items-center gap-2">
            <Eye className="size-4" />
            {visibility.discoverable ? "This is what recruiters see." : "You're hidden from the talent directory — this is what someone with your link sees."}
          </span>
          <Button size="sm" variant="outline" onClick={() => setPreview(false)}>
            Exit preview
          </Button>
        </div>
        <div className="flex items-center gap-4">
          <Avatar className="size-16">
            <AvatarImage src={user.avatar} alt="" />
            <AvatarFallback>{user.name.slice(0, 2)}</AvatarFallback>
          </Avatar>
          <PageHeader title={user.name} documentTitle="Me · preview" description={user.city ? `${user.city} · tier ${user.cityTier}` : undefined} />
        </div>
        <ParticipantPublicView profile={p} />
        {!visibility.openToContact && <p className="text-muted-foreground text-sm">Recruiters see that you're not open to contact.</p>}
      </div>
    )

  // Completeness: what makes a profile useful to teammates and recruiters. Nothing
  // here blocks anything — they're suggestions.
  const checks = [
    { label: "Your city", done: !!user.city },
    { label: "At least two skills", done: p.skills.length >= 2 },
    { label: "What you're interested in", done: p.interests.length > 0 },
    { label: "A GitHub link", done: !!p.portfolioLinks.github },
    { label: "A LinkedIn link", done: !!p.portfolioLinks.linkedin },
    { label: "One verified source", done: p.trustScore.connected.github || p.trustScore.connected.linkedin },
  ]
  const complete = Math.round((checks.filter((c) => c.done).length / checks.length) * 100)

  const parts = trustContributions(p.trustScore)
  const sources = [
    {
      key: "github" as const,
      label: "GitHub",
      icon: Code2,
      verifies: "Code you've shipped — repositories, contributions and stars.",
      detail: `${p.trustScore.github.reposShown} repos · ${p.trustScore.github.contributionsShown} contributions · ${p.trustScore.github.starsShown} stars`,
      points: parts.github,
      max: TRUST_WEIGHTS.github,
    },
    {
      key: "linkedin" as const,
      label: "LinkedIn",
      icon: Briefcase,
      verifies: "Your work history and the people who endorse your skills.",
      detail: `${p.trustScore.linkedin.endorsementsShown} endorsements · ${p.trustScore.linkedin.connectionsShown} connections`,
      points: parts.linkedin,
      max: TRUST_WEIGHTS.linkedin,
    },
  ]
  const history = p.pastHackathons
  const placed = history.filter((h) => ["Winner", "Runner-up", "Finalist"].includes(h.outcome)).length

  return (
    <div className="flex max-w-3xl flex-col gap-12">
      <PageHeader
        title="Me"
        description="Your reputation on Hyfe, and who gets to see it."
        actions={
          <Button variant="outline" onClick={() => setPreview(true)}>
            <Eye /> Preview as a recruiter
          </Button>
        }
      />

      <Section title="Identity" description="What you say about yourself.">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar className="size-14">
            <AvatarImage src={user.avatar} alt="" />
            <AvatarFallback>{user.name.slice(0, 2)}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col">
            <span className="font-medium">{user.name}</span>
            <span className="text-muted-foreground text-sm">
              {user.city ? `${user.city} · tier ${user.cityTier}` : "No city yet"} · {p.experienceLevel}
            </span>
          </div>
          <Button variant="outline" size="sm" className="ml-auto" asChild>
            <Link to="/settings">Edit</Link>
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {p.skills.map((s) => (
            <Badge key={s} variant="secondary">
              {s}
            </Badge>
          ))}
          {p.interests.map((i) => (
            <Badge key={i} variant="outline">
              {i}
            </Badge>
          ))}
        </div>
        <div className="flex flex-col gap-2" data-testid="completeness">
          <div className="flex items-center gap-3">
            <Progress value={complete} className="h-1.5 max-w-xs" aria-label={`Profile ${complete}% complete`} />
            <span className="text-sm font-medium">{complete}% complete</span>
          </div>
          {complete < 100 && (
            <p className="text-muted-foreground text-sm">
              Optional, but it helps people pick you:{" "}
              {checks
                .filter((c) => !c.done)
                .map((c) => c.label.toLowerCase())
                .join(", ")}
              .
            </p>
          )}
        </div>
      </Section>

      <section id="verification" className="flex scroll-mt-24 flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold tracking-tight">Verification</h2>
          <p className="text-muted-foreground text-sm">
            What connected sources confirm — separate from what you say. Connecting is simulated: Hyfe doesn't contact GitHub or LinkedIn.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-5xl font-semibold tracking-tight" style={{ color: scoreColor(p.trustScore.overallScore) }}>
            {p.trustScore.overallScore}
          </span>
          <span className="text-muted-foreground text-sm">trust score, out of 100</span>
        </div>
        <ul className="border-border divide-border divide-y rounded-lg border">
          {sources.map((s) => {
            const connected = p.trustScore.connected[s.key]
            const at = p.trustScore.connectedAt?.[s.key]
            return (
              <li key={s.key} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <span className="flex items-start gap-3">
                  <s.icon className="mt-0.5 size-5" />
                  <span className="flex flex-col gap-0.5">
                    <span className="font-medium">{s.label}</span>
                    <span className="text-muted-foreground text-sm">Verifies: {s.verifies}</span>
                    <span className="text-sm">{connected ? `${s.detail}${at ? ` · connected ${formatDate(at)}` : ""}` : "Not connected"}</span>
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="text-sm">
                    <span className="font-semibold">{s.points}</span>
                    <span className="text-muted-foreground"> / {s.max} pts</span>
                  </span>
                  <Button size="sm" variant={connected ? "outline" : "default"} onClick={() => setTrustConnection(userId, s.key, !connected)}>
                    {connected ? "Disconnect" : `Connect ${s.label}`}
                  </Button>
                </span>
              </li>
            )
          })}
          <li className="flex flex-wrap items-center justify-between gap-4 p-4">
            <span className="flex items-start gap-3">
              <Trophy className="mt-0.5 size-5" />
              <span className="flex flex-col gap-0.5">
                <span className="font-medium">Hackathon history</span>
                <span className="text-muted-foreground text-sm">Verifies: events you entered and how you placed, recorded by organizers.</span>
                <span className="text-sm">
                  {p.trustScore.hackathonHistory.participations} entered ({history.length} on Hyfe, the rest self-reported) · {p.trustScore.hackathonHistory.wins} won
                </span>
              </span>
            </span>
            <span className="text-sm">
              <span className="font-semibold">{parts.history}</span>
              <span className="text-muted-foreground"> / {TRUST_WEIGHTS.history} pts</span>
            </span>
          </li>
        </ul>
      </section>

      <section id="track-record" className="flex scroll-mt-24 flex-col gap-4">
        <h2 className="text-xl font-semibold tracking-tight">Track record</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <StatBlock label="Hackathons on Hyfe" value={history.length} />
          <StatBlock label="Placed (finalist or better)" value={placed} />
          <StatBlock label="Wins" value={history.filter((h) => h.outcome === "Winner").length} />
        </div>
        {history.length === 0 ? (
          <p className="text-muted-foreground text-sm">Every event you build at shows up here — with your team, role and project.</p>
        ) : (
          <HackathonHistoryList profile={p} />
        )}
      </section>

      <section id="visibility" className="flex scroll-mt-24 flex-col gap-4">
        <h2 className="text-xl font-semibold tracking-tight">Visibility</h2>
        <div className="border-border divide-border divide-y rounded-lg border">
          {(
            [
              ["discoverable", "Recruiters can find me", "Appear in the talent directory and in recruiters' searches."],
              ["openToContact", "Open to contact", "Recruiters can message you and send interview requests. Teammates and organizers can always reach you."],
            ] as const
          ).map(([key, label, hint]) => (
            <label key={key} className={cn("flex items-center justify-between gap-4 p-4")}>
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">{label}</span>
                <span className="text-muted-foreground text-sm">{hint}</span>
              </span>
              <Switch checked={visibility[key]} onCheckedChange={(on) => setVisibility(userId, { [key]: on })} aria-label={label} />
            </label>
          ))}
        </div>
      </section>

      <SafetyTips userId={userId} dismissible={false} />
    </div>
  )
}
