import { TeamHealthBanner } from "@/components/organizer/TeamHealthBanner"
import { useState } from "react"
import { useAutoAnimate } from "@formkit/auto-animate/react"
import { ChevronDown, Users } from "lucide-react"
import { useParams } from "react-router"
import { toast } from "sonner"
import { cn } from "cn"
import { EmptyState } from "@/components/app/EmptyState"
import { Section } from "@/components/app/Section"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formTeams } from "@/lib/db/actions"
import { useData, type DbData } from "@/lib/db/store"
import { formatDateTime } from "@/lib/format"
import { autoGroup } from "@/lib/matching/auto-group"
import { isOnCompleteTeamForEvent } from "@/lib/matching/rank-candidates"
import { getEvent, getUser, type ParticipantProfile, type Team } from "@/lib/mock-data"
import { SKILLS } from "@/lib/mock-data/pools"
import { judgeTeamScore } from "@/lib/rules/leaderboard"

const NEW_TEAM = "new"

interface TimelineEntry {
  at?: string
  label: string
}

// Everything that has happened to one team, oldest first: the organizer's view of
// how a team progressed (Mitul's call: organizers track teams; scoring is optional).
function teamTimeline(team: Team, data: DbData): TimelineEntry[] {
  const entries: TimelineEntry[] = [
    { at: team.createdAt, label: team.formedVia === "auto-grouped" ? "Formed by auto-grouping" : "Formed by invite" },
    ...team.members.map((m) => ({ at: m.joinedAt, label: `${getUser(m.userId)?.name ?? "Someone"} joined as ${m.role}` })),
  ]
  const groupCard = data.broadcastItems.find((b) => b.type === "group" && b.teamId === team.id)
  if (groupCard) entries.push({ at: groupCard.createdAt, label: "Team card posted to the event feed" })
  const submission = data.submissions.find((s) => s.teamId === team.id)
  if (submission) {
    entries.push({ label: `Project "${submission.title}" ${submission.status === "published" ? "published" : "started (draft)"}` })
  }
  const byJudge = data.judging.scores[team.eventId] ?? {}
  const rubric = data.judging.rubricEnabled[team.eventId] ?? false
  for (const [judgeId, scores] of Object.entries(byJudge)) {
    const s = scores[team.id]
    if (s) entries.push({ at: s.scoredAt, label: `Scored ${judgeTeamScore(s, rubric)} by ${getUser(judgeId)?.name ?? "a judge"}` })
  }
  const rank = data.events.find((e) => e.id === team.eventId)?.leaderboard.find((l) => l.teamId === team.id)?.rank
  if (rank && data.judging.published[team.eventId]) entries.push({ label: `Placed #${rank}` })
  return entries.sort((a, b) => (a.at ?? "9999").localeCompare(b.at ?? "9999"))
}

function groupQuality(group: ParticipantProfile[]) {
  const skills = new Set(group.flatMap((m) => m.skills))
  const avgTrust = Math.round(group.reduce((n, m) => n + m.trustScore.overallScore, 0) / group.length)
  const levels = new Set(group.map((m) => m.experienceLevel))
  return { coverage: skills.size, avgTrust, mixed: levels.size > 1 }
}

