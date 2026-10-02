import { useState } from "react"
import { Crown } from "lucide-react"
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Link } from "react-router"
import { toast } from "sonner"
import { cn } from "cn"
import { Section } from "@/components/app/Section"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { publishLeaderboard, setRubricEnabled, setScore, unpublishLeaderboard } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import { getUser, type Event, type JudgeScore, type Team } from "@/lib/mock-data"
import { computeLeaderboard, judgesWhoScored, judgeTeamScore, RUBRIC_CRITERIA, teamScore, type RubricCriterion } from "@/lib/rules/leaderboard"

const BUCKETS = [
  { label: "<60", min: 0, max: 59 },
  { label: "60s", min: 60, max: 69 },
  { label: "70s", min: 70, max: 79 },
  { label: "80s", min: 80, max: 89 },
  { label: "90+", min: 90, max: 100 },
]

const CRITERION_LABEL: Record<RubricCriterion, string> = {
  innovation: "Innovation",
  execution: "Execution",
  impact: "Impact",
  presentation: "Presentation",
}

interface JudgingPanelProps {
  event: Event
  judgeId: string
  // The organizer configures and publishes; invited recruiter judges only score.
  isOrganizer?: boolean
  memberHref?: (userId: string) => string
}

// One judge's score for one team. Controlled inputs: a value that isn't valid yet is
// flagged inline and never written, so the leaderboard can't disagree with what's on
// screen. Keyed by the stored score, so it resets if the score changes elsewhere.
function ScoreEditor({ eventId, judgeId, team, current, rubric }: { eventId: string; judgeId: string; team: Team; current?: JudgeScore; rubric: boolean }) {
  const [overall, setOverall] = useState(current?.overall?.toString() ?? "")
  const [parts, setParts] = useState<Record<RubricCriterion, string>>(() =>
    Object.fromEntries(RUBRIC_CRITERIA.map((c) => [c, current?.rubric?.[c]?.toString() ?? ""])) as Record<RubricCriterion, string>
  )
  const [error, setError] = useState("")

  function commitOverall() {
    if (overall.trim() === "") {
      if (current) setScore(eventId, judgeId, team.id, null)
      return setError("")
    }
    const v = Number(overall)
    if (!Number.isInteger(v) || v < 0 || v > 100) return setError("Whole number, 0–100.")
    setError("")
    if (v !== current?.overall) setScore(eventId, judgeId, team.id, { overall: v, rubric: current?.rubric })
  }

  function commitRubric() {
    const filled = RUBRIC_CRITERIA.filter((c) => parts[c].trim() !== "")
    if (filled.length === 0) return setError("")
    if (filled.length < RUBRIC_CRITERIA.length) return setError("Score all four criteria.")
    const values = RUBRIC_CRITERIA.map((c) => Number(parts[c]))
    if (values.some((v) => !Number.isInteger(v) || v < 1 || v > 10)) return setError("Each criterion is 1–10.")
    setError("")
    const next = Object.fromEntries(RUBRIC_CRITERIA.map((c, i) => [c, values[i]])) as JudgeScore["rubric"]
    setScore(eventId, judgeId, team.id, { overall: current?.overall, rubric: next })
  }

  return (
    <div className="flex flex-col items-end gap-1">
      {rubric ? (
        <div className="flex flex-wrap justify-end gap-1.5">
          {RUBRIC_CRITERIA.map((c) => (
            <label key={c} className="flex flex-col items-center gap-0.5 text-[11px]">
              <span className="text-muted-foreground">{CRITERION_LABEL[c]}</span>
              <Input
                type="number"
                min={1}
                max={10}
                inputMode="numeric"
                className="h-8 w-14 text-center"
                value={parts[c]}
                aria-invalid={Boolean(error) || undefined}
                onChange={(e) => setParts({ ...parts, [c]: e.target.value })}
                onBlur={commitRubric}
                onKeyDown={(e) => e.key === "Enter" && commitRubric()}
              />
            </label>
          ))}
        </div>
      ) : (
        <Input
          type="number"
          min={0}
          max={100}
          inputMode="numeric"
          className="h-8 w-20 text-center"
          placeholder="0–100"
          aria-label={`Your score for ${team.name}`}
          value={overall}
          aria-invalid={Boolean(error) || undefined}
          onChange={(e) => setOverall(e.target.value)}
          onBlur={commitOverall}
          onKeyDown={(e) => e.key === "Enter" && commitOverall()}
        />
      )}
      {error && (
        <span className="text-destructive text-xs" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}

// Shared by organizer/judging-leaderboard and recruiter/judge-invitation. Hyfe doesn't
// dictate how events are judged (Mitul): each judge gives an overall score, or the
// optional four-part rubric when the organizer turns it on. Every judge's score is
// their own; the leaderboard averages them.
export function JudgingPanel({ event, judgeId, isOrganizer = false, memberHref = (id) => `/profile/${id}` }: JudgingPanelProps) {
  const { judging, teams, submissions } = useData()
  const scores = judging.scores[event.id] ?? {}
  const isPublished = judging.published[event.id] ?? false
  const rubric = judging.rubricEnabled[event.id] ?? false
  const scoringOpen = (event.status === "live" || event.status === "judging") && !isPublished

  const eventTeams = event.teams
    .map((id) => teams.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))
  const leaderboard = computeLeaderboard(event, scores, rubric)
  const mine = scores[judgeId] ?? {}
  const myCount = eventTeams.filter((t) => mine[t.id]).length
  const distribution = BUCKETS.map((b) => ({
    bucket: b.label,
    teams: leaderboard.filter((e) => e.score >= b.min && e.score <= b.max).length,
  }))

  if (eventTeams.length === 0) {
    return <p className="text-muted-foreground text-sm">No teams have formed for this event yet — there's nothing to judge.</p>
  }

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant={isPublished ? "default" : "secondary"}>{isPublished ? "Results published" : "Draft — not public yet"}</Badge>
          <span className="text-muted-foreground text-sm">
            You've scored {myCount} of {eventTeams.length} teams
          </span>
        </div>
        {isOrganizer && (
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={rubric} onCheckedChange={(v) => setRubricEnabled(event.id, v)} disabled={isPublished} />
              Use a rubric (optional)
            </label>
            {isPublished ? (
              <Button
                variant="outline"
                onClick={() => {
                  unpublishLeaderboard(event.id)
                  toast.success("Results moved back to draft.")
                }}
              >
                Unpublish to correct
              </Button>
            ) : (
              <span className="flex flex-col items-end gap-1">
                <Button
                  disabled={leaderboard.length === 0}
                  aria-describedby={leaderboard.length === 0 ? "publish-reason" : undefined}
                  onClick={() => {
                    publishLeaderboard(event.id)
                    toast.success("Results published — teams and judges have been notified.")
                  }}
                >
                  Publish results
                </Button>
                {leaderboard.length === 0 && (
                  <span id="publish-reason" className="text-muted-foreground text-xs">
                    Score at least one team first
                  </span>
                )}
              </span>
            )}
          </div>
        )}
      </div>

      {!scoringOpen && !isPublished && (
        <p className="border-border text-muted-foreground rounded-lg border border-dashed p-3 text-sm">
          Scoring opens when the event goes live.
        </p>
      )}

      <Section
        title="Teams"
        description={rubric ? "Score each criterion 1–10; equal weight, out of 100." : "Your overall score for each team, 0–100."}
      >
        <ul className="border-border divide-border divide-y rounded-lg border">
          {eventTeams.map((team) => {
            const submission = submissions.find((s) => s.teamId === team.id && s.status === "published")
            const judges = judgesWhoScored(team.id, scores).length
            const avg = teamScore(team.id, scores, rubric)
            const current = mine[team.id]
            return (
              <li key={team.id} className="flex flex-wrap items-start justify-between gap-4 p-4">
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="font-medium">{team.name}</span>
                  <span className="text-muted-foreground text-sm">
                    {team.members.map((m, i) => (
                      <span key={m.userId}>
                        {i > 0 && ", "}
                        <Link to={memberHref(m.userId)} className="hover:text-foreground hover:underline">
                          {getUser(m.userId)?.name}
                        </Link>
                      </span>
                    ))}
                  </span>
                  <span className="text-sm">
                    {submission ? (
                      <Link to={`/projects/${submission.id}`} className="font-medium underline-offset-4 hover:underline">
                        {submission.title} →
                      </Link>
                    ) : (
                      <span className="text-muted-foreground">No project submitted</span>
                    )}
                  </span>
                  <span className="text-muted-foreground text-xs">
                    {avg !== undefined ? `Average ${avg} from ${judges} judge${judges === 1 ? "" : "s"}` : "Not scored yet"}
                  </span>
                </div>
                {scoringOpen ? (
                  <ScoreEditor
                    key={`${team.id}-${current?.scoredAt ?? "none"}-${rubric}`}
                    eventId={event.id}
                    judgeId={judgeId}
                    team={team}
                    current={current}
                    rubric={rubric}
                  />
                ) : (
                  current && <span className="text-sm">Your score: {judgeTeamScore(current, rubric)}</span>
                )}
              </li>
            )
          })}
        </ul>
      </Section>

      <Section title="Leaderboard">
        {leaderboard.length === 0 ? (
          <p className="text-muted-foreground text-sm">No scores entered yet.</p>
        ) : (
          <ol className="border-border divide-border divide-y rounded-lg border" data-testid="leaderboard">
            {leaderboard.map((entry) => (
              <li key={entry.teamId} className={cn("flex items-center justify-between p-3 text-sm", entry.rank === 1 && "bg-primary/10")}>
                <span className="flex items-center gap-2">
                  <span className="text-muted-foreground w-6 font-mono">#{entry.rank}</span>
                  {entry.rank === 1 && <Crown className="size-4" />}
                  {teams.find((t) => t.id === entry.teamId)?.name}
                </span>
                <span className="font-semibold">{entry.score}</span>
              </li>
            ))}
          </ol>
        )}
      </Section>

      {leaderboard.length > 1 && (
        <Section title="Score distribution">
          <div className="border-border rounded-lg border p-4">
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={distribution}>
                <XAxis dataKey="bucket" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis allowDecimals={false} width={24} tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip
                  cursor={{ fill: "var(--muted)" }}
                  contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                />
                <Bar dataKey="teams" name="Teams" fill="var(--primary)" radius={4} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Section>
      )}
    </div>
  )
}

// Public read-only view for the Event Detail page: the full ranking once published;
// a "judging in progress" note while a draft exists.
export function PublicLeaderboard({ event }: { event: Event }) {
  const { judging, teams } = useData()
  const scores = judging.scores[event.id] ?? {}
  const isPublished = judging.published[event.id] ?? false
  const leaderboard = computeLeaderboard(event, scores, judging.rubricEnabled[event.id] ?? false)
  const inProgress = !isPublished && (leaderboard.length > 0 || event.status === "judging")

  if (!event.judgingEnabled || (!isPublished && !inProgress)) return null

  return (
    <section id="leaderboard" className="flex scroll-mt-24 flex-col gap-3">
      <h2 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">Results</h2>
      {inProgress ? (
        <p className="text-muted-foreground text-sm">Judging in progress — results will appear here once published.</p>
      ) : (
        <ol className="border-border divide-border divide-y rounded-lg border" data-testid="public-leaderboard">
          {leaderboard.map((entry) => (
            <li key={entry.teamId} className={cn("flex items-center justify-between p-3 text-sm", entry.rank === 1 && "bg-primary/10")}>
              <span className="flex items-center gap-2">
                <span className="text-muted-foreground w-6 font-mono">#{entry.rank}</span>
                {entry.rank === 1 && <Crown className="size-4" />}
                {teams.find((t) => t.id === entry.teamId)?.name}
              </span>
              <span className="font-semibold">{entry.score}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
