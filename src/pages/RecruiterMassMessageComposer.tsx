import { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Link, useSearchParams } from "react-router"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/app/ConfirmDialog"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { sendMessages } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import { hasActiveTalentFilters, parseTalentFilters, resolveTalent } from "@/lib/filter-talent"
import { formatRelative } from "@/lib/format"
import { getEvent, getUser } from "@/lib/mock-data"
import { resolveTokens, unknownTokens } from "@/lib/tokens"
import { useViewer } from "@/lib/viewer"

function describeFilters(params: URLSearchParams): string[] {
  const f = parseTalentFilters(params)
  const parts: string[] = []
  if (f.city) parts.push(f.city)
  if (f.smallCities) parts.push("tier-3/4/5 cities")
  if (f.skills?.length) parts.push(f.skills.join(f.skillMatch === "all" ? " and " : " or "))
  if (f.experience) parts.push(f.experience)
  if (f.outcome) parts.push(f.outcome === "won" ? "winners" : "finalists or better")
  if (f.scoreMin !== undefined || f.scoreMax !== undefined) parts.push(`trust ${f.scoreMin ?? 0}–${f.scoreMax ?? 100}`)
  if (f.eventId) parts.push(getEvent(f.eventId)?.title ?? f.eventId)
  if (f.q) parts.push(`"${f.q}"`)
  return parts
}

// See openspec/specs/recruiter/mass-message-composer. Recipients are either the
// people picked on the shortlist (?to=) or the talent directory's filters, re-derived
// with the same function the directory uses. Each recipient gets the message in their
// inbox, with {name} filled in, and a notification.
export function RecruiterMassMessageComposer() {
  const [searchParams] = useSearchParams()
  const { userId: recruiterId } = useViewer()
  const { participantProfiles, messages } = useData()
  const picked = searchParams.getAll("to")
  const filters = parseTalentFilters(searchParams)
  const recipients = picked.length
    ? participantProfiles.filter((p) => picked.includes(p.userId))
    : resolveTalent(participantProfiles, filters)
  const isEveryone = !picked.length && !hasActiveTalentFilters(filters)
  const [body, setBody] = useState("")
  const [sampleIndex, setSampleIndex] = useState(0)
  const [confirmAll, setConfirmAll] = useState(false)

  const sample = recipients[Math.min(sampleIndex, Math.max(0, recipients.length - 1))]
  const sampleName = sample ? getUser(sample.userId)?.name ?? "" : ""
  const typos = unknownTokens(body).filter((t) => t !== "name")
  const backTo = picked.length ? "/recruiter/pipeline?view=list" : `/recruiter/talent${searchParams.toString() ? `?${searchParams}` : ""}`

  // Sent history: one entry per send (same body, sent together).
  const sent = messages.filter((m) => m.authorId === recruiterId && m.bulk)
  const batches = [...new Map(sent.map((m) => [`${m.createdAt.slice(0, 16)}|${m.body.slice(0, 40)}`, m])).values()]
    .map((m) => ({ ...m, count: sent.filter((x) => x.createdAt.slice(0, 16) === m.createdAt.slice(0, 16) && x.body.slice(0, 40) === m.body.slice(0, 40)).length }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  function send() {
    const count = sendMessages(recruiterId, recipients.map((r) => r.userId), (userId) =>
      resolveTokens(body.trim(), { name: getUser(userId)?.name.split(" ")[0] ?? "there" })
    )
    toast.success(`Sent to ${count} ${count === 1 ? "candidate" : "candidates"} — it's in their inbox.`)
    setBody("")
  }

  function trySend() {
    if (!body.trim() || recipients.length === 0) return
    if (typos.length) return toast.error(`Only {name} works here — remove ${typos.map((t) => `{${t}}`).join(", ")}.`)
    if (isEveryone) return setConfirmAll(true)
    send()
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <PageHeader
        title="Message candidates"
        back={{ to: backTo, label: picked.length ? "Pipeline" : "Talent" }}
        description={
          `${recipients.length} ${recipients.length === 1 ? "recipient" : "recipients"} · ` +
          (picked.length ? "selected from your shortlist" : isEveryone ? "everyone on Hyfe (no filters applied)" : describeFilters(searchParams).join(" · "))
        }
      />

      {recipients.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {recipients.slice(0, 12).map((r) => (
            <Badge key={r.userId} variant="outline">
              {getUser(r.userId)?.name}
            </Badge>
          ))}
          {recipients.length > 12 && <Badge variant="secondary">+{recipients.length - 12} more</Badge>}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="mass-message">Message</Label>
          <Textarea
            id="mass-message"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            disabled={recipients.length === 0}
            rows={7}
            placeholder="Hi {name}, your hackathon work stood out to us — would you be open to a short call this week?"
          />
          <p className="text-muted-foreground text-xs">Use {"{name}"} to address each person by their first name.</p>
          {typos.length > 0 && (
            <p className="text-destructive text-xs" role="alert">
              Unknown token: {typos.map((t) => `{${t}}`).join(", ")}
            </p>
          )}
          <Button className="self-start" onClick={trySend} disabled={!body.trim() || recipients.length === 0}>
            Send to {recipients.length} {recipients.length === 1 ? "candidate" : "candidates"}
          </Button>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-xs">Preview — as {sampleName || "a recipient"} sees it</span>
            {recipients.length > 1 && (
              <span className="flex gap-1">
                <Button variant="ghost" size="icon-xs" aria-label="Previous recipient" onClick={() => setSampleIndex((i) => (i - 1 + recipients.length) % recipients.length)}>
                  <ChevronLeft />
                </Button>
                <Button variant="ghost" size="icon-xs" aria-label="Next recipient" onClick={() => setSampleIndex((i) => (i + 1) % recipients.length)}>
                  <ChevronRight />
                </Button>
              </span>
            )}
          </div>
          <div className="bg-muted min-h-32 rounded-lg p-4 text-sm whitespace-pre-wrap">
            {recipients.length === 0
              ? "No recipients — go back and loosen the filters."
              : body.trim()
                ? resolveTokens(body, { name: sampleName.split(" ")[0] })
                : "Start typing to see the message."}
          </div>
        </div>
      </div>

      {batches.length > 0 && (
        <Section title="Sent">
          <ul className="border-border divide-border divide-y rounded-lg border">
            {batches.slice(0, 5).map((b) => (
              <li key={b.id} className="flex flex-col gap-1 p-3 text-sm">
                <span className="text-muted-foreground text-xs">
                  {formatRelative(b.createdAt)} · {b.count} {b.count === 1 ? "recipient" : "recipients"}
                </span>
                <span className="line-clamp-2">{b.body}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <ConfirmDialog
        open={confirmAll}
        onOpenChange={setConfirmAll}
        title={`Message all ${recipients.length} builders on Hyfe?`}
        description="No filters are applied, so this goes to everyone. Narrowing to the people you actually want to talk to usually gets better replies."
        confirmLabel="Send to everyone"
        onConfirm={send}
      />

      {!picked.length && (
        <p className="text-muted-foreground text-sm">
          Want specific people instead?{" "}
          <Link to="/recruiter/pipeline?view=list" className="text-foreground underline underline-offset-4">
            Pick them from your pipeline
          </Link>
          .
        </p>
      )}
    </div>
  )
}
