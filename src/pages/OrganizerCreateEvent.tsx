import { useEffect, useState } from "react"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { PageHeader } from "@/components/app/PageHeader"
import { EventForm, eventToFormValues, formToEventFields, validateEvent, type EventFormValues, type FieldErrors } from "@/components/organizer/EventForm"
import { FormActionBar } from "@/components/organizer/FormActionBar"
import { Button } from "@/components/ui/button"
import { createEvent } from "@/lib/db/actions"
import { useViewer } from "@/lib/viewer"

const draftKey = (userId: string) => `hyfe:event-draft:${userId}`

function loadDraft(userId: string): EventFormValues | null {
  try {
    const raw = localStorage.getItem(draftKey(userId))
    return raw ? (JSON.parse(raw) as EventFormValues) : null
  } catch {
    return null
  }
}

// See docs/Page Specs - Organizer.md ("Create / manage event") and
// openspec/specs/organizer/create-manage-event. An unpublished event is a draft
// kept in this browser until it passes validation and is published; status then
// follows its dates (upcoming until registration opens).
export function OrganizerCreateEvent() {
  const navigate = useNavigate()
  const { userId } = useViewer()
  const [values, setValues] = useState<EventFormValues>(() => loadDraft(userId) ?? eventToFormValues())
  const [errors, setErrors] = useState<FieldErrors>({})
  const [hadDraft] = useState(() => loadDraft(userId) !== null)

  useEffect(() => {
    if (hadDraft) toast.info("Picked up your saved draft.")
  }, [hadDraft])

  function saveDraft() {
    try {
      localStorage.setItem(draftKey(userId), JSON.stringify(values))
      toast.success("Draft saved in this browser.")
    } catch {
      toast.error("Couldn't save the draft in this browser.")
    }
  }

  function publish() {
    const found = validateEvent(values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      toast.error(`Fix ${Object.keys(found).length} field${Object.keys(found).length === 1 ? "" : "s"} before publishing.`)
      document.querySelector("[aria-invalid=true]")?.scrollIntoView({ block: "center" })
      return
    }
    const id = `event-${Date.now()}`
    createEvent({
      id,
      ...formToEventFields(values),
      status: "upcoming", // replaced with the date-derived status by createEvent
      organizerId: userId,
      registeredParticipantIds: [],
      registeredAt: {},
      sponsors: [],
      teams: [],
      leaderboard: [],
    })
    try {
      localStorage.removeItem(draftKey(userId))
    } catch {
      // nothing to clear
    }
    toast.success("Event published.")
    navigate(`/organizer/events/${id}`)
  }

  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <PageHeader title="Create event" back={{ to: "/organizer/events", label: "My events" }} description="Everything here can be changed later." />
      <EventForm values={values} onChange={setValues} errors={errors} />
      <FormActionBar>
        <Button onClick={publish}>Publish event</Button>
        <Button variant="outline" onClick={saveDraft}>
          Save draft
        </Button>
      </FormActionBar>
    </div>
  )
}
