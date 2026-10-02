import { useState } from "react"
import { Search, Users } from "lucide-react"
import { Link, useSearchParams } from "react-router"
import { toast } from "sonner"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { sendInvite } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import { computeSkillGap } from "@/lib/matching/compute-skill-gap"
import { THEME_SKILL_MAP } from "@/lib/matching/theme-skill-map"
import { rankCandidates } from "@/lib/matching/rank-candidates"
import { getEvent, getUser, type ParticipantProfile } from "@/lib/mock-data"
import { isTeamFull, teamForUserAtEvent } from "@/lib/rules/team"
import { scoreColor } from "@/lib/score-color"
import { useViewer } from "@/lib/viewer"

function complementReason(viewer: ParticipantProfile, candidate: ParticipantProfile, gaps: Set<string>): string {
  const fills = candidate.skills.filter((skill) => gaps.has(skill))
  if (fills.length > 0) return `Fills your ${fills.slice(0, 2).join(" + ")} gap`
  const complementary = candidate.skills.filter((skill) => !viewer.skills.includes(skill))
  if (complementary.length === 0) return "Shares your skillset"
  return `Adds ${complementary.slice(0, 2).join(" + ")}`
}

// See docs/Page Specs - Participant.md ("Team matching") and
// openspec/specs/participant/team-matching. Always scoped to one event (?eventId=):
// candidates are that event's registrants not already on a complete team there,
// and the skill gap is the viewer's team AT THIS EVENT. Without an event, the page
// asks which of the viewer's events to match for.
export function ParticipantTeamMatching() {
  const [searchParams, setSearchParams] = useSearchParams()
  const eventId = searchParams.get("eventId")
  const event = eventId ? getEvent(eventId) : undefined
  const { userId: viewerId, participant: viewer } = useViewer()
  const { participantProfiles, teams, invites, events } = useData()
  const [showAllGaps, setShowAllGaps] = useState(false)

  if (!viewer) return <EmptyState title="Finish setting up your profile" description="Matching needs your skills. Add them in Settings, then come back." />

  if (!event) {
    const mine = events.filter(
      (e) => e.registeredParticipantIds.includes(viewerId) && (e.status === "registration-open" || e.status === "registration-closed")
    )
    return (
      <div className="flex max-w-3xl flex-col gap-6">
        <PageHeader title="Find your team" description="Matching works per event — pick the one you're building for." />
        {mine.length === 0 ? (
          <EmptyState
            icon={Search}
            title="You're not registered for an open event"
            description="Register for an event first, then come back to find teammates."
            action={
              <Button asChild>
                <Link to="/participant/feed">Browse events</Link>
              </Button>
            }
          />
        ) : (
          <ul className="border-border divide-border divide-y rounded-lg border">
            {mine.map((e) => (
              <li key={e.id}>
                <button
                  onClick={() => setSearchParams({ eventId: e.id })}
                  className="hover:bg-muted/60 flex w-full items-center justify-between gap-3 p-4 text-left transition-colors"
                >
                  <span className="font-medium">{e.title}</span>
                  <span className="text-muted-foreground text-sm">
                    {teamForUserAtEvent(teams, viewerId, e.id) ? "On a team" : "No team yet"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  const header = (
    <PageHeader
      title="Find your team"
      description={
        <span className="flex items-center gap-2">
          <Link to={`/events/${event.id}`} className="hover:underline">
            {event.title}
          </Link>
          <StatusBadge status={event.status} />
        </span>
      }
    />
  )
  const isRegistered = event.registeredParticipantIds.includes(viewerId)
  const viewerTeam = teamForUserAtEvent(teams, viewerId, event.id)

  // Eligibility: only registrants match, and only while teams can still form.
  if (!isRegistered || (event.status !== "registration-open" && event.status !== "registration-closed")) {
    return (
      <div className="flex max-w-3xl flex-col gap-6">
        {header}
        <EmptyState
          icon={Users}
          title={isRegistered ? "Team matching has closed for this event" : "Register to find teammates"}
          description={
            isRegistered
              ? "Teams lock in at kickoff."
              : "Matching is for this event's registrants — register first, then come back."
          }
          action={
            <Button asChild variant="outline">
              <Link to={`/events/${event.id}`}>Go to the event</Link>
            </Button>
          }
        />
      </div>
    )
  }

  const teamFull = viewerTeam ? isTeamFull(event, viewerTeam) : false
  const registrants = event.registeredParticipantIds
    .map((userId) => participantProfiles.find((p) => p.userId === userId))
    .filter((p): p is ParticipantProfile => Boolean(p))
    .filter((p) => !viewerTeam?.members.some((m) => m.userId === p.userId))
  const ranked = rankCandidates(viewer, registrants, event.id)
  // Most-needed first: the event theme's key skills, then the roles almost every team
  // needs; only the top three lead (Hick's law, ux-14).
  const themeSkills = THEME_SKILL_MAP[event.theme] ?? []
  const CORE = ["Frontend", "Backend", "Design", "Product"]
  const rank = (skill: string) => (themeSkills.includes(skill) ? 0 : CORE.includes(skill) ? 1 : 2)
  const gaps = computeSkillGap(viewer, viewerTeam)
    .filter((entry) => !entry.present)
    .sort((a, b) => rank(a.skill) - rank(b.skill))
  const mostNeeded = gaps.slice(0, 3)
  const gapSet = new Set(mostNeeded.map((g) => g.skill))
  const hasPendingInvite = (candidateId: string) =>
    invites.some((i) => i.eventId === event.id && i.candidateUserId === candidateId && i.senderUserId === viewerId && i.status === "pending")

  function invite(candidate: ParticipantProfile) {
    const result = sendInvite(event!.id, candidate.userId, viewerId)
    if (result.ok) toast.success(`Invite sent to ${getUser(candidate.userId)?.name}`)
    else toast.error(result.reason)
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      {header}

      <Section
        title={viewerTeam ? `${viewerTeam.name} still needs` : "Your team would still need"}
        description={
          viewerTeam
            ? `${viewerTeam.members.length} of up to ${event.teamSize.max} members${teamFull ? " — your team is full" : ""}.`
            : `Teams here are ${event.teamSize.min}–${event.teamSize.max} people.`
        }
      >
        {gaps.length === 0 ? (
          <p className="text-muted-foreground text-sm">Your team covers every core skill.</p>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">Most needed:</span>
              {mostNeeded.map((entry) => (
                <Badge key={entry.skill}>{entry.skill}</Badge>
              ))}
            </div>
            {gaps.length > 3 &&
              (showAllGaps ? (
                <p className="text-muted-foreground text-sm">Also missing: {gaps.slice(3).map((g) => g.skill).join(", ")}</p>
              ) : (
                <button className="text-muted-foreground w-fit text-sm underline underline-offset-4" onClick={() => setShowAllGaps(true)}>
                  Show {gaps.length - 3} more
                </button>
              ))}
          </div>
        )}
      </Section>

      <Section title={`Suggested teammates (${ranked.length})`} description="Ranked by how well their skills complement yours, then by verified trust.">
        {ranked.length === 0 ? (
          <EmptyState icon={Users} title="No one else is looking right now" description="Everyone registered here is already on a full team. Check back as more people register." />
        ) : (
          <ul className="border-border divide-border divide-y rounded-lg border">
            {ranked.map((candidate) => {
              const user = getUser(candidate.userId)
              const pending = hasPendingInvite(candidate.userId)
              const trust = candidate.trustScore
              return (
                <li key={candidate.userId} className="flex flex-wrap items-center justify-between gap-4 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar>
                      <AvatarImage src={user?.avatar} alt="" />
                      <AvatarFallback>{user?.name?.slice(0, 2)}</AvatarFallback>
                    </Avatar>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link to={`/profile/${candidate.userId}`} className="font-medium hover:underline">
                          {user?.name}
                        </Link>
                        <span
                          className="text-xs font-medium"
                          style={{ color: scoreColor(trust.overallScore) }}
                          title={`Trust ${trust.overallScore}/100 · ${[trust.connected.github && "GitHub", trust.connected.linkedin && "LinkedIn"].filter(Boolean).join(" + ") || "no verified sources"} · ${trust.hackathonHistory.participations} hackathons`}
                        >
                          Trust {trust.overallScore}
                        </span>
                      </div>
                      <p className="text-muted-foreground text-sm">
                        {candidate.skills.join(", ")} · {candidate.experienceLevel} · {candidate.trustScore.hackathonHistory.participations} hackathons
                      </p>
                      <p className="text-sm font-medium">{complementReason(viewer, candidate, gapSet)}</p>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" disabled={pending || teamFull} onClick={() => invite(candidate)}>
                    {pending ? "Invite sent" : "Send invite"}
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </Section>
    </div>
  )
}
