import { MessageButton } from "@/components/app/MessageButton"
import { Check } from "lucide-react"
import { Link, useParams } from "react-router"
import { toast } from "sonner"
import { cn } from "cn"
import { EmptyState } from "@/components/app/EmptyState"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { StatBlock } from "@/components/app/StatBlock"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { expressInterest } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import { formatDate, formatINR } from "@/lib/format"
import { getEvent } from "@/lib/mock-data"
import { useViewer } from "@/lib/viewer"

// See docs/Page Specs - Investor.md ("Sponsorship tier / package detail") and
// openspec/specs/investor/sponsorship-tier-detail. What each package buys, next to
// who it reaches (derived from registrations) and who's running the event — so the
// price is a decision, not a guess.
export function InvestorSponsorshipTierDetail() {
  const { id: eventId } = useParams()
  const { userId: investorId } = useViewer()
  const { investments, users, participantProfiles, organizerProfiles, events } = useData()
  const event = eventId ? getEvent(eventId) : undefined

  if (!event) return <EmptyState title="Event not found" />

  const existing = investments.find((i) => i.investorId === investorId && i.eventId === event.id)
  const registered = event.registeredParticipantIds.length
  const fromSmallCities = event.registeredParticipantIds.filter((uid) => (users.find((u) => u.id === uid)?.cityTier ?? 1) >= 3).length
  const skillCounts = new Map<string, number>()
  event.registeredParticipantIds.forEach((uid) =>
    participantProfiles.find((p) => p.userId === uid)?.skills.forEach((s) => skillCounts.set(s, (skillCounts.get(s) ?? 0) + 1))
  )
  const topSkills = [...skillCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4)
  const organizer = organizerProfiles.find((o) => o.userId === event.organizerId)
  const organizerEvents = events.filter((e) => e.organizerId === event.organizerId)
  const tiers = [...event.sponsorshipTiers].sort((a, b) => a.price - b.price)
  const sponsorable = event.status === "upcoming" || event.status === "registration-open" || event.status === "registration-closed"

  function choose(tier: (typeof tiers)[number]) {
    const result = expressInterest(investorId, event!.id, tier)
    if (result.ok) toast.success(`Interest sent for ${tier.name} — the organizer will reply in your inbox.`)
    else toast.error(result.reason)
  }

  return (
    <div className="flex max-w-4xl flex-col gap-10">
      <PageHeader
        title={`Sponsor ${event.title}`}
        back={{ to: `/events/${event.id}`, label: "Event page" }}
        description={`${event.city} · tier ${event.cityTier} · ${formatDate(event.dates.start)}`}
        documentTitle={`Packages · ${event.title}`}
        actions={<MessageButton from={investorId} to={event.organizerId} context={{ kind: "sponsorship", id: event.id }} label="Ask the organizer" />}
      />

      {existing && (
        <div className="border-border flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-sm">
          <span className="flex items-center gap-2">
            <StatusBadge status={existing.status} />
            {existing.status === "interested" && `You've asked for ${existing.tier}. The organizer will accept or decline — you can still switch packages.`}
            {existing.status === "confirmed" && `You're confirmed at ${existing.tier}. Track how the money is spent as the event progresses.`}
            {existing.status === "declined" && `The organizer declined your ${existing.tier} interest. You can ask again for another package.`}
            {existing.status === "withdrawn" && `You withdrew your ${existing.tier} interest. You can ask again any time.`}
          </span>
          {existing.status === "confirmed" ? (
            <Button size="sm" asChild>
              <Link to={`/investor/investments/${existing.id}`}>Track spending</Link>
            </Button>
          ) : (
            <Link to="/investor/portfolio" className="font-medium underline-offset-4 hover:underline">
              Portfolio →
            </Link>
          )}
        </div>
      )}

      <Section title="Who you reach">
        <div className="grid gap-3 sm:grid-cols-3">
          <StatBlock label="Builders registered" value={registered} hint={`capacity ${event.capacity}`} />
          <StatBlock label="From tier-3+ cities" value={registered ? `${Math.round((fromSmallCities / registered) * 100)}%` : "—"} hint={`${fromSmallCities} builders`} />
          <StatBlock
            label="Organizer"
            value={<span className="text-lg">{organizer?.orgName ?? "—"}</span>}
            hint={`${organizerEvents.length} event${organizerEvents.length === 1 ? "" : "s"} on Hyfe${organizer?.isFirstTimeOrganizer ? " · first-time organizer" : ""}`}
          />
        </div>
        {topSkills.length > 0 && (
          <p className="text-muted-foreground text-sm">Skills in the room: {topSkills.map(([s, n]) => `${s} (${n})`).join(" · ")}</p>
        )}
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
      </Section>

      <Section title="Packages">
        {!sponsorable && <p className="text-muted-foreground text-sm">This event is already underway, so new sponsorships are closed.</p>}
        <ul className="grid gap-3 md:grid-cols-3">
          {tiers.map((tier, index) => {
            // One recommended package gets the primary button (one primary action per
            // view): the middle of the price ladder, unless the investor already chose.
            const recommended = !existing && index === Math.floor((tiers.length - 1) / 2)
            const isThisTier = existing?.tier === tier.name && existing.status !== "declined"
            const taken = investments.filter((i) => i.eventId === event.id && i.tier === tier.name && i.status === "confirmed").length
            const full = tier.slots !== undefined && taken >= tier.slots && !isThisTier
            const locked = existing?.status === "confirmed"
            return (
              <li
                key={tier.id}
                className={cn("flex flex-col gap-3 rounded-xl border p-5", isThisTier ? "border-primary bg-primary/5" : "border-border")}
              >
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
                  <StatusBadge status={existing!.status} />
                ) : (
                  <div className="flex flex-col gap-1">
                    <Button
                      variant={recommended ? "default" : "outline"}
                      disabled={full || locked || !sponsorable}
                      onClick={() => choose(tier)}
                    >
                      {existing?.status === "interested" ? `Switch to ${tier.name}` : "Express interest"}
                    </Button>
                    {(full || locked || !sponsorable) && (
                      <p className="text-muted-foreground text-xs">
                        {locked
                          ? `You're already confirmed at ${existing!.tier}.`
                          : full
                            ? "All slots in this package are taken."
                            : "This event is underway — sponsorships are closed."}
                      </p>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </Section>
    </div>
  )
}
