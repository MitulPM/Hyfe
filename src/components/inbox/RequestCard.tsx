import { radioGroupKeys } from "@/lib/a11y"
import { useState, type ReactNode } from "react"
import { Link } from "react-router"
import { toast } from "sonner"
import { cn } from "cn"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Button } from "@/components/ui/button"
import {
  acceptInvite,
  confirmSponsorship,
  declineInvite,
  declineSponsorship,
  respondToInterview,
  respondToJudgeInvite,
  withdrawInterest,
  withdrawInterview,
} from "@/lib/db/actions"
import { useData, type DbData } from "@/lib/db/store"
import { celebrate } from "@/lib/celebrate"
import { formatDateTime, formatINR, formatRelative } from "@/lib/format"
import { inviteState } from "@/lib/inbox"
import type { RequestKind, RequestTransition } from "@/lib/mock-data/types"

// A request rendered inside its thread (p1-07 … p1-10). The card always reads the
// live record, so an old card shows the request's current state, and only the
// person it's waiting on gets the buttons.
export function RequestCard({ kind, id, viewerId }: { kind: RequestKind; id: string; viewerId: string }) {
  const data = useData()
  switch (kind) {
    case "interview":
      return <InterviewCard data={data} id={id} viewerId={viewerId} />
    case "sponsorship":
      return <SponsorshipCard data={data} id={id} viewerId={viewerId} />
    case "team-invite":
      return <TeamInviteCard data={data} id={id} viewerId={viewerId} />
    case "judge-invite":
      return <JudgeInviteCard data={data} id={id} viewerId={viewerId} />
  }
}

interface CardProps {
  data: DbData
  id: string
  viewerId: string
}

const firstName = (data: DbData, userId: string) => data.users.find((u) => u.id === userId)?.name.split(" ")[0] ?? "They"
const eventTitle = (data: DbData, eventId: string) => data.events.find((e) => e.id === eventId)?.title ?? "an event"

function Shell({ title, status, children, history }: { title: string; status: string; children: ReactNode; history?: RequestTransition[] }) {
  return (
    <div className="border-border bg-background flex w-full max-w-md flex-col gap-3 rounded-lg border p-4" data-testid="request-card">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{title}</span>
        <StatusBadge status={status} />
      </div>
      {children}
      {history && history.length > 1 && (
        <ol className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 text-xs" aria-label="History">
          {history.map((h) => (
            <li key={`${h.state}-${h.at}`}>
              {h.state.charAt(0).toUpperCase() + h.state.slice(1)} {formatRelative(h.at)}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

const Missing = () => <p className="text-muted-foreground text-sm italic">This request is no longer available.</p>

function InterviewCard({ data, id, viewerId }: CardProps) {
  const r = data.interviewRequests.find((x) => x.id === id)
  const [slot, setSlot] = useState<string | null>(null)
  if (!r) return <Missing />
  const company = data.recruiterProfiles.find((p) => p.userId === r.recruiterId)?.companyName ?? "A company"
  const isCandidate = viewerId === r.participantId

  return (
    <Shell title="Interview request" status={r.status} history={r.history}>
      <p className="text-sm">
        {isCandidate ? `${company} wants to fast-track you to an interview` : `You asked ${firstName(data, r.participantId)} for an interview`}, based on
        their work at {eventTitle(data, r.eventId)}.
      </p>
      {r.status === "requested" && isCandidate && (
        <>
          <div className="flex flex-col gap-2" role="radiogroup" aria-label="Proposed times" onKeyDown={radioGroupKeys}>
            {r.slots.map((s) => (
              <button
                key={s}
                role="radio"
                aria-checked={slot === s}
                onClick={() => setSlot(s)}
                className={cn(
                  "rounded-md border px-3 py-2 text-left text-sm transition-colors",
                  slot === s ? "border-foreground bg-muted font-medium" : "border-border hover:border-foreground/40"
                )}
              >
                {formatDateTime(s)}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              disabled={!slot}
              onClick={() => {
                respondToInterview(r.id, slot)
                toast.success(`Interview scheduled for ${formatDateTime(slot!)}.`)
              }}
            >
              Confirm time
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                respondToInterview(r.id, null)
                toast.success("Request declined.")
              }}
            >
              Decline
            </Button>
          </div>
        </>
      )}
      {r.status === "requested" && !isCandidate && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-muted-foreground text-sm">Waiting for {firstName(data, r.participantId)} to pick one of your {r.slots.length} times.</p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              withdrawInterview(r.id)
              toast.success("Request withdrawn.")
            }}
          >
            Withdraw
          </Button>
        </div>
      )}
      {r.status === "scheduled" && r.scheduledAt && <p className="text-sm font-medium">Scheduled for {formatDateTime(r.scheduledAt)}</p>}
    </Shell>
  )
}

function SponsorshipCard({ data, id, viewerId }: CardProps) {
  const i = data.investments.find((x) => x.id === id)
  if (!i) return <Missing />
  const event = data.events.find((e) => e.id === i.eventId)
  const firm = data.investorProfiles.find((p) => p.userId === i.investorId)?.firmName ?? "A sponsor"
  const isOrganizer = viewerId === event?.organizerId
  const isInvestor = viewerId === i.investorId

  return (
    <Shell title="Sponsorship interest" status={i.status} history={i.history}>
      <p className="text-sm">
        {isOrganizer ? firm : "You"} {isOrganizer ? "wants" : "want"} to back {event?.title ?? "this event"} at the{" "}
        <span className="font-medium">{i.tier}</span> tier ({formatINR(i.amountMock)}).
      </p>
      {i.status === "interested" && isOrganizer && (
        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={() => {
              const { firstSponsor } = confirmSponsorship(i.id)
              if (firstSponsor) celebrate()
              toast.success(firstSponsor ? "Your first sponsor is confirmed!" : "Sponsor confirmed.")
            }}
          >
            Accept
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              declineSponsorship(i.id)
              toast.success("Interest declined.")
            }}
          >
            Decline
          </Button>
        </div>
      )}
      {i.status === "interested" && isInvestor && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-muted-foreground text-sm">Waiting on the organizer.</p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              withdrawInterest(i.id)
              toast.success("Interest withdrawn.")
            }}
          >
            Withdraw
          </Button>
        </div>
      )}
      {i.status === "confirmed" && isInvestor && (
        <Link to={`/investor/sponsorships/${i.eventId}#spend`} className="text-sm font-medium underline underline-offset-4">
          Track this sponsorship
        </Link>
      )}
      {i.status === "confirmed" && isOrganizer && event && (
        <Link to={`/organizer/events/${event.id}/sponsorships`} className="text-sm font-medium underline underline-offset-4">
          See all sponsors
        </Link>
      )}
    </Shell>
  )
}

