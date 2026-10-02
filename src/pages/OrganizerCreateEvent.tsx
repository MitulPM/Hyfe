import { useEffect, useState } from "react"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { PageHeader } from "@/components/app/PageHeader"
import { Check, X } from "lucide-react"
import { cn } from "cn"
import { Section } from "@/components/app/Section"
import {
  EventForm,
  eventToFormValues,
  formToEventFields,
  stepErrors,
  validateEvent,
  WIZARD_STEPS,
  type EventFormValues,
  type FieldErrors,
  type WizardStep,
} from "@/components/organizer/EventForm"
import { EventPreview } from "@/components/organizer/EventPreview"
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
// openspec/specs/organizer/create-manage-event. Creation is a wizard (p3-07):
// Basics → Timeline → Teams & capacity → Sponsorship, each validated before Next,
// then Review with a readiness checklist (p3-08) and a preview of the public page
// (p3-09). An unpublished event is a draft kept in this browser; once published
// its status follows its dates.
export function OrganizerCreateEvent() {
  const navigate = useNavigate()
  const { userId, organizer } = useViewer()
  const [stepIndex, setStepIndex] = useState(0)
  const steps = [...WIZARD_STEPS.map((s) => ({ key: s.key as WizardStep | "review", label: s.label })), { key: "review" as const, label: "Review" }]
  const current = steps[stepIndex]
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

  function next() {
    if (current.key === "review") return
    const found = stepErrors(validateEvent(values), current.key)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      document.querySelector("[aria-invalid=true]")?.scrollIntoView({ block: "center" })
      return
    }
    setStepIndex(stepIndex + 1)
    window.scrollTo({ top: 0 })
  }

  function goTo(index: number) {
    setErrors({})
    setStepIndex(index)
  }

  const allErrors = validateEvent(values)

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
      judgingEnabled: false, // opt-in from the Judging tools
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
      <PageHeader title="Create event" back={{ to: "/organizer/events", label: "Events" }} description="Everything here can be changed later." />
      <ol className="flex flex-wrap gap-x-1 gap-y-2 text-sm" aria-label="Steps">
        {steps.map((step, i) => (
          <li key={step.key}>
            <button
              onClick={() => i < stepIndex && goTo(i)}
              disabled={i > stepIndex}
              aria-current={i === stepIndex ? "step" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-md px-2 py-1.5",
                i === stepIndex ? "bg-muted font-medium" : i < stepIndex ? "hover:bg-muted/60" : "text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "flex size-5 items-center justify-center rounded-full border text-xs",
                  i < stepIndex ? "bg-foreground text-background border-foreground" : "border-border"
                )}
              >
                {i < stepIndex ? <Check className="size-3" /> : i + 1}
              </span>
              {step.label}
            </button>
          </li>
        ))}
      </ol>

      {current.key === "review" ? (
        <ReviewStep values={values} errors={allErrors} orgName={organizer?.orgName} onFix={(key) => goTo(steps.findIndex((s) => s.key === key))} />
      ) : (
        <EventForm values={values} onChange={setValues} errors={errors} step={current.key} />
      )}

      <FormActionBar>
        {stepIndex > 0 && (
          <Button variant="outline" onClick={() => goTo(stepIndex - 1)}>
            Back
          </Button>
        )}
        {current.key === "review" ? (
          <Button onClick={publish} disabled={Object.keys(allErrors).length > 0}>
            Publish event
          </Button>
        ) : (
          <Button onClick={next}>Next: {steps[stepIndex + 1].label}</Button>
        )}
        <Button variant="ghost" onClick={saveDraft}>
          Save draft
        </Button>
      </FormActionBar>
    </div>
  )
}

// Readiness (p3-08): every step's required fields, plus the things that make the
// public page stronger but don't block publishing.
function ReviewStep({
  values,
  errors,
  orgName,
  onFix,
}: {
  values: EventFormValues
  errors: FieldErrors
  orgName?: string
  onFix: (step: WizardStep) => void
}) {
  const required = WIZARD_STEPS.map((step) => ({ step, problems: Object.values(stepErrors(errors, step.key)) }))
  const recommended = [
    { label: "A cover image of your own", done: values.coverImage.trim() !== "", step: "basics" as const },
    { label: "At least one prize", done: values.prizes.trim() !== "", step: "basics" as const },
    { label: "What you need from sponsors", done: values.sponsorNeeds.length > 0, step: "sponsorship" as const },
  ]
  const ready = required.every((r) => r.problems.length === 0)
  const timelineOk = Object.keys(stepErrors(errors, "timeline")).length === 0
  return (
    <div className="flex flex-col gap-10">
      <Section title="Ready to publish?" description={ready ? "Everything required is in place." : "Fix these before publishing."}>
        <ul className="border-border divide-border divide-y rounded-lg border" data-testid="readiness">
          {required.map(({ step, problems }) => (
            <li key={step.key} className="flex items-start justify-between gap-3 p-3 text-sm">
              <span className="flex items-start gap-2">
                {problems.length === 0 ? <Check className="mt-0.5 size-4 shrink-0" /> : <X className="text-destructive mt-0.5 size-4 shrink-0" />}
                <span className="flex flex-col">
                  <span className="font-medium">{step.label}</span>
                  {problems.map((p) => (
                    <span key={p} className="text-muted-foreground">
                      {p}
                    </span>
                  ))}
                </span>
              </span>
              {problems.length > 0 && (
                <Button size="sm" variant="outline" onClick={() => onFix(step.key)}>
                  Fix
                </Button>
              )}
            </li>
          ))}
          {recommended.map((r) => (
            <li key={r.label} className="text-muted-foreground flex items-center justify-between gap-3 p-3 text-sm">
              <span className="flex items-center gap-2">
                {r.done ? <Check className="size-4" /> : <span className="border-border size-4 rounded-full border border-dashed" />}
                {r.label} <span className="text-xs">(recommended)</span>
              </span>
              {!r.done && (
                <Button size="sm" variant="ghost" onClick={() => onFix(r.step)}>
                  Add
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Section>
      {timelineOk && (
        <Section title="Public page preview" description="How registrants and sponsors will see the event.">
          <EventPreview draft={formToEventFields(values)} orgName={orgName} />
        </Section>
      )}
    </div>
  )
}
