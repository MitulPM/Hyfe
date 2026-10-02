import { useState } from "react"
import { FileText, Plus } from "lucide-react"
import { Link, useParams } from "react-router"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/app/ConfirmDialog"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { createTemplate, deleteTemplate, updateTemplate } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import type { MessageTemplate } from "@/lib/mock-data"
import { KNOWN_TOKENS, resolveTokens, unknownTokens } from "@/lib/tokens"
import { useViewer } from "@/lib/viewer"

// The playbook's "one consolidated briefing" advice, plus the messages every event
// sends — so a first-time organizer starts with a library, not a blank page.
const STARTERS: { label: string; body: string }[] = [
  {
    label: "Briefing (48 hours before)",
    body: "Hi {name}! {eventTitle} starts in 48 hours. Everything in one place: venue and timings, Wi-Fi, the submission link, and judging criteria are pinned in this feed. Reply here if anything's unclear.",
  },
  { label: "Round reminder", body: "Hey {name}, round {roundNumber} of {eventTitle} starts soon — push your latest code before it does." },
  { label: "Find your team", body: "Hi {name}, you're registered for {eventTitle} but not on a full team yet. Open Find teammates — or we'll group you before kickoff." },
  { label: "Results are out", body: "Thank you for building at {eventTitle}, {name}. The results are on the event page — and your project stays on your Hyfe profile." },
]

// See docs/Page Specs - Organizer.md ("Message template library") and
// openspec/specs/organizer/message-template-library. Templates are used from the
// broadcast composer; tokens are filled in when the message is posted and read.
export function OrganizerTemplateLibrary() {
  const { userId, user, organizer } = useViewer()
  const { messageTemplates } = useData()
  const [editing, setEditing] = useState<MessageTemplate | null>(null)
  const [open, setOpen] = useState(false)
  const [label, setLabel] = useState("")
  const [body, setBody] = useState("")
  const [toDelete, setToDelete] = useState<MessageTemplate | null>(null)

  const mine = messageTemplates.filter((t) => t.organizerId === userId)
  // Inside an event's Communication tools (p3-06), "Use" opens that event's composer.
  const { id: eventId } = useParams()
  const firstEventId = eventId ?? organizer?.eventsRun[0]
  const typos = unknownTokens(body)

  function openEditor(template: MessageTemplate | null) {
    setEditing(template)
    setLabel(template?.label ?? "")
    setBody(template?.body ?? "")
    setOpen(true)
  }

  function save() {
    if (!label.trim() || !body.trim()) return toast.error("Give the template a name and a message.")
    if (typos.length) return toast.error(`Unknown token: ${typos.map((t) => `{${t}}`).join(", ")}`)
    if (editing) updateTemplate(editing.id, { label: label.trim(), body: body.trim() })
    else createTemplate(userId, label.trim(), body.trim())
    toast.success(editing ? "Template updated." : "Template saved.")
    setOpen(false)
  }

  function addStarters() {
    STARTERS.forEach((s) => createTemplate(userId, s.label, s.body))
    toast.success(`${STARTERS.length} starter templates added.`)
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <PageHeader
        title="Message templates"
        as={eventId ? "h2" : "h1"}
        description="Reusable updates for your events' feeds. {name} becomes each reader's name."
        actions={
          <Button onClick={() => openEditor(null)}>
            <Plus /> New template
          </Button>
        }
      />

      {mine.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No templates yet"
          description="Start with the four messages most events send — a briefing, round reminders, a nudge to find a team, and results."
          action={<Button onClick={addStarters}>Add starter templates</Button>}
        />
      ) : (
        <ul className="border-border divide-border divide-y rounded-lg border">
          {mine.map((template) => (
            <li key={template.id} className="flex flex-col gap-2 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">{template.label}</span>
                <span className="flex gap-1">
                  {firstEventId && (
                    <Button size="sm" variant="ghost" asChild>
                      <Link to={`/organizer/events/${firstEventId}/communication?template=${template.id}`}>Use</Link>
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => openEditor(template)}>
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setToDelete(template)}>
                    Delete
                  </Button>
                </span>
              </div>
              <p className="text-muted-foreground line-clamp-2 text-sm">{template.body}</p>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit template" : "New template"}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="template-label">Name</Label>
              <Input id="template-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Round reminder" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="template-body">Message</Label>
              <Textarea id="template-body" value={body} onChange={(e) => setBody(e.target.value)} rows={4} />
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-muted-foreground text-xs">Insert:</span>
                {KNOWN_TOKENS.map((t) => (
                  <Button key={t} type="button" variant="outline" size="xs" onClick={() => setBody(`${body}{${t}}`)}>
                    {`{${t}}`}
                  </Button>
                ))}
              </div>
              {typos.length > 0 && (
                <p className="text-destructive text-xs" role="alert">
                  Unknown token{typos.length > 1 ? "s" : ""}: {typos.map((t) => `{${t}}`).join(", ")}
                </p>
              )}
              {body.trim() && (
                <p className="bg-muted rounded-md p-3 text-sm">
                  {resolveTokens(body, { name: user?.name.split(" ")[0] ?? "Priya", eventTitle: "Your event", roundNumber: 1 })}
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button onClick={save}>{editing ? "Save changes" : "Save template"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={`Delete "${toDelete?.label}"?`}
        description="Updates already posted with it stay as they are."
        confirmLabel="Delete template"
        destructive
        onConfirm={() => {
          if (toDelete) deleteTemplate(toDelete.id)
          toast.success("Template deleted.")
        }}
      />
    </div>
  )
}
