import { useState } from "react"
import { useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { EventForm, eventToFormValues, formToEventFields, validateEvent, type EventFormValues, type FieldErrors } from "@/components/organizer/EventForm"
import { FormActionBar } from "@/components/organizer/FormActionBar"
import { Button } from "@/components/ui/button"
import { setSponsorshipsHidden, updateEvent } from "@/lib/db/actions"
import { Section } from "@/components/app/Section"
import { JudgingToggle } from "@/components/organizer/JudgingToggle"
import { Switch } from "@/components/ui/switch"
import { useData } from "@/lib/db/store"
import { getEvent } from "@/lib/mock-data"

// The Setup tools (p3-02): the event's details — see openspec/specs/organizer/
// create-manage-event ("Edit form pre-fills") — and which optional tools the event
// uses. Saving re-derives the status from the new dates, and capacity can't drop
// below the people already registered.
export function OrganizerEditEvent() {
  const { id } = useParams()
  const navigate = useNavigate()
  useData() // re-render when the tool toggles change
  const event = id ? getEvent(id) : undefined
  const [values, setValues] = useState<EventFormValues>(() => eventToFormValues(event))
  const [errors, setErrors] = useState<FieldErrors>({})

  if (!event) return <p className="text-muted-foreground">Event not found.</p>

  function save() {
    const found = validateEvent(values, event!.registeredParticipantIds.length)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      toast.error("Fix the highlighted fields before saving.")
      document.querySelector("[aria-invalid=true]")?.scrollIntoView({ block: "center" })
      return
    }
    updateEvent(event!.id, formToEventFields(values))
    toast.success("Event updated.")
    navigate(`/organizer/events/${event!.id}`)
  }

  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <Section title="Tools for this event" description="Optional tools you can switch on or off at any time. Nothing is deleted.">
        <div className="border-border divide-border divide-y rounded-lg border">
          <div className="flex items-center justify-between gap-4 p-4">
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-medium">Judging</span>
              <span className="text-muted-foreground text-sm">Score teams and publish a leaderboard.</span>
            </span>
            <JudgingToggle event={event} />
          </div>
          <label className="flex items-center justify-between gap-4 p-4">
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-medium">Seeking sponsors</span>
              <span className="text-muted-foreground text-sm">Show the Sponsorships tools and accept sponsor interest.</span>
            </span>
            <Switch checked={!event.sponsorshipsHidden} onCheckedChange={(on) => setSponsorshipsHidden(event.id, !on)} aria-label="Seeking sponsors" />
          </label>
        </div>
      </Section>
      <h2 className="text-lg font-semibold tracking-tight">Event details</h2>
      <EventForm values={values} onChange={setValues} errors={errors} />
      <FormActionBar>
        <Button onClick={save}>Save changes</Button>
        <Button variant="ghost" onClick={() => navigate(`/organizer/events/${event.id}`)}>
          Cancel
        </Button>
      </FormActionBar>
    </div>
  )
}
