import { useEffect, useState } from "react"
import { ExternalLink, MessageCircle, Trash2 } from "lucide-react"
import { Link } from "react-router"
import { toast } from "sonner"
import { cn } from "cn"
import { ConfirmDialog } from "@/components/app/ConfirmDialog"
import { Section } from "@/components/app/Section"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Composer } from "@/components/inbox/Composer"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  addTask,
  addTeamLink,
  leaveTeam,
  markConversationRead,
  removeTask,
  removeTeamLink,
  sendInvite,
  setTeamChatLink,
  updateTask,
} from "@/lib/db/actions"
import { useData, type DbData } from "@/lib/db/store"
import { formatRelative } from "@/lib/format"
import { messagesOf } from "@/lib/inbox"
import { skillCoverage, teamsCanForm } from "@/lib/journey"
import type { Event, Team, TeamLinkKind } from "@/lib/mock-data"
import { MAX_LINKS } from "@/lib/rules/team-tasks"

const LINK_LABEL: Record<TeamLinkKind, string> = { repo: "Repository", design: "Design", doc: "Doc", demo: "Demo", other: "Link" }
const nameOf = (d: DbData, id: string) => d.users.find((u) => u.id === id)?.name ?? "Someone"

// The team part of the event journey (p4-05 … p4-11): who's on it and what they
// bring, the gaps for this event's theme, the checklist, pinned links, the team's
// own chat link and thread, and leaving.
export function TeamSection({ event, team, viewerId }: { event: Event; team: Team; viewerId: string }) {
  const data = useData()
  return (
    <div className="flex flex-col gap-10">
      <Members data={data} event={event} team={team} viewerId={viewerId} />
      <Coverage data={data} event={event} team={team} viewerId={viewerId} />
      <Checklist data={data} team={team} viewerId={viewerId} />
      <Links team={team} viewerId={viewerId} />
      <TeamThread data={data} team={team} viewerId={viewerId} />
    </div>
  )
}