function TeamInviteCard({ data, id, viewerId }: CardProps) {
  const inv = data.invites.find((x) => x.id === id)
  if (!inv) return <Missing />
  const state = inviteState(data, inv)
  const isCandidate = viewerId === inv.candidateUserId

  return (
    <Shell title="Team invite" status={state} history={inv.history}>
      <p className="text-sm">
        {isCandidate ? `${firstName(data, inv.senderUserId)} wants` : `You asked ${firstName(data, inv.candidateUserId)}`} to team up for{" "}
        {eventTitle(data, inv.eventId)}.
      </p>
      {state === "pending" && isCandidate && (
        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={() => {
              const result = acceptInvite(inv.id)
              if (result.ok) toast.success("You're on the team!")
              else toast.error(result.reason)
            }}
          >
            Accept
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              declineInvite(inv.id)
              toast.success("Invite declined.")
            }}
          >
            Decline
          </Button>
        </div>
      )}
      {state === "pending" && !isCandidate && <p className="text-muted-foreground text-sm">Waiting for a reply.</p>}
      {state === "expired" && (
        <p className="text-muted-foreground text-sm">This invite can no longer be accepted — the team filled, teams locked, or a team was already found.</p>
      )}
      {state === "accepted" && (
        <Link to={`/participant/events/${inv.eventId}#team`} className="text-sm font-medium underline underline-offset-4">
          Open the team
        </Link>
      )}
    </Shell>
  )
}

function JudgeInviteCard({ data, id, viewerId }: CardProps) {
  const [eventId, recruiterId] = id.split(":")
  const j = data.judgeInvitations.find((x) => x.eventId === eventId && x.recruiterId === recruiterId)
  if (!j) return <Missing />
  const isJudge = viewerId === recruiterId

  return (
    <Shell title="Judging invitation" status={j.status} history={j.history}>
      <p className="text-sm">
        {isJudge ? "You're invited" : `You invited ${firstName(data, recruiterId)}`} to judge {eventTitle(data, eventId)}: score its teams and see
        their work up close.
      </p>
      {j.status === "pending" && isJudge && (
        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={() => {
              respondToJudgeInvite(eventId, recruiterId, true)
              toast.success("Invitation accepted — you can score teams now.")
            }}
          >
            Accept
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              respondToJudgeInvite(eventId, recruiterId, false)
              toast.success("Invitation declined.")
            }}
          >
            Decline
          </Button>
        </div>
      )}
      {j.status === "pending" && !isJudge && <p className="text-muted-foreground text-sm">Waiting for a reply.</p>}
      {j.status === "accepted" && (
        <Link
          to={isJudge ? `/recruiter/judging/${eventId}` : `/organizer/events/${eventId}/judging`}
          className="text-sm font-medium underline underline-offset-4"
        >
          Open judging
        </Link>
      )}
    </Shell>
  )
}
