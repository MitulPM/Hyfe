import { useEffect, useState } from "react"
import { AlertTriangle, Check, Circle, MessageSquare } from "lucide-react"
import { Link, useLocation, useParams } from "react-router"
import { toast } from "sonner"
import { cn } from "cn"
import { ConfirmDialog } from "@/components/app/ConfirmDialog"
import { EmptyState } from "@/components/app/EmptyState"
import { Milestones, type Milestone } from "@/components/app/Milestones"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { StatBlock } from "@/components/app/StatBlock"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Composer } from "@/components/inbox/Composer"
import { RequestCard } from "@/components/inbox/RequestCard"
import { PostEventReport } from "@/components/report/PostEventReport"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { completeSponsorship, expressInterest, getOrCreateConversation, markConversationRead, withdrawInterest } from "@/lib/db/actions"
import { useData, type DbData } from "@/lib/db/store"
import { formatDate, formatDateTime, formatINR, formatRelative } from "@/lib/format"
import { messagesOf } from "@/lib/inbox"
import type { Event, Investment } from "@/lib/mock-data"
import { useViewer } from "@/lib/viewer"

// When each spend-plan milestone happens, in event terms (matches refreshStatuses).
const MILESTONE_WHEN = ["Once registration opens", "Before kickoff", "When results are published"]

// The sponsorship room (p6-01 … p6-10, Product Plan v2): one page per event an
// investor engages with, from browsing packages to the impact report — with the
// organizer conversation, spend tracking and a dated activity timeline in place.
export function InvestorSponsorshipRoom() {
  const { eventId = "" } = useParams()
  const { userId: investorId } = useViewer()
  const data = useData()
  const { hash } = useLocation()
  const event = data.events.find((e) => e.id === eventId)

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" })
  }, [hash])

  if (!event)
    return (
      <EmptyState
        title="Event not found"
        description="It may have been removed, or the link is wrong."
        action={
          <Button asChild>
            <Link to="/investor/sponsorships">Your sponsorships</Link>
          </Button>
        }
      />
    )
  const investment = data.investments.find((i) => i.investorId === investorId && i.eventId === event.id)
  const organizer = data.organizerProfiles.find((o) => o.userId === event.organizerId)
  const confirmed = investment?.status === "confirmed"
  const spendDone = confirmed && investment.expenseLedger.length > 0 && investment.expenseLedger.every((e) => e.milestoneReached)
  const closedOut = investment?.status === "declined" || investment?.status === "withdrawn"

  const steps: Milestone[] = [
    { key: "exploring", label: "Exploring", state: investment ? "done" : "current" },
    { key: "interest", label: "Interest sent", state: !investment ? "upcoming" : investment.status === "interested" ? "current" : "done" },
    { key: "confirmed", label: "Confirmed", state: confirmed ? "done" : closedOut ? "n/a" : "upcoming" },
    { key: "spending", label: "Spending", state: !confirmed ? (closedOut ? "n/a" : "upcoming") : spendDone ? "done" : "current" },
    { key: "report", label: "Report", state: !confirmed ? (closedOut ? "n/a" : "upcoming") : investment.completedAt ? "done" : event.status === "past" ? "current" : "upcoming" },
  ]

  return (
    <div className="flex max-w-4xl flex-col gap-12">
      <div className="flex flex-col gap-5">
        <PageHeader
          title={event.title}
          back={{ to: "/investor/sponsorships", label: "Sponsorships" }}
          documentTitle={`Sponsorship · ${event.title}`}
          description={
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <StatusBadge status={event.status} />
              {event.city} · tier {event.cityTier} · {formatDate(event.dates.start)} · by {organizer?.orgName ?? "the organizer"}
              <Link to={`/events/${event.id}`} className="underline-offset-4 hover:underline">
                Event page
              </Link>
            </span>
          }
        />
        <Milestones steps={steps} label="Sponsorship progress" />
        <StatusLine event={event} investment={investment} />
      </div>

      <section id="packages" className="flex scroll-mt-24 flex-col gap-6">
        <h2 className="text-xl font-semibold tracking-tight">Packages</h2>
        <Packages data={data} event={event} investment={investment} investorId={investorId} />
      </section>

      <section id="conversation" className="flex scroll-mt-24 flex-col gap-4">
        <h2 className="text-xl font-semibold tracking-tight">Conversation</h2>
        <Conversation data={data} event={event} investorId={investorId} />
      </section>

      {confirmed && (
        <section id="spend" className="flex scroll-mt-24 flex-col gap-6">
          <h2 className="text-xl font-semibold tracking-tight">Spending</h2>
          <Spend event={event} investment={investment} />
        </section>
      )}

      {confirmed && (
        <section id="report" className="flex scroll-mt-24 flex-col gap-6">
          <h2 className="text-xl font-semibold tracking-tight">Impact report</h2>
          <PostEventReport eventId={event.id} sponsorView investmentId={investment.id} />
        </section>
      )}

      {investment && (
        <Section title="Activity">
          <Timeline data={data} event={event} investment={investment} />
        </Section>
      )}
    </div>
  )
}

