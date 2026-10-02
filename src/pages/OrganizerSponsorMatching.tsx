import { useState } from "react"
import { HandCoins } from "lucide-react"
import { Link, useParams } from "react-router"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/app/ConfirmDialog"
import { EmptyState } from "@/components/app/EmptyState"
import { Section } from "@/components/app/Section"
import { StatusBadge } from "@/components/app/StatusBadge"
import { InvestorLinkGenerator } from "@/components/organizer/InvestorLinkGenerator"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { celebrate } from "@/lib/celebrate"
import { confirmSponsorship, declineSponsorship } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import { formatINR, formatRelative } from "@/lib/format"
import { focusFit } from "@/lib/matching/focus-fit"
import { getEvent, type Investment } from "@/lib/mock-data"

// See docs/Page Specs - Organizer.md ("Sponsor / investor matching page") and
// openspec/specs/organizer/sponsor-investor-matching. The marketplace half of the
// mechanism: what the organizer needs, what each package buys, who's interested
// (with enough context to decide), and investors whose focus fits the event.
export function OrganizerSponsorMatching() {
  const { id: eventId } = useParams()
  const { investments, investorProfiles, events } = useData()
  const [toDecline, setToDecline] = useState<Investment | null>(null)
  const event = eventId ? getEvent(eventId) : undefined
  if (!event) return <p className="text-muted-foreground">Event not found.</p>

  const forEvent = investments.filter((i) => i.eventId === event.id)
  const interested = forEvent.filter((i) => i.status === "interested")
  const confirmed = forEvent.filter((i) => i.status === "confirmed")
  const declined = forEvent.filter((i) => i.status === "declined")
  const involved = new Set(forEvent.map((i) => i.investorId))
  const suggestions = investorProfiles
    .filter((p) => !involved.has(p.userId) && focusFit(event, p.focusAreas) > 0)
    .slice(0, 4)

  const profileOf = (investorId: string) => investorProfiles.find((p) => p.userId === investorId)
  const pastBacked = (investorId: string) =>
    investments.filter((i) => i.investorId === investorId && i.status === "confirmed" && i.eventId !== event.id).length

  function accept(investment: Investment) {
    const { firstSponsor } = confirmSponsorship(investment.id)
    if (firstSponsor) celebrate()
    toast.success(firstSponsor ? `${event!.title} has its first sponsor!` : "Sponsor confirmed.")
  }

  return (
    <div className="flex flex-col gap-10">
      <Section title="What you're looking for" description="Shown to investors on your sponsorship page. Edit it with the event.">
        <div className="flex flex-wrap gap-2">
          {event.sponsorNeeds.length ? (
            event.sponsorNeeds.map((need) => <Badge key={need}>{need}</Badge>)
          ) : (
            <span className="text-muted-foreground text-sm">No needs listed yet.</span>
          )}
        </div>
      </Section>

      <Section
        title="Packages"
        actions={
          <Link to={`/organizer/events/${event.id}/setup`} className="text-sm font-medium underline-offset-4 hover:underline">
            Edit packages →
          </Link>
        }
      >
        <ul className="grid gap-3 sm:grid-cols-3">
          {event.sponsorshipTiers.map((tier) => {
            const taken = confirmed.filter((i) => i.tier === tier.name).length
            return (
              <li key={tier.id} className="border-border flex flex-col gap-1 rounded-lg border p-4">
                <span className="font-semibold">{tier.name}</span>
                <span className="text-lg font-semibold tracking-tight">{formatINR(tier.price)}</span>
                <span className="text-muted-foreground text-sm">{tier.perks.join(" · ")}</span>
                <span className="mt-1 text-xs">
                  {tier.slots !== undefined ? `${taken} of ${tier.slots} taken` : `${taken} confirmed`}
                </span>
              </li>
            )
          })}
        </ul>
      </Section>

      <Section title={`Waiting on you (${interested.length})`}>
        {interested.length === 0 ? (
          <EmptyState icon={HandCoins} title="No interest to reply to" description="Share your investor link below — or reach out to the investors suggested further down." />
        ) : (
          <ul className="border-border divide-border divide-y rounded-lg border">
            {interested.map((investment) => {
              const firm = profileOf(investment.investorId)
              const backed = pastBacked(investment.investorId)
              return (
                <li key={investment.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                  <span className="flex min-w-0 items-center gap-3">
                    <Avatar className="size-10 rounded-md">
                      <AvatarImage src={firm?.firmLogo} alt="" />
                      <AvatarFallback className="rounded-md">{firm?.firmName.slice(0, 2)}</AvatarFallback>
                    </Avatar>
                    <span className="flex min-w-0 flex-col gap-0.5 text-sm">
                      <Link to={`/company/${investment.investorId}`} className="font-medium hover:underline">
                        {firm?.firmName ?? "Unknown firm"}
                      </Link>
                      <span>
                        {investment.tier} · {formatINR(investment.amountMock)}
                      </span>
                      <span className="text-muted-foreground">
                        Focus: {firm?.focusAreas.join(", ") || "—"} · backed {backed} other event{backed === 1 ? "" : "s"} · {formatRelative(investment.createdAt)}
                      </span>
                    </span>
                  </span>
                  <span className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => accept(investment)}>
                      Accept
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setToDecline(investment)}>
                      Decline
                    </Button>
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </Section>

      {confirmed.length > 0 && (
        <Section
          title={`Confirmed sponsors (${confirmed.length})`}
          actions={
            event.status === "past" ? (
              <Link to={`/events/${event.id}/report`} target="_blank" rel="noreferrer" className="text-sm font-medium underline-offset-4 hover:underline">
                Sponsor report →
              </Link>
            ) : (
              <span className="text-muted-foreground text-xs">The sponsor report unlocks after the event</span>
            )
          }
        >
          <ul className="flex flex-wrap gap-3">
            {confirmed.map((investment) => {
              const firm = profileOf(investment.investorId)
              return (
                <li key={investment.id} className="border-border flex items-center gap-3 rounded-lg border p-3 pr-4">
                  <img src={firm?.firmLogo} alt="" className="bg-muted size-9 rounded-md" />
                  <span className="flex flex-col text-sm">
                    <span className="font-medium">{firm?.firmName}</span>
                    <span className="text-muted-foreground text-xs">{investment.tier}</span>
                  </span>
                </li>
              )
            })}
          </ul>
        </Section>
      )}

      <InvestorLinkGenerator eventId={event.id} />

      {suggestions.length > 0 && (
        <Section title="Investors who back events like this" description="Their focus areas match your theme. Send them your investor link.">
          <ul className="border-border divide-border divide-y rounded-lg border">
            {suggestions.map((p) => (
              <li key={p.userId} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
                <Link to={`/company/${p.userId}`} className="font-medium hover:underline">
                  {p.firmName}
                </Link>
                <span className="text-muted-foreground">
                  {p.focusAreas.join(", ")} · backed {events.filter((e) => investments.some((i) => i.eventId === e.id && i.investorId === p.userId && i.status === "confirmed")).length} events
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {declined.length > 0 && (
        <Section title="Declined">
          <ul className="flex flex-col gap-1 text-sm">
            {declined.map((i) => (
              <li key={i.id} className="flex items-center gap-2">
                {profileOf(i.investorId)?.firmName} · {i.tier} <StatusBadge status="declined" />
              </li>
            ))}
          </ul>
        </Section>
      )}

      <ConfirmDialog
        open={toDecline !== null}
        onOpenChange={(o) => !o && setToDecline(null)}
        title={`Decline ${profileOf(toDecline?.investorId ?? "")?.firmName ?? "this"} interest?`}
        description="They'll be told, and can express interest again in another package."
        confirmLabel="Decline"
        destructive
        onConfirm={() => {
          if (toDecline) declineSponsorship(toDecline.id)
          toast.success("Interest declined — they've been notified.")
        }}
      />
    </div>
  )
}