// The organizer's Teams tab (openspec/specs/organizer/auto-grouping): every team's
// progress, then auto-grouping for whoever still isn't on a full team.
export function OrganizerAutoGrouping() {
  const { id: eventId } = useParams()
  const data = useData()
  const event = eventId ? getEvent(eventId) : undefined
  const [proposedGroups, setProposedGroups] = useState<ParticipantProfile[][] | null>(null)
  const [openTeam, setOpenTeam] = useState<string | null>(null)
  const [groupsListRef] = useAutoAnimate()

  if (!event) return <p className="text-muted-foreground">Event not found.</p>

  const eventTeams = data.teams.filter((t) => t.eventId === event.id)
  const registrants = event.registeredParticipantIds
    .map((userId) => data.participantProfiles.find((p) => p.userId === userId))
    .filter((p): p is ParticipantProfile => Boolean(p))
  const unteamedPool = registrants.filter((p) => !isOnCompleteTeamForEvent(p, event.id))
  const canGroup = event.status === "registration-open" || event.status === "registration-closed"

  function moveMember(fromTeam: number, memberIndex: number, to: string) {
    if (!proposedGroups) return
    const next = proposedGroups.map((group) => [...group])
    const [member] = next[fromTeam].splice(memberIndex, 1)
    if (to === NEW_TEAM) next.push([member])
    else next[Number(to)].push(member)
    setProposedGroups(next.filter((group) => group.length > 0))
  }

  function confirm() {
    if (!proposedGroups) return
    const created = formTeams(event!.id, proposedGroups.map((group) => group.map((m) => m.userId)))
    toast.success(`${created.length} team${created.length === 1 ? "" : "s"} formed — members have been notified.`)
    setProposedGroups(null)
  }

  return (
    <div className="flex flex-col gap-10">
      <TeamHealthBanner event={event} />
      <Section
        title={`Teams (${eventTeams.length})`}
        description="How each team came together and where it stands. Open a team to see its full timeline."
      >
        {eventTeams.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No teams yet"
            description="Teams appear here as registrants invite each other, or when you auto-group them below."
          />
        ) : (
          <ul className="border-border divide-border divide-y rounded-lg border">
            {eventTeams.map((team) => {
              const isOpen = openTeam === team.id
              const timeline = isOpen ? teamTimeline(team, data) : []
              return (
                <li key={team.id}>
                  <button
                    onClick={() => setOpenTeam(isOpen ? null : team.id)}
                    aria-expanded={isOpen}
                    className="hover:bg-muted/60 flex w-full items-center justify-between gap-3 p-3 text-left text-sm transition-colors"
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="font-medium">{team.name}</span>
                      <span className="text-muted-foreground truncate">
                        {team.members.map((m) => getUser(m.userId)?.name).join(", ")}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="text-muted-foreground">
                        {team.members.length}/{event.teamSize.max}
                      </span>
                      {team.members.length < event.teamSize.min && canGroup && (
                        <span className="text-xs font-medium">needs {event.teamSize.min - team.members.length} more</span>
                      )}
                      <StatusBadge status={team.status} />
                      <ChevronDown className={cn("size-4 transition-transform", isOpen && "rotate-180")} />
                    </span>
                  </button>
                  {isOpen && (
                    <ol className="flex flex-col px-4 pb-4">
                      {timeline.map((entry, i) => (
                        <li key={i} className="border-border flex flex-wrap items-baseline gap-x-3 border-l-2 py-1.5 pl-4 text-sm">
                          <span>{entry.label}</span>
                          {entry.at && <span className="text-muted-foreground text-xs">{formatDateTime(entry.at)}</span>}
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Section>

      <Section
        title="Auto-grouping"
        description={`Groups the people who aren't on a full team, using the same complementary-skills engine as participant matching. Teams here are ${event.teamSize.min}–${event.teamSize.max} people.`}
      >
        {!canGroup ? (
          <p className="text-muted-foreground text-sm">
            {event.status === "upcoming" ? "Available once registration opens." : "Teams are locked once the event starts."}
          </p>
        ) : unteamedPool.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {registrants.length === 0 ? "No registrants yet." : "Everyone registered is already on a full team."}
          </p>
        ) : !proposedGroups ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm">
              <span className="font-medium">{unteamedPool.length}</span> people aren't on a full team yet. Their skills:{" "}
              <span className="text-muted-foreground">
                {SKILLS.map((s) => [s, unteamedPool.filter((p) => p.skills.includes(s)).length] as const)
                  .filter(([, n]) => n > 0)
                  .sort((a, b) => b[1] - a[1])
                  .map(([s, n]) => `${s} ${n}`)
                  .join(" · ")}
              </span>
            </p>
            <Button className="self-start" onClick={() => setProposedGroups(autoGroup(unteamedPool, event.teamSize))}>
              Propose teams
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <ul ref={groupsListRef} className="grid gap-3 sm:grid-cols-2">
              {proposedGroups.map((group, teamIndex) => {
                const q = groupQuality(group)
                return (
                  <li key={group.map((m) => m.userId).join("-")} className="border-border flex flex-col gap-3 rounded-lg border p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">Proposed team {teamIndex + 1}</span>
                      <span className={cn("text-xs", group.length < event.teamSize.min && "text-destructive")}>
                        {group.length} {group.length === 1 ? "person" : "people"}
                      </span>
                    </div>
                    <p className="text-muted-foreground text-xs">
                      {q.coverage} skills covered · avg trust {q.avgTrust} · {q.mixed ? "mixed experience" : "same experience level"}
                    </p>
                    <ul className="flex flex-col gap-2">
                      {group.map((member, memberIndex) => (
                        <li key={member.userId} className="flex items-center justify-between gap-2 text-sm">
                          <span className="min-w-0 truncate">
                            {getUser(member.userId)?.name} <span className="text-muted-foreground">· {member.skills.join(", ")}</span>
                          </span>
                          <Select value={String(teamIndex)} onValueChange={(v) => moveMember(teamIndex, memberIndex, v)}>
                            <SelectTrigger size="sm" className="w-32 shrink-0" aria-label={`Move ${getUser(member.userId)?.name}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {proposedGroups.map((_, i) => (
                                <SelectItem key={i} value={String(i)}>
                                  Team {i + 1}
                                </SelectItem>
                              ))}
                              <SelectItem value={NEW_TEAM}>New team</SelectItem>
                            </SelectContent>
                          </Select>
                        </li>
                      ))}
                    </ul>
                  </li>
                )
              })}
            </ul>
            <div className="flex flex-wrap gap-2">
              <Button onClick={confirm}>Create {proposedGroups.length} teams and notify members</Button>
              <Button variant="outline" onClick={() => setProposedGroups(null)}>
                Discard
              </Button>
            </div>
          </div>
        )}
      </Section>
    </div>
  )
}
