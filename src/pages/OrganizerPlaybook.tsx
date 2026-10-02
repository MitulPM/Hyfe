import { useState } from "react"
import { Check, PartyPopper } from "lucide-react"
import { Link } from "react-router"
import { cn } from "cn"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { togglePlaybookStep } from "@/lib/db/actions"
import { useData, type DbData } from "@/lib/db/store"
import { PLAYBOOK, type PlaybookItem } from "@/lib/playbook"
import { useViewer } from "@/lib/viewer"

const SECTIONS: PlaybookItem["section"][] = ["Timeline", "Budget", "Sponsor outreach"]

// Where in the app each step is done, for the chosen event.
function actionFor(itemId: string, eventId: string) {
  const map: Record<string, { label: string; to: string }> = {
    "open-reg": { label: "Check your dates", to: `/organizer/events/${eventId}/setup` },
    "close-reg": { label: "Open Teams", to: `/organizer/events/${eventId}/people/teams` },
    briefing: { label: "Write the briefing", to: `/organizer/events/${eventId}/communication` },
    "prize-pool": { label: "Edit prizes", to: `/organizer/events/${eventId}/setup` },
    tiers: { label: "Edit your packages", to: `/organizer/events/${eventId}/setup` },
    "investor-link": { label: "Get your investor link", to: `/organizer/events/${eventId}/sponsorships` },
    report: { label: "Open the report", to: `/organizer/events/${eventId}/wrap-up` },
  }
  return map[itemId]
}

// Steps Hyfe can see you've done tick themselves; the rest (emails, follow-ups)
// are yours to tick.
function autoDone(itemId: string, eventId: string, data: DbData): boolean {
  const event = data.events.find((e) => e.id === eventId)
  if (!event) return false
  switch (itemId) {
    case "open-reg":
      return event.status !== "upcoming"
    case "close-reg":
      return data.teams.some((t) => t.eventId === eventId && t.formedVia === "auto-grouped")
    case "briefing":
      return data.broadcastItems.some((b) => b.eventId === eventId)
    case "prize-pool":
      return event.prizes.length > 0
    case "tiers":
      return event.sponsorshipTiers.length >= 2
    case "investor-link":
      return data.investments.some((i) => i.eventId === eventId)
    default:
      return false
  }
}

// See docs/Page Specs - Organizer.md ("First-time organizer playbook") and
// openspec/specs/organizer/first-time-playbook. Progress is per event. Reachable by
// every organizer; pushed on the dashboard for first-timers.
export function OrganizerPlaybook() {
  const data = useData()
  const { userId } = useViewer()
  const myEvents = data.events.filter((e) => e.organizerId === userId)
  const [eventId, setEventId] = useState(myEvents.find((e) => e.status !== "past")?.id ?? myEvents[0]?.id ?? "")
  const manual = data.playbookDone[eventId] ?? []
  const isDone = (id: string) => autoDone(id, eventId, data) || manual.includes(id)
  const completed = PLAYBOOK.filter((item) => isDone(item.id)).length

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <PageHeader
        title="Your hackathon, step by step"
        description="What experienced organizers already know — timeline, budget, and how to land sponsors."
        actions={
          myEvents.length > 1 && (
            <Select value={eventId} onValueChange={setEventId}>
              <SelectTrigger className="w-56" aria-label="Event">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {myEvents.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )
        }
      />

      <div className="flex items-center gap-3">
        <Progress value={(completed / PLAYBOOK.length) * 100} className="h-2" aria-label="Playbook progress" />
        <span className="shrink-0 text-sm" data-testid="playbook-progress">
          {completed} of {PLAYBOOK.length} done
        </span>
      </div>

      {completed === PLAYBOOK.length && (
        <div className="border-primary bg-primary/5 flex items-center gap-3 rounded-xl border p-4">
          <PartyPopper className="size-5" />
          <p className="text-sm font-medium">Every step done. That's a hackathon run the way experienced organizers run them.</p>
        </div>
      )}

      {!eventId && (
        <p className="text-muted-foreground text-sm">
          <Link to="/organizer/events/new" className="text-foreground font-medium underline-offset-4 hover:underline">
            Create your event
          </Link>{" "}
          to track progress against it.
        </p>
      )}

      {SECTIONS.map((section) => (
        <Section key={section} title={section}>
          <ol className="flex flex-col">
            {PLAYBOOK.filter((item) => item.section === section).map((item) => {
              const auto = eventId ? autoDone(item.id, eventId, data) : false
              const done = isDone(item.id)
              const action = eventId ? actionFor(item.id, eventId) : undefined
              return (
                <li key={item.id} className="border-border flex items-start gap-3 border-l-2 py-3 pl-4">
                  {auto ? (
                    <span className="bg-foreground text-background mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-sm" role="img" aria-label="Done">
                      <Check className="size-3" />
                    </span>
                  ) : (
                    <Checkbox
                      id={item.id}
                      checked={done}
                      disabled={!eventId}
                      onCheckedChange={() => togglePlaybookStep(eventId, item.id)}
                      className="mt-0.5"
                    />
                  )}
                  <div className="flex flex-col gap-1">
                    <label htmlFor={item.id} className={cn("text-sm font-medium", done && "text-muted-foreground line-through")}>
                      {item.title}
                    </label>
                    <p className="text-muted-foreground text-sm">{item.detail}</p>
                    {auto && <p className="text-xs">Done in Hyfe</p>}
                    {action && !done && (
                      <Link to={action.to} className="w-fit text-sm font-medium underline-offset-4 hover:underline">
                        {action.label} →
                      </Link>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        </Section>
      ))}
    </div>
  )
}
