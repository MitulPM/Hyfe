import { TeamHealthBanner } from "@/components/organizer/TeamHealthBanner"
import { MessageButton } from "@/components/app/MessageButton"
import { useMemo, useState } from "react"
import Fuse from "fuse.js"
import { Users } from "lucide-react"
import { Link, useParams } from "react-router"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/app/ConfirmDialog"
import { EmptyState } from "@/components/app/EmptyState"
import { Section } from "@/components/app/Section"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { assignToTeam } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import { formatDateShort } from "@/lib/format"
import { getEvent, getUser, type ExperienceLevel, type Team } from "@/lib/mock-data"
import { SKILLS } from "@/lib/mock-data/pools"
import { isTeamFull } from "@/lib/rules/team"
import { scoreColor } from "@/lib/score-color"

type TeamFilter = "all" | "no-team" | "forming" | "complete"
type SortKey = "registered" | "name" | "trust"

// See docs/Page Specs - Organizer.md ("Participant roster") and
// openspec/specs/organizer/participant-roster. Everyone registered for this event,
// searchable and filterable — mostly to find the people who still need a team and
// place them. Membership is read per event from Team records.
export function OrganizerRoster() {
  const { id } = useParams()
  const { teams, participantProfiles } = useData()
  const event = id ? getEvent(id) : undefined
  const [query, setQuery] = useState("")
  const [teamFilter, setTeamFilter] = useState<TeamFilter>("all")
  const [experience, setExperience] = useState<ExperienceLevel | "all">("all")
  const [skill, setSkill] = useState("all")
  const [sort, setSort] = useState<SortKey>("registered")
  const [pending, setPending] = useState<{ userId: string; team: Team } | null>(null)

  const rows = useMemo(() => {
    if (!event) return []
    const eventTeams = teams.filter((t) => t.eventId === event.id)
    return event.registeredParticipantIds
      .map((userId) => participantProfiles.find((p) => p.userId === userId))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .map((profile) => ({
        profile,
        name: getUser(profile.userId)?.name ?? "Unknown",
        registeredAt: event.registeredAt[profile.userId] ?? "",
        team: eventTeams.find((t) => t.members.some((m) => m.userId === profile.userId)),
      }))
  }, [event, teams, participantProfiles])

  const fuse = useMemo(() => new Fuse(rows, { keys: ["name", "profile.skills"], threshold: 0.3 }), [rows])

  if (!event) return <p className="text-muted-foreground">Event not found.</p>

  const eventTeams = teams.filter((t) => t.eventId === event.id)
  const searched = query ? fuse.search(query).map((r) => r.item) : rows
  const visible = searched
    .filter((r) =>
      teamFilter === "all" ? true : teamFilter === "no-team" ? !r.team : r.team?.status === teamFilter
    )
    .filter((r) => experience === "all" || r.profile.experienceLevel === experience)
    .filter((r) => skill === "all" || r.profile.skills.includes(skill))
    .sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : sort === "trust"
          ? b.profile.trustScore.overallScore - a.profile.trustScore.overallScore
          : a.registeredAt.localeCompare(b.registeredAt)
    )
  const noTeam = rows.filter((r) => !r.team).length

  // Team-size rules (complete at the event's minimum, never past its maximum) are
  // enforced by the action, the same as for invites and auto-grouping.
  function assign(userId: string, team: Team) {
    const result = assignToTeam(team.id, userId)
    if (result.ok) toast.success(`${getUser(userId)?.name} added to ${team.name} — they've been notified.`)
    else toast.error(result.reason)
  }

  function requestAssign(userId: string, teamId: string) {
    const team = eventTeams.find((t) => t.id === teamId)
    if (!team) return
    if (team.status === "complete") setPending({ userId, team })
    else assign(userId, team)
  }

  return (
    <div className="flex flex-col gap-6">
      <TeamHealthBanner event={event} />
      <Section
        title={`Roster (${rows.length})`}
        description={noTeam ? `${noTeam} registrant${noTeam === 1 ? "" : "s"} without a team.` : "Everyone registered has a team."}
      >
        {rows.length === 0 ? (
          <EmptyState icon={Users} title="No one has registered yet" description="The roster fills in as participants sign up." />
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name or skill…"
                aria-label="Search roster"
                className="w-full sm:w-56"
              />
              <Select value={teamFilter} onValueChange={(v) => setTeamFilter(v as TeamFilter)}>
                <SelectTrigger className="w-40" aria-label="Team status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any team status</SelectItem>
                  <SelectItem value="no-team">No team</SelectItem>
                  <SelectItem value="forming">Team forming</SelectItem>
                  <SelectItem value="complete">Team complete</SelectItem>
                </SelectContent>
              </Select>
              <Select value={experience} onValueChange={(v) => setExperience(v as ExperienceLevel | "all")}>
                <SelectTrigger className="w-40" aria-label="Experience">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any experience</SelectItem>
                  <SelectItem value="newcomer">Newcomer</SelectItem>
                  <SelectItem value="intermediate">Intermediate</SelectItem>
                  <SelectItem value="experienced">Experienced</SelectItem>
                </SelectContent>
              </Select>
              <Select value={skill} onValueChange={setSkill}>
                <SelectTrigger className="w-36" aria-label="Skill">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any skill</SelectItem>
                  {SKILLS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
                <SelectTrigger className="w-40" aria-label="Sort">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="registered">First registered</SelectItem>
                  <SelectItem value="name">Name</SelectItem>
                  <SelectItem value="trust">Highest trust</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <p className="text-muted-foreground text-sm" aria-live="polite">
              Showing {visible.length} of {rows.length}
            </p>
            {visible.length === 0 ? (
              <p className="text-muted-foreground text-sm">No registrants match these filters.</p>
            ) : (
              <ul className="border-border divide-border divide-y rounded-lg border">
                {visible.map(({ profile, name, team, registeredAt }) => {
                  const open = eventTeams.filter((t) => !isTeamFull(event, t))
                  return (
                    <li key={profile.userId} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm" data-testid="roster-row">
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="flex flex-wrap items-center gap-2">
                          <Link to={`/profile/${profile.userId}`} className="font-medium hover:underline">
                            {name}
                          </Link>
                          <span className="text-xs font-medium" style={{ color: scoreColor(profile.trustScore.overallScore) }}>
                            Trust {profile.trustScore.overallScore}
                          </span>
                        </span>
                        <span className="text-muted-foreground">
                          {profile.skills.join(", ")} · {profile.experienceLevel}
                          {registeredAt && ` · registered ${formatDateShort(registeredAt)}`}
                        </span>
                      </span>
                      <span className="flex flex-wrap items-center gap-2">
                        <MessageButton from={event.organizerId} to={profile.userId} context={{ kind: "event", id: event.id }} variant="ghost" />
                        {team ? (
                          <span className="flex items-center gap-2">
                            {team.name}
                            <StatusBadge status={team.status} />
                          </span>
                        ) : open.length === 0 ? (
                          <span className="text-muted-foreground">No team · no open teams</span>
                        ) : (
                          <Select value="" onValueChange={(teamId) => requestAssign(profile.userId, teamId)}>
                            <SelectTrigger size="sm" className="w-48" aria-label={`Assign ${name} to a team`}>
                              <SelectValue placeholder="No team — assign…" />
                            </SelectTrigger>
                            <SelectContent>
                              {open.map((t) => (
                                <SelectItem key={t.id} value={t.id}>
                                  {t.name} ({t.members.length}/{event.teamSize.max})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </>
        )}
      </Section>

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(o) => !o && setPending(null)}
        title={`${pending?.team.name} is already complete`}
        description={`It has ${pending?.team.members.length} members; this event allows up to ${event.teamSize.max}. Add ${pending ? getUser(pending.userId)?.name : ""} only if that's what this team needs.`}
        confirmLabel="Add anyway"
        onConfirm={() => pending && assign(pending.userId, pending.team)}
      />
    </div>
  )
}
