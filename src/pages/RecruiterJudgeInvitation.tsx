import { Gavel } from "lucide-react"
import { Link, useParams } from "react-router"
import { toast } from "sonner"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { JudgingPanel } from "@/components/judging/JudgingPanel"
import { Button } from "@/components/ui/button"
import { respondToJudgeInvite } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import { getEvent } from "@/lib/mock-data"
import { useViewer } from "@/lib/viewer"

// See openspec/specs/recruiter/judge-invitation. The gate to the shared judging
// panel: an organizer invites, the recruiter accepts (here or in the inbox), then
// scores in their own column — averaged with the other judges, never overwriting
// them — and sees each team's members as candidates. Publishing stays with the organizer.
export function RecruiterJudgeInvitation() {
  const { eventId } = useParams()
  const { userId: recruiterId } = useViewer()
  const { judgeInvitations, organizerProfiles } = useData()
  const event = eventId ? getEvent(eventId) : undefined

  if (!event) {
    return (
      <EmptyState
        title="Event not found"
        action={
          <Button variant="outline" size="sm" asChild>
            <Link to="/today">Back home</Link>
          </Button>
        }
      />
    )
  }

  const mine = judgeInvitations.filter((i) => i.recruiterId === recruiterId)
  const invitation = mine.find((i) => i.eventId === event.id)
  const organizer = organizerProfiles.find((o) => o.userId === event.organizerId)
  const header = (
    <PageHeader
      title={`Judge ${event.title}`}
      documentTitle={`Judging · ${event.title}`}
      description={organizer ? `Invited by ${organizer.orgName}` : undefined}
    />
  )

  if (invitation?.status === "accepted" && !event.judgingEnabled)
    return (
      <div className="flex flex-col gap-8">
        {header}
        <EmptyState title="Judging is paused" description="The organizer has turned judging off for this event. Your scores are kept and will be back if it's turned on again." />
      </div>
    )

  if (!invitation || invitation.status === "declined") {
    const elsewhere = mine
      .filter((i) => i.status !== "declined")
      .map((i) => getEvent(i.eventId))
      .filter((e) => e !== undefined)
    return (
      <div className="flex max-w-3xl flex-col gap-6">
        {header}
        <EmptyState
          icon={Gavel}
          title={invitation ? "You declined this invitation" : `You haven't been invited to judge ${event.title}`}
          description="Organizers invite judges per event; scoring opens here once you've accepted."
          action={
            elsewhere.length > 0 && (
              <div className="flex flex-col items-center gap-2">
                <p className="text-muted-foreground text-xs">You're invited to judge</p>
                {elsewhere.map((e) => (
                  <Button key={e.id} variant="outline" size="sm" asChild>
                    <Link to={`/recruiter/judging/${e.id}`}>{e.title}</Link>
                  </Button>
                ))}
              </div>
            )
          }
        />
      </div>
    )
  }

  if (invitation.status === "pending") {
    return (
      <div className="flex max-w-3xl flex-col gap-6">
        {header}
        <div className="border-border flex flex-col gap-3 rounded-xl border p-5">
          <p className="text-sm">
            You're invited to score {event.title}'s teams. You'll see each team's members and project — a close look at
            how people build. The organizer publishes the results.
          </p>
          <div className="flex gap-2">
            <Button
              onClick={() => {
                respondToJudgeInvite(event.id, recruiterId, true)
                toast.success("Invitation accepted — you can score teams now.")
              }}
            >
              Accept invitation
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                respondToJudgeInvite(event.id, recruiterId, false)
                toast.success("Invitation declined.")
              }}
            >
              Decline
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      {header}
      <JudgingPanel event={event} judgeId={recruiterId} memberHref={(id) => `/recruiter/talent/${id}`} />
    </div>
  )
}