function StatusLine({ event, investment }: { event: Event; investment?: Investment }) {
  const [withdrawing, setWithdrawing] = useState(false)
  if (!investment) return <p className="text-muted-foreground text-sm">You haven't expressed interest yet. Compare the packages below.</p>
  const text = {
    interested: `You've asked for ${investment.tier}. The organizer will accept or decline — you can still switch packages.`,
    confirmed: investment.completedAt
      ? `Completed ${formatDate(investment.completedAt)}. Thanks for backing ${event.title}.`
      : event.status === "past"
        ? `The event is over and the report is ready. Mark the sponsorship completed when you're done with it.`
        : `You're confirmed at ${investment.tier}. Spending is released as the event reaches each milestone.`,
    declined: `The organizer declined your ${investment.tier} interest. You can ask again for another package.`,
    withdrawn: `You withdrew your ${investment.tier} interest. You can ask again any time.`,
  }[investment.status]
  return (
    <div className="border-border flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4 text-sm">
      <span className="flex items-center gap-2">
        <StatusBadge status={investment.completedAt ? "completed" : investment.status} />
        {text}
      </span>
      {investment.status === "interested" && (
        <Button size="sm" variant="outline" onClick={() => setWithdrawing(true)}>
          Withdraw interest
        </Button>
      )}
      {investment.status === "confirmed" && event.status === "past" && !investment.completedAt && (
        <Button
          size="sm"
          onClick={() => {
            const result = completeSponsorship(investment.id)
            if (result.ok) toast.success("Marked completed.")
            else toast.error(result.reason)
          }}
        >
          Mark completed
        </Button>
      )}
      <ConfirmDialog
        open={withdrawing}
        onOpenChange={setWithdrawing}
        title="Withdraw your interest?"
        description="The organizer is told, and nothing is committed. You can express interest again later."
        confirmLabel="Withdraw"
        destructive
        onConfirm={() => {
          withdrawInterest(investment.id)
          toast.success("Interest withdrawn.")
        }}
      />
    </div>
  )
}

