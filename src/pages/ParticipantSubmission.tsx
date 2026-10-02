import { useState } from "react"
import { Code2, ExternalLink, Link2, Pencil } from "lucide-react"
import { Link, useParams, useSearchParams } from "react-router"
import { toast } from "sonner"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { copyText } from "@/lib/clipboard"
import { updateSubmission } from "@/lib/db/actions"
import { getSubmission } from "@/lib/db/selectors"
import { useData } from "@/lib/db/store"
import { getEvent, getUser, type Submission } from "@/lib/mock-data"
import { useViewer } from "@/lib/viewer"

// See docs/Page Specs - Participant.md ("Submission / showcase") and
// openspec/specs/participant/submission-showcase. Lives at the role-neutral
// /projects/:id so recruiters, judges and sponsors read it in their own shell.
// Team members can edit it; a draft is visible only to the team.
export function ParticipantSubmission() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const { userId } = useViewer()
  const { teams, events, judgeInvitations } = useData()
  const submission = id ? getSubmission(id) : undefined
  const team = submission ? teams.find((t) => t.id === submission.teamId) : undefined
  const isMember = team?.members.some((m) => m.userId === userId) ?? false
  const editing = isMember && params.get("edit") === "1"

  // Drafts are the team's; a submitted project is also open to the event's
  // organizer and judges; published is public (p4-12).
  const ev = submission && events.find((e) => e.id === submission.eventId)
  const isReviewer =
    !!ev && (ev.organizerId === userId || judgeInvitations.some((j) => j.eventId === ev.id && j.recruiterId === userId && j.status === "accepted"))
  const visible = submission?.status === "published" || isMember || (submission?.status === "submitted" && isReviewer)
  if (!submission || !team || !visible) {
    return <EmptyState title="Project not found" description="It may still be a draft, or the link is wrong." />
  }

  const event = getEvent(submission.eventId)
  const setEditing = (on: boolean) => setParams(on ? { edit: "1" } : {}, { replace: true })

  if (editing) return <SubmissionEditor submission={submission} onDone={() => setEditing(false)} />

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <PageHeader
        title={submission.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            by {team.name}
            {event && (
              <>
                {" "}
                at{" "}
                <Link to={`/events/${event.id}`} className="hover:underline">
                  {event.title}
                </Link>
              </>
            )}
            {submission.status !== "published" && <StatusBadge status={submission.status} />}
          </span>
        }
        actions={
          <>
            {isMember && (
              <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                <Pencil /> Edit
              </Button>
            )}
            <Button size="sm" onClick={() => void copyText(window.location.href.split("?")[0], "Link copied")}>
              <Link2 /> Share
            </Button>
          </>
        }
      />

      <Section title="About the project">
        <p className="text-sm leading-relaxed">{submission.description || "No description yet."}</p>
        <div className="flex flex-wrap gap-4 text-sm">
          {submission.demoLink && (
            <a href={submission.demoLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium hover:underline">
              Live demo <ExternalLink className="size-3.5" />
            </a>
          )}
          {submission.repoLink && (
            <a href={submission.repoLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium hover:underline">
              <Code2 className="size-3.5" /> Source code
            </a>
          )}
        </div>
        {submission.techTags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {submission.techTags.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
        )}
      </Section>

      <Section title="Team">
        <ul className="border-border divide-border divide-y rounded-lg border">
          {team.members.map((m) => (
            <li key={m.userId} className="flex items-center justify-between p-3 text-sm">
              <Link to={`/profile/${m.userId}`} className="font-medium hover:underline">
                {getUser(m.userId)?.name}
              </Link>
              <span className="text-muted-foreground">{m.role}</span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  )
}

function SubmissionEditor({ submission, onDone }: { submission: Submission; onDone: () => void }) {
  const [title, setTitle] = useState(submission.title)
  const [description, setDescription] = useState(submission.description)
  const [demoLink, setDemoLink] = useState(submission.demoLink)
  const [repoLink, setRepoLink] = useState(submission.repoLink ?? "")
  const [tags, setTags] = useState(submission.techTags.join(", "))

  function save() {
    if (!title.trim()) return toast.error("Give the project a name.")
    updateSubmission(submission.id, {
      title: title.trim(),
      description: description.trim(),
      demoLink: demoLink.trim(),
      repoLink: repoLink.trim() || undefined,
      techTags: tags.split(",").map((t) => t.trim()).filter(Boolean),
    })
    toast.success("Saved.")
    onDone()
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader
        title="Edit project"
        description="Only your team sees a draft. Submit it from your event page; it goes public when results are published."
      />
      <div className="flex flex-col gap-2">
        <Label htmlFor="sub-title">Project name</Label>
        <Input id="sub-title" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="sub-desc">What it does</Label>
        <Textarea id="sub-desc" rows={5} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="sub-demo">Demo link</Label>
          <Input id="sub-demo" value={demoLink} onChange={(e) => setDemoLink(e.target.value)} placeholder="https://" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="sub-repo">Repository</Label>
          <Input id="sub-repo" value={repoLink} onChange={(e) => setRepoLink(e.target.value)} placeholder="https://github.com/…" />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="sub-tags">Tech used</Label>
        <Input id="sub-tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="React, FastAPI, PostgreSQL" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={save}>Save</Button>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </div>
  )
}
