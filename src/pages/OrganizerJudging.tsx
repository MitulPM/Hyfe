import { useState } from "react"
import { useParams } from "react-router"
import { toast } from "sonner"
import { Section } from "@/components/app/Section"
import { StatusBadge } from "@/components/app/StatusBadge"
import { JudgingPanel } from "@/components/judging/JudgingPanel"
import { JudgingToggle } from "@/components/organizer/JudgingToggle"
import { EmptyState } from "@/components/app/EmptyState"
import { Scale } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { inviteJudge } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import { getEvent, getUser } from "@/lib/mock-data"
import { useViewer } from "@/lib/viewer"

// See docs/Page Specs - Organizer.md ("Judging / scoring + leaderboard") and
// openspec/specs/organizer/judging-leaderboard. Scoring is an optional tool: the
// organizer can judge alone or invite recruiters, who score separately and are
// averaged. Rendered inside the event layout.
export function OrganizerJudging() {
  const { id } = useParams()
  const { userId } = useViewer()
  const { judgeInvitations, recruiterProfiles, judging } = useData()
  const [pick, setPick] = useState("")
  const event = id ? getEvent(id) : undefined
  if (!event) return <p className="text-muted-foreground">Event not found.</p>
  if (!event.judgingEnabled)
    return (
      <EmptyState
        icon={Scale}
        title="Judging is off for this event"
        description="It's optional. Turn it on to score teams yourself or with invited judges, and publish a leaderboard when you're ready."
        action={<JudgingToggle event={event} size="default" />}
      />
    )

  const invites = judgeInvitations.filter((j) => j.eventId === event.id)
  const invitable = recruiterProfiles.filter((r) => !invites.some((j) => j.recruiterId === r.userId && j.status !== "declined"))
  const scores = judging.scores[event.id] ?? {}

  function invite() {
    if (!pick) return
    const result = inviteJudge(event!.id, pick)
    if (result.ok) toast.success(`${getUser(pick)?.name} invited — they'll see it in their inbox.`)
    else toast.error(result.reason)
    setPick("")
  }

  return (
    <div className="flex flex-col gap-10">
      <JudgingPanel event={event} judgeId={userId} isOrganizer />

      <Section title="Judges" description="Recruiters you invite score in their own view; their scores are averaged with yours.">
        <ul className="border-border divide-border divide-y rounded-lg border">
          <li className="flex items-center justify-between p-3 text-sm">
            <span className="font-medium">You (organizer)</span>
            <span className="text-muted-foreground">{Object.keys(scores[userId] ?? {}).length} teams scored</span>
          </li>
          {invites.map((j) => {
            const company = recruiterProfiles.find((r) => r.userId === j.recruiterId)?.companyName
            return (
              <li key={j.recruiterId} className="flex items-center justify-between gap-3 p-3 text-sm">
                <span>
                  <span className="font-medium">{getUser(j.recruiterId)?.name}</span>
                  {company && <span className="text-muted-foreground"> · {company}</span>}
                </span>
                <span className="flex items-center gap-3">
                  <span className="text-muted-foreground">{Object.keys(scores[j.recruiterId] ?? {}).length} scored</span>
                  <StatusBadge status={j.status} />
                </span>
              </li>
            )
          })}
        </ul>
        {invitable.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <Select value={pick || undefined} onValueChange={setPick}>
              <SelectTrigger className="w-64" aria-label="Recruiter to invite">
                <SelectValue placeholder="Invite a recruiter as a judge" />
              </SelectTrigger>
              <SelectContent>
                {invitable.map((r) => (
                  <SelectItem key={r.userId} value={r.userId}>
                    {getUser(r.userId)?.name} · {r.companyName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" disabled={!pick} onClick={invite}>
              Send invite
            </Button>
          </div>
        )}
      </Section>
      <Section title="Judging for this event" description="Turning judging off hides scores and results everywhere; nothing is deleted.">
        <div>
          <JudgingToggle event={event} />
        </div>
      </Section>
    </div>
  )
}
