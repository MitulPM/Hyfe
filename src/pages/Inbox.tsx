import { useState, type ReactNode } from "react"
import { Inbox as InboxIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import {
  confirmSponsorship,
  declineSponsorship,
  markMessagesRead,
  respondToInterview,
  respondToJudgeInvite,
  withdrawInterview,
} from "@/lib/db/actions"
import { useData, type DbData } from "@/lib/db/store"
import { celebrate } from "@/lib/celebrate"
import { formatDateTime, formatINR, formatRelative } from "@/lib/format"
import { getEvent, getUser, type Role } from "@/lib/mock-data"
import { useViewer } from "@/lib/viewer"

interface Thread {
  id: string
  counterpart: string
  context: string
  at: string
  status?: string
  needsReply: boolean
  body: (close: () => void) => ReactNode
  onOpen?: () => void
}

// See docs/Page Specs - Common.md ("Inbox / connection requests") and
// openspec/specs/common/inbox-connection-requests. Every connection between two
// people lands here, from whichever side the viewer is on: interview requests
// (the candidate picks a time), recruiter messages, judging invites, and
// sponsorship interest. Replies write the same data the role pages read.
export function Inbox() {
  const { role, userId } = useViewer()
  const data = useData()
  const [openId, setOpenId] = useState<string | null>(null)

  const threads = buildThreads(role, userId, data).sort(
    (a, b) => Number(b.needsReply) - Number(a.needsReply) || b.at.localeCompare(a.at)
  )
  const open = threads.find((t) => t.id === openId)
  const waiting = threads.filter((t) => t.needsReply).length

  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <PageHeader title="Inbox" description={waiting ? `${waiting} waiting on your reply` : "Nothing waiting on you."} />

      {threads.length === 0 ? (
        <EmptyState icon={InboxIcon} title="No conversations yet" description={EMPTY_COPY[role ?? "participant"]} />
      ) : (
        <ul className="border-border divide-border divide-y rounded-lg border">
          {threads.map((thread) => (
            <li key={thread.id}>
              <button
                onClick={() => {
                  thread.onOpen?.()
                  setOpenId(thread.id)
                }}
                className="hover:bg-muted/60 flex w-full items-center justify-between gap-3 p-3 text-left transition-colors"
                data-testid="thread"
              >
                <span className="flex min-w-0 items-start gap-3">
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", thread.needsReply ? "bg-primary" : "bg-transparent")} />
                  <span className="flex min-w-0 flex-col">
                    <span className={cn("truncate text-sm", thread.needsReply && "font-medium")}>{thread.counterpart}</span>
                    <span className="text-muted-foreground truncate text-sm">{thread.context}</span>
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  {thread.needsReply ? <Badge>Reply</Badge> : thread.status && <StatusBadge status={thread.status} />}
                  <span className="text-muted-foreground text-xs">{formatRelative(thread.at)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Sheet open={open !== undefined} onOpenChange={(isOpen) => !isOpen && setOpenId(null)}>
        <SheetContent>
          {open && (
            <>
              <SheetHeader>
                <SheetTitle>{open.counterpart}</SheetTitle>
                <SheetDescription>{open.context}</SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-4 px-4 pb-6">{open.body(() => setOpenId(null))}</div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}

const EMPTY_COPY: Record<Role, string> = {
  participant: "Interview requests and messages from recruiters will show up here.",
  organizer: "Sponsorship interest in your events will show up here.",
  recruiter: "Interview requests you send and judging invitations will show up here.",
  investor: "Your sponsorship conversations with organizers will show up here.",
}

function InterviewSlotPicker({ requestId, slots, onDone }: { requestId: string; slots: string[]; onDone: () => void }) {
  const [slot, setSlot] = useState<string | null>(null)
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium">Pick a time that works</p>
      <div className="flex flex-col gap-2" role="radiogroup" aria-label="Proposed times">
        {slots.map((s) => (
          <button
            key={s}
            role="radio"
            aria-checked={slot === s}
            onClick={() => setSlot(s)}
            className={cn(
              "rounded-lg border px-3 py-2 text-left text-sm transition-colors",
              slot === s ? "border-foreground bg-muted font-medium" : "border-border hover:border-foreground/40"
            )}
          >
            {formatDateTime(s)}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <Button
          disabled={!slot}
          onClick={() => {
            respondToInterview(requestId, slot)
            toast.success(`Interview scheduled for ${formatDateTime(slot!)}.`)
            onDone()
          }}
        >
          Confirm time
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            respondToInterview(requestId, null)
            toast.success("Request declined.")
            onDone()
          }}
        >
          Decline
        </Button>
      </div>
    </div>
  )
}

function buildThreads(role: Role | null, viewerId: string, data: DbData): Thread[] {
  const eventTitle = (id: string) => getEvent(id)?.title ?? "an event"
  const company = (recruiterId: string) => data.recruiterProfiles.find((p) => p.userId === recruiterId)?.companyName
  const threads: Thread[] = []

  if (role === "participant") {
    for (const r of data.interviewRequests.filter((x) => x.participantId === viewerId)) {
      threads.push({
        id: r.id,
        counterpart: `${getUser(r.recruiterId)?.name ?? "A recruiter"}${company(r.recruiterId) ? ` · ${company(r.recruiterId)}` : ""}`,
        context: `Interview request · ${eventTitle(r.eventId)}`,
        at: r.createdAt,
        status: r.status,
        needsReply: r.status === "requested",
        body: (close) => (
          <>
            <p className="text-sm">
              {company(r.recruiterId) ?? "A company"} wants to fast-track you to an interview based on your work at{" "}
              {eventTitle(r.eventId)}.
            </p>
            {r.note && <blockquote className="border-border border-l-2 pl-3 text-sm italic">{r.note}</blockquote>}
            {r.status === "requested" ? (
              <InterviewSlotPicker requestId={r.id} slots={r.slots} onDone={close} />
            ) : (
              <p className="text-muted-foreground text-sm">
                {r.status === "scheduled" && r.scheduledAt ? `Scheduled for ${formatDateTime(r.scheduledAt)}.` : `This request was ${r.status}.`}
              </p>
            )}
          </>
        ),
      })
    }
    const senders = [...new Set(data.messages.filter((m) => m.toUserId === viewerId).map((m) => m.fromUserId))]
    for (const from of senders) {
      const msgs = data.messages
        .filter((m) => m.toUserId === viewerId && m.fromUserId === from)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      const last = msgs[msgs.length - 1]
      threads.push({
        id: `messages-${from}`,
        counterpart: `${getUser(from)?.name ?? "A recruiter"}${company(from) ? ` · ${company(from)}` : ""}`,
        context: last.body.slice(0, 80),
        at: last.createdAt,
        needsReply: msgs.some((m) => !m.read),
        onOpen: () => markMessagesRead(viewerId, from),
        body: () => (
          <ul className="flex flex-col gap-3">
            {msgs.map((m) => (
              <li key={m.id} className="bg-muted rounded-lg p-3 text-sm whitespace-pre-wrap">
                {m.body}
                <span className="text-muted-foreground mt-2 block text-xs">{formatRelative(m.createdAt)}</span>
              </li>
            ))}
          </ul>
        ),
      })
    }
  }

  if (role === "recruiter") {
    for (const r of data.interviewRequests.filter((x) => x.recruiterId === viewerId)) {
      threads.push({
        id: r.id,
        counterpart: getUser(r.participantId)?.name ?? "Candidate",
        context: `Interview request · ${eventTitle(r.eventId)}`,
        at: r.createdAt,
        status: r.status,
        needsReply: false,
        body: (close) => (
          <>
            <p className="text-sm">
              {r.status === "requested" && "Waiting for the candidate to pick one of your proposed times."}
              {r.status === "scheduled" && r.scheduledAt && `Scheduled for ${formatDateTime(r.scheduledAt)}.`}
              {(r.status === "declined" || r.status === "withdrawn") && `This request was ${r.status}.`}
            </p>
            {r.status === "requested" && (
              <Button
                variant="outline"
                className="self-start"
                onClick={() => {
                  withdrawInterview(r.id)
                  toast.success("Request withdrawn.")
                  close()
                }}
              >
                Withdraw request
              </Button>
            )}
          </>
        ),
      })
    }
    for (const j of data.judgeInvitations.filter((x) => x.recruiterId === viewerId)) {
      const event = getEvent(j.eventId)
      const organizer = data.organizerProfiles.find((o) => o.userId === event?.organizerId)
      threads.push({
        id: `judge-${j.eventId}`,
        counterpart: organizer?.orgName ?? "An organizer",
        context: `Judging invitation · ${eventTitle(j.eventId)}`,
        at: j.createdAt,
        status: j.status,
        needsReply: j.status === "pending",
        body: (close) => (
          <>
            <p className="text-sm">
              You're invited to judge {eventTitle(j.eventId)}: score its teams and see their work up close. The organizer
              publishes the results.
            </p>
            {j.status === "pending" && (
              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    respondToJudgeInvite(j.eventId, viewerId, true)
                    toast.success("Invitation accepted — you can score teams now.")
                    close()
                  }}
                >
                  Accept
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    respondToJudgeInvite(j.eventId, viewerId, false)
                    toast.success("Invitation declined.")
                    close()
                  }}
                >
                  Decline
                </Button>
              </div>
            )}
          </>
        ),
      })
    }
  }

  if (role === "organizer" || role === "investor") {
    const ownEventIds = new Set(data.events.filter((e) => e.organizerId === viewerId).map((e) => e.id))
    for (const i of data.investments.filter((x) => (role === "organizer" ? ownEventIds.has(x.eventId) : x.investorId === viewerId))) {
      const firm = data.investorProfiles.find((p) => p.userId === i.investorId)?.firmName ?? "A sponsor"
      const org = data.organizerProfiles.find((o) => o.userId === getEvent(i.eventId)?.organizerId)?.orgName ?? "The organizer"
      threads.push({
        id: i.id,
        counterpart: role === "organizer" ? firm : org,
        context: `${i.tier} sponsorship · ${eventTitle(i.eventId)}`,
        at: i.createdAt,
        status: i.status,
        needsReply: role === "organizer" && i.status === "interested",
        body: (close) => (
          <>
            <p className="text-sm">
              {role === "organizer"
                ? `${firm} is interested in the ${i.tier} tier (${formatINR(i.amountMock)}) for ${eventTitle(i.eventId)}.`
                : `You expressed interest in the ${i.tier} tier (${formatINR(i.amountMock)}) for ${eventTitle(i.eventId)}.`}
            </p>
            {role === "organizer" && i.status === "interested" && (
              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    const { firstSponsor } = confirmSponsorship(i.id)
                    if (firstSponsor) celebrate()
                    toast.success(firstSponsor ? "Your first sponsor is confirmed!" : "Sponsor confirmed.")
                    close()
                  }}
                >
                  Accept
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    declineSponsorship(i.id)
                    toast.success("Interest declined.")
                    close()
                  }}
                >
                  Decline
                </Button>
              </div>
            )}
          </>
        ),
      })
    }
  }

  return threads
}
