import { radioGroupKeys } from "@/lib/a11y"
import { useState } from "react"
import { Link, useParams, useSearchParams } from "react-router"
import { toast } from "sonner"
import { Section } from "@/components/app/Section"
import { BroadcastFeedItem } from "@/components/broadcast/BroadcastFeedItem"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { postBroadcast } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import { getEvent, type BroadcastItem, type BroadcastItemType } from "@/lib/mock-data"
import { KNOWN_TOKENS, resolveTokens, unknownTokens } from "@/lib/tokens"
import { useViewer } from "@/lib/viewer"

const TYPE_LABELS: Record<BroadcastItemType, string> = {
  text: "Text",
  template: "Template",
  doc: "Doc",
  photo: "Photo",
  group: "Team card",
  timer: "Timer",
}

// See docs/Page Specs - Organizer.md ("Broadcast feed composer") and
// openspec/specs/organizer/broadcast-feed-composer. The preview is the real feed
// item participants will see (BroadcastFeedItem), including a live timer. Posting
// notifies every registrant. Event-wide tokens ({eventTitle}, {roundNumber}) are
// filled in when posting; {name} is personal, so it's filled in per reader.
export function OrganizerBroadcastComposer() {
  const { id: eventId } = useParams()
  const { userId } = useViewer()
  const { broadcastItems, teams, messageTemplates } = useData()
  const event = eventId ? getEvent(eventId) : undefined
  // ?template= opens the composer on a template (from the template library's "Use").
  const [params] = useSearchParams()
  const initialTemplate = messageTemplates.find((t) => t.id === params.get("template"))
  const [type, setType] = useState<BroadcastItemType>(initialTemplate ? "template" : "text")
  const [content, setContent] = useState(initialTemplate?.body ?? "")
  const [roundNumber, setRoundNumber] = useState("1")
  const [attachmentUrl, setAttachmentUrl] = useState("")
  const [timerEndsAt, setTimerEndsAt] = useState("")
  const [teamId, setTeamId] = useState("")
  const [templateId, setTemplateId] = useState(initialTemplate?.id ?? "")

  if (!event) return <p className="text-muted-foreground">Event not found.</p>

  const feed = broadcastItems.filter((item) => item.eventId === event.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const eventTeams = teams.filter((t) => t.eventId === event.id)
  const orgTemplates = messageTemplates.filter((t) => t.organizerId === userId)
  const reach = event.registeredParticipantIds.length
  const sampleReader = event.registeredParticipantIds[0] ?? userId
  const typos = type === "template" ? unknownTokens(content) : []
  const usesRound = type === "template" && content.includes("{roundNumber}")

  function changeType(next: BroadcastItemType) {
    // Clear type-specific fields on switch — no stale content carried over.
    setType(next)
    setContent("")
    setAttachmentUrl("")
    setTimerEndsAt("")
    setTeamId("")
    setTemplateId("")
  }

  function draftItem(): Omit<BroadcastItem, "id" | "createdAt"> {
    return {
      eventId: event!.id,
      authorId: userId,
      type,
      content:
        type === "group"
          ? `${teams.find((t) => t.id === teamId)?.name ?? "Your team"} is ready to build!`
          : type === "template"
            ? resolveTokens(content, { eventTitle: event!.title, roundNumber })
            : content,
      attachmentUrl: type === "doc" || type === "photo" ? attachmentUrl : undefined,
      teamId: type === "group" ? teamId : undefined,
      timerEndsAt: type === "timer" && timerEndsAt ? new Date(timerEndsAt).toISOString() : undefined,
    }
  }

  function post() {
    if (type === "timer" && (!timerEndsAt || new Date(timerEndsAt).getTime() <= Date.now())) {
      return toast.error("Timer end time must be in the future.")
    }
    if (type === "group" && !teamId) return toast.error("Select a team.")
    if (type !== "group" && !content.trim()) return toast.error("Write the message first.")
    if ((type === "doc" || type === "photo") && !attachmentUrl.trim()) return toast.error("Add the attachment link.")
    if (typos.length) return toast.error(`Unknown token${typos.length > 1 ? "s" : ""}: ${typos.map((t) => `{${t}}`).join(", ")}`)
    postBroadcast(draftItem())
    toast.success(`Posted — ${reach} registrant${reach === 1 ? "" : "s"} notified.`)
    changeType(type)
  }

  const previewReady = type === "group" ? Boolean(teamId) : type === "timer" ? Boolean(timerEndsAt && content) : Boolean(content.trim())
  const preview: BroadcastItem = { ...draftItem(), id: "preview", createdAt: new Date().toISOString() }

  return (
    <div className="flex flex-col gap-10">
      <Section title="New update" description={`Goes to the event feed and notifies all ${reach} registrants.`}>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Update type" onKeyDown={radioGroupKeys}>
          {(Object.keys(TYPE_LABELS) as BroadcastItemType[]).map((t) => (
            <Button
              key={t}
              type="button"
              size="sm"
              role="radio"
              aria-checked={type === t}
              variant={type === t ? "secondary" : "ghost"}
              className={type === t ? "ring-foreground/20 ring-1" : undefined}
              onClick={() => changeType(t)}
            >
              {TYPE_LABELS[t]}
            </Button>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-4">
            {type === "template" && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="template-pick">Start from a saved template</Label>
                  <Link to="templates" relative="path" className="text-xs underline-offset-4 hover:underline">
                    Manage templates
                  </Link>
                </div>
                <Select
                  value={templateId || undefined}
                  onValueChange={(id) => {
                    setTemplateId(id)
                    setContent(messageTemplates.find((t) => t.id === id)?.body ?? "")
                  }}
                >
                  <SelectTrigger id="template-pick" className="w-full">
                    <SelectValue placeholder={orgTemplates.length ? "Choose a template" : "No templates yet — write one below"} />
                  </SelectTrigger>
                  <SelectContent>
                    {orgTemplates.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {type !== "group" && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="content">{type === "timer" ? "What's the countdown for?" : "Message"}</Label>
                {type === "timer" ? (
                  <Input id="content" value={content} onChange={(e) => setContent(e.target.value)} placeholder="Submission deadline" />
                ) : (
                  <Textarea id="content" value={content} onChange={(e) => setContent(e.target.value)} rows={4} />
                )}
                {type === "template" && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-muted-foreground text-xs">Insert:</span>
                    {KNOWN_TOKENS.map((t) => (
                      <Button key={t} type="button" variant="outline" size="xs" onClick={() => setContent(`${content}{${t}}`)}>
                        {`{${t}}`}
                      </Button>
                    ))}
                  </div>
                )}
                {typos.length > 0 && (
                  <p className="text-destructive text-xs" role="alert">
                    Unknown token{typos.length > 1 ? "s" : ""}: {typos.map((t) => `{${t}}`).join(", ")}
                  </p>
                )}
              </div>
            )}

            {usesRound && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="round">Round number</Label>
                <Input id="round" className="w-24" value={roundNumber} onChange={(e) => setRoundNumber(e.target.value)} />
              </div>
            )}

            {(type === "doc" || type === "photo") && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="attachment">{type === "doc" ? "Document link" : "Photo link"}</Label>
                <Input id="attachment" value={attachmentUrl} onChange={(e) => setAttachmentUrl(e.target.value)} placeholder="https://" />
              </div>
            )}

            {type === "group" && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="team-pick">Team</Label>
                <Select value={teamId || undefined} onValueChange={setTeamId}>
                  <SelectTrigger id="team-pick" className="w-full">
                    <SelectValue placeholder={eventTeams.length ? "Select a team" : "No teams yet"} />
                  </SelectTrigger>
                  <SelectContent>
                    {eventTeams.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-muted-foreground text-xs">Members see it tagged YOUR GROUP.</p>
              </div>
            )}

            {type === "timer" && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="timer-end">Ends at</Label>
                <Input id="timer-end" type="datetime-local" value={timerEndsAt} onChange={(e) => setTimerEndsAt(e.target.value)} />
              </div>
            )}

            <Button onClick={post} className="self-start">
              Post to {reach} registrant{reach === 1 ? "" : "s"}
            </Button>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-muted-foreground text-xs">Preview — as a registrant sees it</p>
            {previewReady ? (
              <BroadcastFeedItem item={preview} viewerUserId={sampleReader} />
            ) : (
              <div className="border-border text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">
                Start writing to see the preview.
              </div>
            )}
          </div>
        </div>
      </Section>

      <Section title={`Posted (${feed.length})`}>
        {feed.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nothing posted yet.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {feed.map((item) => (
              <BroadcastFeedItem key={item.id} item={item} viewerUserId={userId} />
            ))}
          </div>
        )}
      </Section>
    </div>
  )
}
