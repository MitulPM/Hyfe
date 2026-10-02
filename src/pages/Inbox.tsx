import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { ArrowLeft, Inbox as InboxIcon, MoreHorizontal, SendHorizontal } from "lucide-react"
import { Link, useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { cn } from "cn"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { RequestCard } from "@/components/inbox/RequestCard"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Textarea } from "@/components/ui/textarea"
import {
  blockUser,
  isBlocked,
  markConversationRead,
  markConversationUnread,
  reportConversation,
  sendMessage,
  unblockUser,
} from "@/lib/db/actions"
import { useData, type DbData } from "@/lib/db/store"
import { formatDate, formatRelative } from "@/lib/format"
import { messagesOf, threadsFor, type ThreadSummary } from "@/lib/inbox"
import type { Conversation, Message, Role } from "@/lib/mock-data"
import { useViewer } from "@/lib/viewer"

type Filter = "all" | "needs" | "requests"

// Inbox as two-way chat (p1-04 … p1-16, Product Plan v2 "Conversations"). Every
// connection between two people is one thread: requests arrive as cards inside
// it, and either side can reply. Desktop shows the list and the open thread side
// by side; on mobile the thread replaces the list and Back returns to it.
export function Inbox() {
  const { role, userId } = useViewer()
  const data = useData()
  const { threadId } = useParams()
  const [filter, setFilter] = useState<Filter>("all")

  const threads = threadsFor(data, userId)
  const needs = threads.filter((t) => t.needsMe).length
  const shown = threads.filter((t) => (filter === "needs" ? t.needsMe : filter === "requests" ? t.hasRequest : true))
  const open = threads.find((t) => t.conversation.id === threadId)

  if (threads.length === 0)
    return (
      <div className="flex flex-col gap-8">
        <PageHeader title="Inbox" />
        <EmptyState icon={InboxIcon} title="No conversations yet" description={EMPTY_COPY[role ?? "participant"]} />
      </div>
    )

  return (
    <div className="flex flex-col gap-6">
      <div className={cn(threadId && "hidden md:block")}>
        <PageHeader title="Inbox" description={needs ? `${needs} waiting on your reply` : "Nothing waiting on you."} />
      </div>

      <div className="border-border grid h-[calc(100dvh-12rem)] min-h-[28rem] overflow-hidden rounded-lg border md:h-[calc(100dvh-14rem)] md:grid-cols-[minmax(16rem,20rem)_1fr]">
        <section aria-label="Conversations" className={cn("border-border flex min-h-0 flex-col md:border-r", threadId && "hidden md:flex")}>
          <div className="border-border flex gap-1 overflow-x-auto border-b p-2" role="tablist" aria-label="Filter conversations">
            {(
              [
                ["all", "All"],
                ["needs", `Needs your response${needs ? ` · ${needs}` : ""}`],
                ["requests", "Requests"],
              ] as [Filter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                role="tab"
                aria-selected={filter === key}
                onClick={() => setFilter(key)}
                className={cn(
                  "shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
                  filter === key ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted"
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <ul className="divide-border min-h-0 flex-1 divide-y overflow-y-auto">
            {shown.length === 0 && <li className="text-muted-foreground p-4 text-sm">Nothing here.</li>}
            {shown.map((t) => (
              <li key={t.conversation.id}>
                <ThreadRow data={data} thread={t} viewerId={userId} active={t.conversation.id === threadId} />
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="Conversation" className={cn("flex min-h-0 flex-col", !threadId && "hidden md:flex")}>
          {open ? (
            <ThreadView key={open.conversation.id} data={data} thread={open} viewerId={userId} />
          ) : threadId ? (
            <p className="text-muted-foreground m-auto p-6 text-sm">This conversation isn't available.</p>
          ) : (
            <p className="text-muted-foreground m-auto p-6 text-sm">Pick a conversation.</p>
          )}
        </section>
      </div>
    </div>
  )
}

const EMPTY_COPY: Record<Role, string> = {
  participant: "Team invites, interview requests and messages will show up here.",
  organizer: "Sponsor interest and your conversations with judges will show up here.",
  recruiter: "Your conversations with candidates and judging invitations will show up here.",
  investor: "Your sponsorship conversations with organizers will show up here.",
}

// ---------- people and context ----------

function personLabel(data: DbData, userId: string, conversation: Conversation): { name: string; sub?: string; avatar?: string } {
  const user = data.users.find((u) => u.id === userId)
  const recruiter = data.recruiterProfiles.find((r) => r.userId === userId)
  const investor = data.investorProfiles.find((i) => i.userId === userId)
  const organizer = data.organizerProfiles.find((o) => o.userId === userId)
  const sub =
    recruiter?.companyName ??
    (investor && investor.firmName !== user?.name ? investor.firmName : undefined) ??
    (organizer && ["sponsorship", "judging"].includes(conversation.context?.kind ?? "") ? organizer.orgName : undefined)
  return { name: user?.name ?? "Someone", sub, avatar: user?.avatar }
}

function contextOf(data: DbData, conversation: Conversation, viewerId: string): { label: string; to?: string } {
  const ctx = conversation.context
  if (!ctx) return { label: "Direct message" }
  const event = data.events.find((e) => e.id === ctx.id)
  switch (ctx.kind) {
    case "event":
      return { label: event?.title ?? "An event", to: `/events/${ctx.id}` }
    case "candidate":
      return viewerId === ctx.id
        ? { label: "Recruiting" }
        : { label: "Candidate", to: `/recruiter/talent/${ctx.id}` }
    case "sponsorship":
      return {
        label: `Sponsorship · ${event?.title ?? "an event"}`,
        to: event?.organizerId === viewerId ? `/organizer/events/${ctx.id}/sponsorships` : `/investor/events/${ctx.id}/sponsor`,
      }
    case "judging":
      return {
        label: `Judging · ${event?.title ?? "an event"}`,
        to: event?.organizerId === viewerId ? `/organizer/events/${ctx.id}/judging` : `/recruiter/judging/${ctx.id}`,
      }
    case "team": {
      const team = data.teams.find((t) => t.id === ctx.id)
      return { label: team?.name ?? "Team", to: team ? `/participant/my-team?eventId=${team.eventId}` : undefined }
    }
  }
}

function preview(m: Message | undefined, viewerId: string): string {
  if (!m) return "No messages yet"
  const who = m.authorId === viewerId ? "You: " : ""
  if (m.request) {
    const kind = { interview: "Interview request", sponsorship: "Sponsorship interest", "team-invite": "Team invite", "judge-invite": "Judging invitation" }[
      m.request.kind
    ]
    return `${who}${kind}`
  }
  return `${who}${m.body}`
}

function Initials({ name, avatar }: { name: string; avatar?: string }) {
  return (
    <Avatar className="size-9 shrink-0">
      {avatar && <AvatarImage src={avatar} alt="" />}
      <AvatarFallback>{name.slice(0, 1)}</AvatarFallback>
    </Avatar>
  )
}

// ---------- list ----------

function ThreadRow({ data, thread, viewerId, active }: { data: DbData; thread: ThreadSummary; viewerId: string; active: boolean }) {
  const other = thread.others[0] ?? viewerId
  const person = personLabel(data, other, thread.conversation)
  const context = contextOf(data, thread.conversation, viewerId)
  const title = thread.conversation.kind === "team" ? context.label : person.name
  return (
    <Link
      to={`/inbox/${thread.conversation.id}`}
      aria-current={active ? "page" : undefined}
      className={cn("hover:bg-muted/60 flex items-start gap-3 p-3 transition-colors", active && "bg-muted")}
      data-testid="thread"
    >
      <Initials name={title} avatar={thread.conversation.kind === "team" ? undefined : person.avatar} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-baseline justify-between gap-2">
          <span className={cn("truncate text-sm", (thread.unread || thread.needsMe) && "font-semibold")}>{title}</span>
          <span className="text-muted-foreground shrink-0 text-xs">{formatRelative(thread.last?.createdAt ?? thread.conversation.createdAt)}</span>
        </span>
        <span className="text-muted-foreground truncate text-xs">{person.sub ? `${person.sub} · ${context.label}` : context.label}</span>
        <span className="flex items-center justify-between gap-2">
          <span className={cn("truncate text-sm", thread.unread ? "text-foreground" : "text-muted-foreground")}>
            {preview(thread.last, viewerId)}
          </span>
          {thread.needsMe ? (
            <span className="bg-primary text-primary-foreground shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium">Reply</span>
          ) : (
            thread.unread && <span className="bg-foreground size-2 shrink-0 rounded-full" aria-label="Unread" />
          )}
        </span>
      </span>
    </Link>
  )
}

// ---------- thread ----------

function dayLabel(iso: string): string {
  const d = new Date(iso)
  const today = new Date()
  const yesterday = new Date(today.getTime() - 86_400_000)
  if (d.toDateString() === today.toDateString()) return "Today"
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday"
  return formatDate(iso)
}

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })

function ThreadView({ data, thread, viewerId }: { data: DbData; thread: ThreadSummary; viewerId: string }) {
  const navigate = useNavigate()
  const conv = thread.conversation
  const messages = messagesOf(data, conv.id)
  const other = thread.others[0] ?? viewerId
  const person = personLabel(data, other, conv)
  const context = contextOf(data, conv, viewerId)
  const iBlocked = data.blocks[viewerId]?.includes(other) ?? false
  const blocked = conv.kind === "direct" && isBlocked(data, viewerId, other)
  const [reporting, setReporting] = useState(false)
  const bottom = useRef<HTMLLIElement>(null)
  const title = conv.kind === "team" ? context.label : person.name

  // Opening a thread reads it; new messages arriving while it's open are read too.
  useEffect(() => {
    markConversationRead(conv.id, viewerId)
    bottom.current?.scrollIntoView({ block: "end" })
  }, [conv.id, viewerId, messages.length])

  let lastDay = ""
  return (
    <>
      <header className="border-border flex items-center gap-3 border-b p-3">
        <Button asChild variant="ghost" size="icon" className="md:hidden" aria-label="Back to conversations">
          <Link to="/inbox">
            <ArrowLeft />
          </Link>
        </Button>
        <Initials name={title} avatar={conv.kind === "team" ? undefined : person.avatar} />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="truncate text-sm font-semibold">
            {title}
            {person.sub && conv.kind !== "team" && <span className="text-muted-foreground font-normal"> · {person.sub}</span>}
          </h2>
          {context.to ? (
            <Link to={context.to} className="text-muted-foreground truncate text-xs underline-offset-4 hover:underline">
              {context.label}
            </Link>
          ) : (
            <span className="text-muted-foreground truncate text-xs">{context.label}</span>
          )}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Conversation options">
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onSelect={() => {
                markConversationUnread(conv.id, viewerId)
                navigate("/inbox")
              }}
            >
              Mark as unread
            </DropdownMenuItem>
            {conv.kind === "direct" && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setReporting(true)}>Report conversation</DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    if (iBlocked) {
                      unblockUser(viewerId, other)
                      toast.success(`${person.name} is unblocked.`)
                    } else {
                      blockUser(viewerId, other)
                      toast.success(`${person.name} is blocked — they can't message you or send requests.`)
                    }
                  }}
                >
                  {iBlocked ? `Unblock ${person.name.split(" ")[0]}` : `Block ${person.name.split(" ")[0]}`}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <ol className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-4" aria-label={`Messages with ${title}`}>
        {messages.map((m) => {
          const day = dayLabel(m.createdAt)
          const showDay = day !== lastDay
          lastDay = day
          const mine = m.authorId === viewerId
          return (
            <li key={m.id} className="flex flex-col gap-2">
              {showDay && <span className="text-muted-foreground self-center py-2 text-xs font-medium">{day}</span>}
              <div className={cn("flex flex-col gap-1", mine ? "items-end" : "items-start")}>
                {conv.kind === "team" && !mine && (
                  <span className="text-muted-foreground px-1 text-xs">{data.users.find((u) => u.id === m.authorId)?.name ?? "Someone"}</span>
                )}
                {m.request ? (
                  <>
                    {m.body && (
                      <p className={cn("max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap", mine ? "bg-foreground text-background" : "bg-muted")}>
                        {m.body}
                      </p>
                    )}
                    <RequestCard kind={m.request.kind} id={m.request.id} viewerId={viewerId} />
                  </>
                ) : (
                  <p className={cn("max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap", mine ? "bg-foreground text-background" : "bg-muted")}>
                    {m.body}
                  </p>
                )}
                <span className="text-muted-foreground px-1 text-[11px]">{timeOf(m.createdAt)}</span>
              </div>
            </li>
          )
        })}
        <li ref={bottom} aria-hidden />
      </ol>

      {blocked ? (
        <p className="border-border text-muted-foreground border-t p-4 text-sm">
          {iBlocked ? `You blocked ${person.name}. Unblock them from the menu to reply.` : "You can't reply in this conversation."}
        </p>
      ) : (
        <Composer conversationId={conv.id} viewerId={viewerId} />
      )}

      <ReportDialog
        open={reporting}
        onOpenChange={setReporting}
        name={person.name}
        onReport={(reason, alsoBlock) => {
          reportConversation(conv.id, viewerId, reason)
          if (alsoBlock && !iBlocked) blockUser(viewerId, other)
          toast.success("Thanks — the report is recorded for review.")
        }}
      />
    </>
  )
}

// Enter sends, Shift+Enter adds a line; the box grows with the text (p1-06).
function Composer({ conversationId, viewerId }: { conversationId: string; viewerId: string }) {
  const [body, setBody] = useState("")
  function send() {
    if (!body.trim()) return
    const result = sendMessage(conversationId, viewerId, body)
    if (result.ok) setBody("")
    else toast.error(result.reason)
  }
  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      send()
    }
  }
  return (
    <form
      className="border-border flex items-end gap-2 border-t p-3"
      onSubmit={(e) => {
        e.preventDefault()
        send()
      }}
    >
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={onKeyDown}
        rows={1}
        placeholder="Write a message"
        aria-label="Message"
        className="field-sizing-content max-h-40 min-h-10 resize-none"
      />
      <Button type="submit" size="icon" disabled={!body.trim()} aria-label="Send">
        <SendHorizontal />
      </Button>
    </form>
  )
}

const REASONS = ["Spam or scam", "Harassment", "Pretending to be someone else", "Something else"]

function ReportDialog({
  open,
  onOpenChange,
  name,
  onReport,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  name: string
  onReport: (reason: string, alsoBlock: boolean) => void
}) {
  const [reason, setReason] = useState(REASONS[0])
  const [alsoBlock, setAlsoBlock] = useState(true)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report this conversation</DialogTitle>
          <DialogDescription>{name} won't be told who reported them.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="Reason">
          {REASONS.map((r) => (
            <label key={r} className="flex items-center gap-2 text-sm">
              <input type="radio" name="report-reason" checked={reason === r} onChange={() => setReason(r)} />
              {r}
            </label>
          ))}
          <label className="mt-2 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={alsoBlock} onChange={(e) => setAlsoBlock(e.target.checked)} />
            Also block {name.split(" ")[0]}
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              onReport(reason, alsoBlock)
              onOpenChange(false)
            }}
          >
            Report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
