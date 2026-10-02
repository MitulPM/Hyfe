import { useState, type ReactNode } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { sendInterviewRequest } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import { getUser } from "@/lib/mock-data"
import { fastTrackEventId } from "@/lib/talent-signals"
import { useViewer } from "@/lib/viewer"
import { useNow } from "@/lib/use-now"

// datetime-local wants "YYYY-MM-DDTHH:mm" in local time.
function toLocalInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

// Three sensible defaults: the next three weekdays, alternating 11:00 and 15:00.
function defaultSlots(): string[] {
  const slots: string[] = []
  const d = new Date()
  while (slots.length < 3) {
    d.setDate(d.getDate() + 1)
    if (d.getDay() === 0 || d.getDay() === 6) continue
    const slot = new Date(d)
    slot.setHours(slots.length % 2 === 0 ? 11 : 15, 0, 0, 0)
    slots.push(toLocalInput(slot))
  }
  return slots
}

interface InterviewRequestDialogProps {
  candidateId?: string // fixed candidate; omitted → the recruiter picks one
  trigger: ReactNode
}

// The one way a recruiter requests an interview (Mitul's call): propose up to three
// times, tie it to the event that stood out, add a note. The candidate picks a slot
// from their inbox. Shared by Candidate Detail, Profile and the Interviews page.
export function InterviewRequestDialog({ candidateId, trigger }: InterviewRequestDialogProps) {
  const { userId: recruiterId } = useViewer()
  const { participantProfiles, events, interviewRequests } = useData()
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState<string>(candidateId ?? "")
  const [query, setQuery] = useState("")
  const [eventId, setEventId] = useState("")
  const [slots, setSlots] = useState<string[]>(defaultSlots)
  const [note, setNote] = useState("")
  const now = useNow()

  const candidate = participantProfiles.find((p) => p.userId === picked)
  const related = candidate
    ? events.filter(
        (e) =>
          e.registeredParticipantIds.includes(candidate.userId) ||
          candidate.pastHackathons.some((h) => h.eventId === e.id)
      )
    : []
  const effectiveEventId = eventId || (candidate ? fastTrackEventId(candidate) : "")
  const existing = interviewRequests.find(
    (r) => r.recruiterId === recruiterId && r.participantId === picked && (r.status === "requested" || r.status === "scheduled")
  )
  const matches = query.trim()
    ? participantProfiles
        .filter((p) => (getUser(p.userId)?.name ?? "").toLowerCase().includes(query.trim().toLowerCase()))
        .slice(0, 6)
    : []
  const validSlots = slots.filter(Boolean).filter((s) => new Date(s).getTime() > now)

  function reset() {
    setPicked(candidateId ?? "")
    setQuery("")
    setEventId("")
    setSlots(defaultSlots())
    setNote("")
  }

  function submit() {
    if (!candidate) return toast.error("Choose a candidate.")
    if (!effectiveEventId) return toast.error("Choose the event that stood out.")
    if (validSlots.length === 0) return toast.error("Propose at least one future time.")
    const sent = sendInterviewRequest(
      recruiterId,
      candidate.userId,
      effectiveEventId,
      validSlots.map((s) => new Date(s).toISOString()),
      note
    )
    if (!sent) return toast.error("You already have an open request with this candidate.")
    toast.success(`Interview requested with ${getUser(candidate.userId)?.name} — they'll pick a time.`)
    setOpen(false)
    reset()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) reset()
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Request an interview</DialogTitle>
          <DialogDescription>Propose up to three times. The candidate picks one, or declines.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          {!candidateId && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="interview-candidate">Candidate</Label>
              {candidate ? (
                <div className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm">
                  {getUser(candidate.userId)?.name}
                  <Button variant="ghost" size="xs" onClick={() => setPicked("")}>
                    Change
                  </Button>
                </div>
              ) : (
                <>
                  <Input
                    id="interview-candidate"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search by name…"
                    autoComplete="off"
                  />
                  {matches.length > 0 && (
                    <ul className="border-border max-h-48 overflow-y-auto rounded-md border" role="listbox">
                      {matches.map((p) => (
                        <li key={p.userId}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={false}
                            className="hover:bg-muted w-full px-3 py-2 text-left text-sm"
                            onClick={() => setPicked(p.userId)}
                          >
                            {getUser(p.userId)?.name} <span className="text-muted-foreground">· {p.skills.join(", ")}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
          )}
          {candidate && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="interview-event">Event that stood out</Label>
              <Select value={effectiveEventId} onValueChange={setEventId}>
                <SelectTrigger id="interview-event" className="w-full">
                  <SelectValue placeholder="Choose an event" />
                </SelectTrigger>
                <SelectContent>
                  {(related.length > 0 ? related : events).map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.title} — {e.city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">Proposed times</legend>
            {slots.map((slot, i) => (
              <Input
                key={i}
                type="datetime-local"
                aria-label={`Proposed time ${i + 1}`}
                value={slot}
                onChange={(e) => setSlots(slots.map((s, j) => (j === i ? e.target.value : s)))}
              />
            ))}
          </fieldset>
          <div className="flex flex-col gap-2">
            <Label htmlFor="interview-note">Note (optional)</Label>
            <Textarea
              id="interview-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What caught your eye about their work."
            />
          </div>
          {existing && (
            <p className="text-destructive text-sm">
              You already have an open request with {getUser(picked)?.name}.
            </p>
          )}
        </div>
        <DialogFooter>
          <Button onClick={submit} disabled={!candidate || Boolean(existing)}>
            Send request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
