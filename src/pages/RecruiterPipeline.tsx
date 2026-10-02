import { useState, type ReactNode } from "react"
import { CalendarClock, Columns3, List, Mail, Users } from "lucide-react"
import { Link, useSearchParams } from "react-router"
import { cn } from "cn"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { CandidateDrawer, useCandidateDrawer } from "@/components/recruiter/CandidateDrawer"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { useData, type DbData } from "@/lib/db/store"
import { formatDateTime, formatRelative } from "@/lib/format"
import type { ParticipantProfile } from "@/lib/mock-data"
import { pipelineFor, STAGES, type PipelineCard } from "@/lib/pipeline"
import { scoreColor } from "@/lib/score-color"
import { bestHackathon } from "@/lib/talent-signals"
import { useViewer } from "@/lib/viewer"

type SortKey = "activity" | "name" | "stage" | "trust"
const PLACED = new Set(["Winner", "Runner-up", "Finalist"])

// Pipeline (p5-02 … p5-09, Product Plan v2): talent people discovered through
// hackathons, managed in one place. Board or list, upcoming interviews by date,
// and a drawer for each candidate. Replaces Shortlist and Interviews.
export function RecruiterPipeline() {
  const { userId: recruiterId } = useViewer()
  const data = useData()
  const [params, setParams] = useSearchParams()
  const view = params.get("view") === "list" ? "list" : "board"
  const drawer = useCandidateDrawer()
  const cards = pipelineFor(data, recruiterId)
  const nameOf = (id: string) => data.users.find((u) => u.id === id)?.name ?? "Someone"

  const upcoming = cards
    .filter((c) => c.stage === "Scheduled" && c.interview?.scheduledAt && c.interview.scheduledAt >= new Date(Date.now() - 3_600_000).toISOString())
    .sort((a, b) => a.interview!.scheduledAt!.localeCompare(b.interview!.scheduledAt!))

  function setView(v: "board" | "list") {
    const next = new URLSearchParams(params)
    if (v === "list") next.set("view", "list")
    else next.delete("view")
    setParams(next, { replace: true })
  }

  if (cards.length === 0)
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Pipeline" />
        <EmptyState
          icon={Users}
          title="Your pipeline is empty"
          description="Star people in Talent, message them or request an interview — they show up here, at the stage they're at."
          action={
            <Button asChild>
              <Link to="/recruiter/talent">Browse talent</Link>
            </Button>
          }
        />
      </div>
    )

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="Pipeline"
        description={`${cards.length} people you've found through hackathons, by where they are.`}
        actions={
          <div className="flex rounded-md border p-0.5" role="group" aria-label="View">
            {(
              [
                ["board", "Board", Columns3],
                ["list", "List", List],
              ] as const
            ).map(([key, label, Icon]) => (
              <Button key={key} size="sm" variant={view === key ? "secondary" : "ghost"} aria-pressed={view === key} onClick={() => setView(key)}>
                <Icon /> {label}
              </Button>
            ))}
          </div>
        }
      />

      {upcoming.length > 0 && (
        <Section title="Upcoming interviews">
          <ul className="border-border divide-border divide-y rounded-lg border" data-testid="interview-calendar">
            {upcoming.map((c) => (
              <li key={c.candidateId}>
                <button onClick={() => drawer.open(c.candidateId)} className="hover:bg-muted/60 flex w-full items-center justify-between gap-3 p-3 text-left text-sm transition-colors">
                  <span className="flex items-center gap-2">
                    <CalendarClock className="size-4" />
                    <span className="font-medium">{nameOf(c.candidateId)}</span>
                  </span>
                  <span>{formatDateTime(c.interview!.scheduledAt!)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {view === "board" ? <Board cards={cards} data={data} onOpen={drawer.open} /> : <ListView cards={cards} data={data} onOpen={drawer.open} />}

      <CandidateDrawer candidateId={drawer.candidateId} onClose={drawer.close} />
    </div>
  )
}

function Board({ cards, data, onOpen }: { cards: PipelineCard[]; data: DbData; onOpen: (id: string) => void }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4">
      <div className="grid min-w-[60rem] grid-cols-5 gap-3" data-testid="pipeline-board">
        {STAGES.map((stage) => {
          const inStage = cards.filter((c) => c.stage === stage)
          return (
            <section key={stage} aria-label={`${stage}: ${inStage.length}`} className="bg-muted/40 flex flex-col gap-2 rounded-lg p-2">
              <h2 className="flex items-center justify-between px-1 text-sm font-medium">
                {stage}
                <span className="text-muted-foreground text-xs">{inStage.length}</span>
              </h2>
              {inStage.length === 0 && <p className="text-muted-foreground px-1 py-2 text-xs">No one here.</p>}
              {inStage.map((c) => {
                const p = data.participantProfiles.find((x) => x.userId === c.candidateId)!
                return (
                  <button
                    key={c.candidateId}
                    onClick={() => onOpen(c.candidateId)}
                    className="bg-background border-border hover:border-foreground/30 flex flex-col gap-1 rounded-md border p-3 text-left text-sm transition-colors"
                  >
                    <span className="font-medium">{data.users.find((u) => u.id === c.candidateId)?.name}</span>
                    <span className="text-muted-foreground truncate text-xs">{p.skills.slice(0, 3).join(", ")}</span>
                    <span className="text-muted-foreground text-xs">
                      {c.outcome ?? (c.lastActivity ? formatRelative(c.lastActivity) : "")}
                    </span>
                  </button>
                )
              })}
            </section>
          )
        })}
      </div>
    </div>
  )
}

function ListView({ cards, data, onOpen }: { cards: PipelineCard[]; data: DbData; onOpen: (id: string) => void }) {
  const [sort, setSort] = useState<SortKey>("activity")
  const [selected, setSelected] = useState<string[]>([])
  const profileOf = (id: string) => data.participantProfiles.find((p) => p.userId === id)!
  const userOf = (id: string) => data.users.find((u) => u.id === id)
  const sorted = [...cards].sort((a, b) => {
    if (sort === "name") return (userOf(a.candidateId)?.name ?? "").localeCompare(userOf(b.candidateId)?.name ?? "")
    if (sort === "stage") return STAGES.indexOf(a.stage) - STAGES.indexOf(b.stage)
    if (sort === "trust") return profileOf(b.candidateId).trustScore.overallScore - profileOf(a.candidateId).trustScore.overallScore
    return b.lastActivity.localeCompare(a.lastActivity)
  })
  const live = selected.filter((id) => cards.some((c) => c.candidateId === id))
  const compared = live.map(profileOf)
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  const compareRows: { label: string; value: (c: ParticipantProfile) => ReactNode }[] = [
    { label: "Trust", value: (c) => <span style={{ color: scoreColor(c.trustScore.overallScore) }}>{c.trustScore.overallScore}</span> },
    { label: "Best result", value: (c) => bestHackathon(c)?.outcome ?? "—" },
    { label: "Hackathons / wins", value: (c) => `${c.pastHackathons.length} / ${c.pastHackathons.filter((h) => h.outcome === "Winner").length}` },
    { label: "Placed", value: (c) => c.pastHackathons.filter((h) => PLACED.has(h.outcome)).length },
    { label: "Skills", value: (c) => c.skills.join(", ") },
    { label: "City", value: (c) => { const u = userOf(c.userId); return u ? `${u.city} (tier ${u.cityTier})` : "—" } },
    { label: "Verified", value: (c) => [c.trustScore.connected.github && "GitHub", c.trustScore.connected.linkedin && "LinkedIn"].filter(Boolean).join(", ") || "None" },
  ]

  const header = (key: SortKey, label: string) => (
    <th scope="col" className="p-3 text-left font-medium" aria-sort={sort === key ? "descending" : undefined}>
      <button onClick={() => setSort(key)} className={cn("hover:underline", sort === key && "underline")}>
        {label}
      </button>
    </th>
  )

  return (
    <div className="flex flex-col gap-6">
      {live.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm">{live.length} selected</span>
          <Button size="sm" asChild>
            <Link to={`/recruiter/talent/message?${live.map((id) => `to=${id}`).join("&")}`}>
              <Mail /> Message selected
            </Link>
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
            Clear
          </Button>
        </div>
      )}
      {compared.length >= 2 && (
        <Section title="Side by side">
          <div className="border-border overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-border border-b">
                  <th className="p-3" />
                  {compared.map((c) => (
                    <th key={c.userId} className="p-3 text-left font-medium">
                      {userOf(c.userId)?.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {compareRows.map((row) => (
                  <tr key={row.label} className="border-border border-b last:border-0">
                    <th scope="row" className="text-muted-foreground p-3 text-left font-normal whitespace-nowrap">
                      {row.label}
                    </th>
                    {compared.map((c) => (
                      <td key={c.userId} className="p-3">
                        {row.value(c)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
      <div className="border-border overflow-x-auto rounded-lg border">
        <table className="w-full text-sm" data-testid="pipeline-list">
          <thead>
            <tr className="border-border border-b">
              <th className="w-10 p-3">
                <span className="sr-only">Select</span>
              </th>
              {header("name", "Name")}
              {header("stage", "Stage")}
              {header("trust", "Trust")}
              {header("activity", "Last activity")}
            </tr>
          </thead>
          <tbody>
            {sorted.map((c) => {
              const name = userOf(c.candidateId)?.name
              const trust = profileOf(c.candidateId).trustScore.overallScore
              return (
                <tr key={c.candidateId} className="border-border hover:bg-muted/40 border-b last:border-0">
                  <td className="p-3">
                    <Checkbox checked={live.includes(c.candidateId)} onCheckedChange={() => toggle(c.candidateId)} aria-label={`Select ${name}`} />
                  </td>
                  <td className="p-3">
                    <button onClick={() => onOpen(c.candidateId)} className="font-medium hover:underline">
                      {name}
                    </button>
                  </td>
                  <td className="p-3">{c.stage === "Closed" && c.outcome ? `Closed · ${c.outcome}` : c.stage}</td>
                  <td className="p-3" style={{ color: scoreColor(trust) }}>
                    {trust}
                  </td>
                  <td className="text-muted-foreground p-3">{c.lastActivity ? formatRelative(c.lastActivity) : "—"}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
