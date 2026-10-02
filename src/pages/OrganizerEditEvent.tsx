import { useState } from "react"
import { useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { EventForm, eventToFormValues, formToEventFields, validateEvent, type EventFormValues, type FieldErrors } from "@/components/organizer/EventForm"
import { FormActionBar } from "@/components/organizer/FormActionBar"
import { Button } from "@/components/ui/button"
import { updateEvent } from "@/lib/db/actions"
import { getEvent } from "@/lib/mock-data"

// See openspec/specs/organizer/create-manage-event ("Edit form pre-fills"). Rendered
// inside the event layout (which guards ownership). Saving re-derives the status from
// the new dates, and capacity can't drop below the people already registered.
export function OrganizerEditEvent() {
  const { id } = useParams()
  const navigate = useNavigate()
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
      <h2 className="text-lg font-semibold tracking-tight">Edit event</h2>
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