function Packages({ data, event, investment, investorId }: { data: DbData; event: Event; investment?: Investment; investorId: string }) {
  const registered = event.registeredParticipantIds.length
  const fromSmallCities = event.registeredParticipantIds.filter((uid) => (data.users.find((u) => u.id === uid)?.cityTier ?? 1) >= 3).length
  const skillCounts = new Map<string, number>()
  event.registeredParticipantIds.forEach((uid) =>
    data.participantProfiles.find((p) => p.userId === uid)?.skills.forEach((s) => skillCounts.set(s, (skillCounts.get(s) ?? 0) + 1))
  )
  const topSkills = [...skillCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4)
  const organizer = data.organizerProfiles.find((o) => o.userId === event.organizerId)
  const organizerEvents = data.events.filter((e) => e.organizerId === event.organizerId)
  const pastEvents = organizerEvents.filter((e) => e.status === "past")
  const pastBuilders = pastEvents.reduce((n, e) => n + e.registeredParticipantIds.length, 0)
  const tiers = [...event.sponsorshipTiers].sort((a, b) => a.price - b.price)
  const sponsorable = !event.sponsorshipsHidden && (event.status === "upcoming" || event.status === "registration-open" || event.status === "registration-closed")
  const active = investment && (investment.status === "interested" || investment.status === "confirmed") ? investment : undefined

  function choose(tier: (typeof tiers)[number]) {
    const result = expressInterest(investorId, event.id, tier)
    if (result.ok) toast.success(`Interest sent for ${tier.name} — the organizer will reply in your conversation.`)
    else toast.error(result.reason)
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatBlock label="Builders registered" value={registered} hint={`capacity ${event.capacity}`} />
        <StatBlock label="From tier-3+ cities" value={registered ? `${Math.round((fromSmallCities / registered) * 100)}%` : "—"} hint={`${fromSmallCities} builders`} />
        <StatBlock
          label="Organizer's track record"
          value={<span className="text-lg">{organizer?.orgName ?? "—"}</span>}
          hint={
            pastEvents.length
              ? `${pastEvents.length} past event${pastEvents.length === 1 ? "" : "s"} · ${pastBuilders} builders registered`
              : `${organizerEvents.length} event${organizerEvents.length === 1 ? "" : "s"} on Hyfe${organizer?.isFirstTimeOrganizer ? " · first-time organizer" : ""}`
          }
        />
      </div>
      {topSkills.length > 0 && <p className="text-muted-foreground text-sm">Skills in the room: {topSkills.map(([s, n]) => `${s} (${n})`).join(" · ")}</p>}
      {event.sponsorNeeds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">They're looking for:</span>
          {event.sponsorNeeds.map((n) => (
            <Badge key={n} variant="outline">
              {n}
            </Badge>
          ))}
        </div>
      )}
      {!sponsorable && <p className="text-muted-foreground text-sm">New sponsorships are closed for this event.</p>}
      <ul className="grid gap-3 md:grid-cols-3">
        {tiers.map((tier, index) => {
          // One recommended package gets the primary button: the middle of the ladder.
          const recommended = !active && index === Math.floor((tiers.length - 1) / 2)
          const isThisTier = active?.tier === tier.name
          const taken = data.investments.filter((i) => i.eventId === event.id && i.tier === tier.name && i.status === "confirmed").length
          const full = tier.slots !== undefined && taken >= tier.slots && !isThisTier
          const locked = active?.status === "confirmed"
          return (
            <li key={tier.id} className={cn("flex flex-col gap-3 rounded-xl border p-5", isThisTier ? "border-primary bg-primary/5" : "border-border")}>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-semibold">
                  {tier.name}
                  {recommended && <span className="bg-primary text-primary-foreground rounded px-1.5 text-[11px] font-semibold">Recommended</span>}
                </span>
                {tier.slots !== undefined && (
                  <span className="text-muted-foreground text-xs">
                    {Math.max(0, tier.slots - taken)} of {tier.slots} left
                  </span>
                )}
              </div>
              <div>
                <span className="text-3xl font-semibold tracking-tight">{formatINR(tier.price)}</span>
                {registered > 0 && <span className="text-muted-foreground block text-xs">{formatINR(Math.round(tier.price / registered))} per registered builder</span>}
              </div>
              <ul className="flex flex-1 flex-col gap-1.5 text-sm">
                {tier.perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 shrink-0" /> {perk}
                  </li>
                ))}
              </ul>
              {isThisTier ? (
                <StatusBadge status={active!.status} />
              ) : (
                <div className="flex flex-col gap-1">
                  <Button variant={recommended ? "default" : "outline"} disabled={full || locked || !sponsorable} onClick={() => choose(tier)}>
                    {active?.status === "interested" ? `Switch to ${tier.name}` : "Express interest"}
                  </Button>
                  {(full || locked || !sponsorable) && (
                    <p className="text-muted-foreground text-xs">
                      {locked ? `You're already confirmed at ${active!.tier}.` : full ? "All slots in this package are taken." : "Sponsorships are closed."}
                    </p>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function Conversation({ data, event, investorId }: { data: DbData; event: Event; investorId: string }) {
  const conv = data.conversations.find(
    (c) => c.kind === "direct" && c.context?.kind === "sponsorship" && c.context.id === event.id && c.participantIds.includes(investorId)
  )
  const messages = conv ? messagesOf(data, conv.id) : []
  useEffect(() => {
    if (conv) markConversationRead(conv.id, investorId)
  }, [conv, investorId, messages.length])

  if (!conv)
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">Questions about the audience or the packages? Ask the organizer directly.</p>
        <Button variant="outline" onClick={() => getOrCreateConversation(investorId, event.organizerId, { kind: "sponsorship", id: event.id })}>
          <MessageSquare /> Start a conversation
        </Button>
      </div>
    )
  return (
    <div className="border-border flex flex-col rounded-lg border">
      <ol className="flex max-h-96 flex-col gap-2 overflow-y-auto p-3" role="log" aria-label="Messages with the organizer">
        {messages.length === 0 && <li className="text-muted-foreground text-sm">No messages yet.</li>}
        {messages.map((m) => {
          const mine = m.authorId === investorId
          return (
            <li key={m.id} className={cn("flex flex-col gap-1", mine ? "items-end" : "items-start")}>
              {m.body && <p className={cn("max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap", mine ? "bg-foreground text-background" : "bg-muted")}>{m.body}</p>}
              {m.request && <RequestCard kind={m.request.kind} id={m.request.id} viewerId={investorId} />}
              <span className="text-muted-foreground px-1 text-[11px]">{formatRelative(m.createdAt)}</span>
            </li>
          )
        })}
      </ol>
      <Composer conversationId={conv.id} viewerId={investorId} />
    </div>
  )
}

function Spend({ event, investment }: { event: Event; investment: Investment }) {
  const spent = investment.expenseLedger.filter((e) => e.milestoneReached).reduce((n, e) => n + e.amountMock, 0)
  const reached = investment.expenseLedger.filter((e) => e.milestoneReached).length
  const next = investment.expenseLedger.find((e) => !e.milestoneReached)
  return (
    <div className="flex flex-col gap-6">
      {/* Load-bearing disclosure (Decision Log): don't remove or soften it. */}
      <div className="border-warning/50 bg-warning/10 flex items-start gap-3 rounded-xl border p-4">
        <AlertTriangle className="text-warning mt-0.5 size-4 shrink-0" />
        <p className="text-sm">
          This is a designed transparency concept, not an audited or verified guarantee of fund usage. Real fraud prevention would require escrow, audited
          disbursement, and KYC — infrastructure this project does not build. Treat the ledger below as illustrative only.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <StatBlock label="Released" value={formatINR(spent)} hint={`of ${formatINR(investment.amountMock)} committed`} />
        <StatBlock label="Milestones reached" value={`${reached} of ${investment.expenseLedger.length}`} />
        <StatBlock label="Next" value={<span className="text-lg">{next?.label ?? "All done"}</span>} hint={`Event ${formatDate(event.dates.start)}`} />
      </div>
      <Progress value={(spent / Math.max(1, investment.amountMock)) * 100} className="h-2" aria-label="Share of the sponsorship released" />
      <ol className="flex flex-col">
        {investment.expenseLedger.map((entry, i) => (
          <li key={entry.label} className={cn("flex items-start gap-3 border-l-2 py-3 pl-4", entry.milestoneReached ? "border-foreground" : "border-border")}>
            {entry.milestoneReached ? (
              <span className="bg-foreground text-background mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full" role="img" aria-label="Reached">
                <Check className="size-3" />
              </span>
            ) : (
              <Circle className="text-muted-foreground mt-0.5 size-5 shrink-0" role="img" aria-label="Not yet" />
            )}
            <span className="flex flex-1 flex-col gap-0.5">
              <span className={cn("text-sm font-medium", !entry.milestoneReached && "text-muted-foreground")}>{entry.label}</span>
              <span className="text-muted-foreground text-xs">{entry.reachedAt ? `Released ${formatDate(entry.reachedAt)}` : (MILESTONE_WHEN[i] ?? "")}</span>
            </span>
            <span className={cn("text-sm", !entry.milestoneReached && "text-muted-foreground")}>{formatINR(entry.amountMock)}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

// Material changes only (p6-08): interest, the organizer's decisions, money
// released, completion — each with its date.
function Timeline({ data, event, investment }: { data: DbData; event: Event; investment: Investment }) {
  const firm = data.investorProfiles.find((p) => p.userId === investment.investorId)?.firmName ?? "You"
  const label = (state: string, by: string) => {
    const who = by === investment.investorId ? "You" : by === event.organizerId ? "The organizer" : "Someone"
    if (state === "interested") return `${who} expressed interest`
    if (state.startsWith("switched to")) return `${who} ${state}`
    if (state === "confirmed") return `${who} confirmed the sponsorship`
    if (state === "declined") return `${who} declined the interest`
    if (state === "withdrawn") return `${who} withdrew the interest`
    if (state === "completed") return `${who} marked it completed`
    return `${who}: ${state}`
  }
  const items = [
    ...investment.history.map((h) => ({ at: h.at, text: label(h.state, h.by) })),
    ...investment.expenseLedger.filter((e) => e.reachedAt).map((e) => ({ at: e.reachedAt!, text: `${e.label} released — ${formatINR(e.amountMock)}` })),
  ].sort((a, b) => b.at.localeCompare(a.at))
  return (
    <ol className="flex flex-col" aria-label={`${firm}'s activity`}>
      {items.map((item) => (
        <li key={`${item.at}-${item.text}`} className="border-border flex flex-wrap justify-between gap-3 border-l-2 py-2 pl-4 text-sm">
          <span>{item.text}</span>
          <span className="text-muted-foreground">{formatDateTime(item.at)}</span>
        </li>
      ))}
    </ol>
  )
}