function Members({ data, event, team, viewerId }: { data: DbData; event: Event; team: Team; viewerId: string }) {
  const [leaving, setLeaving] = useState(false)
  return (
    <Section
      title={team.name}
      actions={<StatusBadge status={team.status} />}
      description={`${team.members.length} of ${event.teamSize.min}–${event.teamSize.max} members · ${team.formedVia === "auto-grouped" ? "grouped by the organizer" : "formed by invite"}`}
    >
      <ul className="border-border divide-border divide-y rounded-lg border">
        {team.members.map((member) => {
          const user = data.users.find((u) => u.id === member.userId)
          const profile = data.participantProfiles.find((p) => p.userId === member.userId)
          return (
            <li key={member.userId} className="flex items-center justify-between gap-3 p-3 text-sm">
              <span className="flex items-center gap-3">
                <Avatar className="size-8">
                  <AvatarImage src={user?.avatar} alt="" />
                  <AvatarFallback>{user?.name.slice(0, 2)}</AvatarFallback>
                </Avatar>
                <Link to={`/profile/${member.userId}`} className="font-medium hover:underline">
                  {user?.name}
                  {member.userId === viewerId && " (you)"}
                </Link>
              </span>
              <span className="text-muted-foreground">
                {member.role} · {profile?.experienceLevel}
              </span>
            </li>
          )
        })}
      </ul>
      {teamsCanForm(event) && (
        <div>
          <Button variant="ghost" size="sm" onClick={() => setLeaving(true)}>
            Leave team
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        title={`Leave ${team.name}?`}
        description={
          team.members.length === 1
            ? "You're the only member, so the team will be dissolved."
            : "Your teammates will be told, and any tasks assigned to you become unassigned. You can join or form another team while registration is open."
        }
        confirmLabel="Leave team"
        destructive
        onConfirm={() => {
          const result = leaveTeam(team.id, viewerId)
          if (result.ok) toast.success(`You left ${team.name}.`)
          else toast.error(result.reason)
        }}
      />
    </Section>
  )
}

function Coverage({ data, event, team, viewerId }: { data: DbData; event: Event; team: Team; viewerId: string }) {
  const { needed, covered, gaps, suggestions } = skillCoverage(data, event, team)
  if (needed.length === 0) return null
  const invited = (uid: string) => data.invites.some((i) => i.eventId === event.id && i.candidateUserId === uid && i.senderUserId === viewerId && i.status === "pending")
  return (
    <Section title="Skill coverage" description={`What ${event.theme} usually needs, and what your team brings.`}>
      <div className="flex flex-wrap items-center gap-2 text-sm" aria-label={`${covered.length} of ${needed.length} key skills covered`}>
        {needed.map((skill) => (
          <span
            key={skill}
            className={cn("rounded-full border px-2.5 py-1", covered.includes(skill) ? "border-foreground bg-foreground text-background" : "border-border border-dashed")}
          >
            {covered.includes(skill) ? "✓ " : ""}
            {skill}
          </span>
        ))}
        <span className="text-muted-foreground">
          {covered.length} of {needed.length} covered
        </span>
      </div>
      {gaps.length > 0 && suggestions.length > 0 && (
        <ul className="border-border divide-border divide-y rounded-lg border">
          {suggestions.map((p) => (
            <li key={p.userId} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
              <span>
                <Link to={`/profile/${p.userId}`} className="font-medium hover:underline">
                  {nameOf(data, p.userId)}
                </Link>
                <span className="text-muted-foreground"> · brings {p.skills.filter((s) => gaps.includes(s)).join(", ")}</span>
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={invited(p.userId)}
                onClick={() => {
                  const result = sendInvite(event.id, p.userId, viewerId)
                  if (result.ok) toast.success(`Invite sent to ${nameOf(data, p.userId)}.`)
                  else toast.error(result.reason)
                }}
              >
                {invited(p.userId) ? "Invited" : "Invite"}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

const UNASSIGNED = "__none"

function Checklist({ data, team, viewerId }: { data: DbData; team: Team; viewerId: string }) {
  const [title, setTitle] = useState("")
  const done = team.tasks.filter((t) => t.done).length
  function add() {
    const result = addTask(team.id, viewerId, title)
    if (result.ok) setTitle("")
    else toast.error(result.reason)
  }
  return (
    <Section title="Checklist" description={team.tasks.length ? `${done} of ${team.tasks.length} done` : "Split the work so nothing falls through."}>
      {team.tasks.length > 0 && (
        <div className="bg-muted h-1.5 w-full max-w-xs overflow-hidden rounded-full" role="progressbar" aria-label="Checklist progress" aria-valuenow={done} aria-valuemax={team.tasks.length}>
          <div className="bg-foreground h-full transition-all" style={{ width: `${(done / team.tasks.length) * 100}%` }} />
        </div>
      )}
      <ul className="border-border divide-border divide-y rounded-lg border" data-testid="checklist">
        {team.tasks.map((task) => (
          <li key={task.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
            <Checkbox checked={task.done} onCheckedChange={(v) => updateTask(team.id, task.id, { done: v === true })} aria-label={`Mark "${task.title}" done`} />
            <span className={cn("min-w-0 flex-1", task.done && "text-muted-foreground line-through")}>{task.title}</span>
            <Select value={task.ownerId ?? UNASSIGNED} onValueChange={(v) => updateTask(team.id, task.id, { ownerId: v === UNASSIGNED ? null : v })}>
              <SelectTrigger size="sm" className="w-36" aria-label={`Owner of "${task.title}"`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
                {team.members.map((m) => (
                  <SelectItem key={m.userId} value={m.userId}>
                    {m.userId === viewerId ? "You" : nameOf(data, m.userId).split(" ")[0]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="date"
              className="h-8 w-36"
              aria-label={`Due date for "${task.title}"`}
              value={task.due?.slice(0, 10) ?? ""}
              onChange={(e) => updateTask(team.id, task.id, { due: e.target.value || null })}
            />
            <Button variant="ghost" size="icon-sm" aria-label={`Remove "${task.title}"`} onClick={() => removeTask(team.id, task.id)}>
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a task" aria-label="New task" className="max-w-sm" />
        <Button type="submit" variant="outline" disabled={!title.trim()}>
          Add
        </Button>
      </form>
    </Section>
  )
}

function Links({ team, viewerId }: { team: Team; viewerId: string }) {
  const [kind, setKind] = useState<TeamLinkKind>("repo")
  const [url, setUrl] = useState("")
  const [chat, setChat] = useState(team.chatLink ?? "")
  useEffect(() => setChat(team.chatLink ?? ""), [team.chatLink])
  return (
    <Section title="Links" description={`Pin up to ${MAX_LINKS}: repo, designs, docs, the demo.`}>
      {team.links.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {team.links.map((l) => (
            <li key={l.id} className="border-border flex items-center gap-1 rounded-md border py-1 pr-1 pl-3 text-sm">
              <a href={l.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium hover:underline">
                {LINK_LABEL[l.kind]} <ExternalLink className="size-3" />
              </a>
              <Button variant="ghost" size="icon-sm" aria-label={`Unpin ${LINK_LABEL[l.kind]} link`} onClick={() => removeTeamLink(team.id, l.id)}>
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {team.links.length < MAX_LINKS && (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const result = addTeamLink(team.id, viewerId, kind, url)
            if (result.ok) setUrl("")
            else toast.error(result.reason)
          }}
        >
          <Select value={kind} onValueChange={(v) => setKind(v as TeamLinkKind)}>
            <SelectTrigger className="w-32" aria-label="Link type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(LINK_LABEL) as TeamLinkKind[]).map((k) => (
                <SelectItem key={k} value={k}>
                  {LINK_LABEL[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" aria-label="Link URL" className="max-w-xs" />
          <Button type="submit" variant="outline" disabled={!url.trim()}>
            Pin
          </Button>
        </form>
      )}
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Team chat</span>
        {team.chatLink ? (
          <a href={team.chatLink} target="_blank" rel="noreferrer" className="inline-flex w-fit items-center gap-1 text-sm font-medium hover:underline">
            <MessageCircle className="size-4" /> Open your team's chat <ExternalLink className="size-3" />
          </a>
        ) : (
          <p className="text-muted-foreground text-sm">Already on WhatsApp or Discord? Add the invite link so everyone can find it.</p>
        )}
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const result = setTeamChatLink(team.id, viewerId, chat)
            if (result.ok) toast.success(chat.trim() ? "Chat link saved." : "Chat link removed.")
            else toast.error(result.reason)
          }}
        >
          <Input value={chat} onChange={(e) => setChat(e.target.value)} placeholder="https://chat.whatsapp.com/…" aria-label="Team chat link" className="max-w-sm" />
          <Button type="submit" variant="outline" disabled={chat === (team.chatLink ?? "")}>
            Save
          </Button>
        </form>
      </div>
    </Section>
  )
}

function TeamThread({ data, team, viewerId }: { data: DbData; team: Team; viewerId: string }) {
  const conv = data.conversations.find((c) => c.kind === "team" && c.context?.id === team.id)
  const messages = conv ? messagesOf(data, conv.id).slice(-8) : []
  useEffect(() => {
    if (conv) markConversationRead(conv.id, viewerId)
  }, [conv, viewerId, messages.length])
  if (!conv) return null
  return (
    <Section
      title="Team thread"
      actions={
        <Link to={`/inbox/${conv.id}`} className="text-sm font-medium underline-offset-4 hover:underline">
          Open in Inbox →
        </Link>
      }
    >
      <div className="border-border flex flex-col rounded-lg border">
        <ol className="flex max-h-80 flex-col gap-2 overflow-y-auto p-3" role="log" aria-label="Team messages">
          {messages.length === 0 && <li className="text-muted-foreground text-sm">No messages yet — say hi to your team.</li>}
          {messages.map((m) => {
            const mine = m.authorId === viewerId
            return (
              <li key={m.id} className={cn("flex flex-col gap-0.5", mine ? "items-end" : "items-start")}>
                {!mine && <span className="text-muted-foreground px-1 text-xs">{nameOf(data, m.authorId).split(" ")[0]}</span>}
                <p className={cn("max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap", mine ? "bg-foreground text-background" : "bg-muted")}>{m.body}</p>
                <span className="text-muted-foreground px-1 text-[11px]">{formatRelative(m.createdAt)}</span>
              </li>
            )
          })}
        </ol>
        <Composer conversationId={conv.id} viewerId={viewerId} />
      </div>
    </Section>
  )
}
