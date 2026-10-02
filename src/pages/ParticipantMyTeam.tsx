import { openInvitesFor } from "@/lib/inbox"
import { celebrate } from "@/lib/celebrate"
import { Link, useNavigate, useSearchParams } from "react-router"
import { toast } from "sonner"
import { Users } from "lucide-react"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { StatusBadge } from "@/components/app/StatusBadge"
import { BroadcastFeedItem } from "@/components/broadcast/BroadcastFeedItem"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { acceptInvite, createSubmission, declineInvite } from "@/lib/db/actions"
import { db, useData } from "@/lib/db/store"
import { getEvent, getUser } from "@/lib/mock-data"
import { isTeamFull, teamForUserAtEvent } from "@/lib/rules/team"
import { useViewer } from "@/lib/viewer"

// See docs/Page Specs - Participant.md ("My team page") and
// openspec/specs/participant/my-team/spec.md. Teams are per event, so the page
// shows one event at a time (?eventId=), defaulting to the soonest active one.
export function ParticipantMyTeam() {
  const { userId } = useViewer()
  const { events, teams, invites, broadcastItems, participantProfiles, submissions } = useData()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const myEvents = events
    .filter(
      (e) =>
        e.registeredParticipantIds.includes(userId) ||
        teams.some((t) => t.eventId === e.id && t.members.some((m) => m.userId === userId))
    )
    .sort((a, b) => a.dates.start.localeCompare(b.dates.start))
  const activeEvents = myEvents.filter((e) => e.status !== "past" && e.status !== "judging")
  const eventId = searchParams.get("eventId") ?? activeEvents[0]?.id ?? myEvents[0]?.id
  const event = eventId ? getEvent(eventId) : undefined

  const open = openInvitesFor({ invites, events, teams }, userId)
  const pending = open.filter((invite) => invite.eventId === eventId)
  const otherPending = open.filter((invite) => invite.eventId !== eventId)
  const team = eventId ? teamForUserAtEvent(teams, userId, eventId) : undefined
  const groupCard = team
    ? broadcastItems.find((item) => item.type === "group" && item.teamId === team.id)
    : undefined

  // Celebrated from the accept action itself, never from viewing a team that was
  // already complete: only the action knows the team became complete just now.
  function handleAccept(inviteId: string, inviteEventId: string) {
    const result = acceptInvite(inviteId)
    if (!result.ok) {
      toast.error(result.reason)
      return
    }
    const joined = teamForUserAtEvent(db().teams, userId, inviteEventId)
    toast.success(`You joined ${joined?.name ?? "the team"}.`)
    if (joined?.status === "complete") celebrate()
  }

  const submission = team ? submissions.find((sub) => sub.teamId === team.id) : undefined
  const canStartProject = team && event && (event.status === "live" || event.status === "registration-closed" || team.status === "complete")

  function startProject() {
    if (!team || !event) return
    const id = createSubmission(team.id, event.id, `${team.name}'s project`)
    navigate(`/projects/${id}?edit=1`)
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <PageHeader
        title="My team"
        description={
          event ? (
            <Link to={`/events/${event.id}`} className="hover:underline">
              {event.title}
            </Link>
          ) : undefined
        }
      />

      {myEvents.length > 1 && (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Your events">
          {myEvents.map((e) => (
            <Button
              key={e.id}
              size="sm"
              role="tab"
              aria-selected={e.id === eventId}
              variant={e.id === eventId ? "default" : "outline"}
              onClick={() => setSearchParams({ eventId: e.id }, { replace: true })}
            >
              {e.title}
            </Button>
          ))}
        </div>
      )}

      {otherPending.length > 0 && (
        <p className="text-muted-foreground text-sm">
          You also have {otherPending.length} pending invite{otherPending.length === 1 ? "" : "s"} for{" "}
          {[...new Set(otherPending.map((i) => getEvent(i.eventId)?.title))].join(", ")}.
        </p>
      )}

      {pending.length > 0 && (
        <Section title="Invites">
          <ul className="border-border divide-border divide-y rounded-lg border">
            {pending.map((invite) => (
              <li key={invite.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <p className="text-sm">
                  <Link to={`/profile/${invite.senderUserId}`} className="font-medium hover:underline">
                    {getUser(invite.senderUserId)?.name}
                  </Link>{" "}
                  invited you to team up
                </p>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleAccept(invite.id, invite.eventId)}>
                    Accept
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => declineInvite(invite.id)}>
                    Decline
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {team && event ? (
        <>
          {groupCard && <BroadcastFeedItem item={groupCard} viewerUserId={userId} />}

          <Section
            title={team.name}
            actions={<StatusBadge status={team.status} />}
            description={`${team.members.length} of ${event.teamSize.min}–${event.teamSize.max} members · ${team.formedVia === "auto-grouped" ? "grouped by the organizer" : "formed by invite"}`}
          >
            <ul className="border-border divide-border divide-y rounded-lg border">
              {team.members.map((member) => {
                const profile = participantProfiles.find((p) => p.userId === member.userId)
                const user = getUser(member.userId)
                return (
                  <li key={member.userId} className="flex items-center justify-between gap-3 p-3 text-sm">
                    <span className="flex items-center gap-3">
                      <Avatar className="size-8">
                        <AvatarImage src={user?.avatar} alt="" />
                        <AvatarFallback>{user?.name.slice(0, 2)}</AvatarFallback>
                      </Avatar>
                      <Link to={`/profile/${member.userId}`} className="font-medium hover:underline">
                        {user?.name}
                        {member.userId === userId && " (you)"}
                      </Link>
                    </span>
                    <span className="text-muted-foreground">
                      {member.role} · {profile?.experienceLevel}
                    </span>
                  </li>
                )
              })}
            </ul>
          </Section>

          <Section title="Next steps">
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" asChild>
                <Link to={`/participant/events/${event.id}/feed`}>Event updates</Link>
              </Button>
              {!isTeamFull(event, team) && (event.status === "registration-open" || event.status === "registration-closed") && (
                <Button variant="outline" asChild>
                  <Link to={`/participant/team-matching?eventId=${event.id}`}>Find more teammates</Link>
                </Button>
              )}
              {submission ? (
                <Button asChild>
                  <Link to={`/projects/${submission.id}`}>Your project: {submission.title}</Link>
                </Button>
              ) : (
                canStartProject && <Button onClick={startProject}>Start your project page</Button>
              )}
            </div>
          </Section>
        </>
      ) : (
        pending.length === 0 && (
          <EmptyState
            icon={Users}
            title={event ? `You're not on a team for ${event.title} yet` : "You haven't registered for an event yet"}
            description={event ? "Matching suggests teammates whose skills fill your gaps." : "Find an event near you or online."}
            action={
              <Button asChild>
                <Link to={event ? `/participant/team-matching?eventId=${event.id}` : "/participant/feed"}>
                  {event ? "Find teammates" : "Browse events"}
                </Link>
              </Button>
            }
          />
        )
      )}
    </div>
  )
}
