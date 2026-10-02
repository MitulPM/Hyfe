import { CalendarDays, MapPin, Trophy } from "lucide-react"
import { CoverImage } from "@/components/app/CoverImage"
import { Section } from "@/components/app/Section"
import { StatBlock } from "@/components/app/StatBlock"
import { formatDate, formatDateTime, formatINR } from "@/lib/format"
import type { formToEventFields } from "./EventForm"

type Draft = ReturnType<typeof formToEventFields>

// What the public event page will look like, from the wizard's unsaved values
// (p3-09). It mirrors EventDetail's layout for a visitor before anyone registers.
export function EventPreview({ draft, orgName }: { draft: Draft; orgName?: string }) {
  const timeline = [
    { label: "Registration opens", at: draft.dates.regOpen },
    { label: "Registration closes", at: draft.dates.regDeadline },
    { label: "Kickoff", at: draft.dates.start },
    { label: "Ends", at: draft.dates.end },
  ]
  return (
    <div className="border-border flex flex-col gap-8 rounded-xl border p-4 sm:p-6" aria-label="Public page preview">
      <div className="flex flex-col gap-4">
        <CoverImage src={draft.coverImage} className="bg-muted h-40 w-full rounded-lg object-cover" />
        <div className="flex flex-col gap-2">
          <p className="text-2xl font-semibold tracking-tight">{draft.title || "Untitled event"}</p>
          <p className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" /> {draft.mode === "online" ? "Online" : `${draft.city || "City"} · ${draft.mode}`}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5" /> {formatDate(draft.dates.start)} – {formatDate(draft.dates.end)}
            </span>
            {draft.isUnderservedRegion && <span>Tier-{draft.cityTier} city</span>}
          </p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <StatBlock label="Registered" value={`0 / ${draft.capacity || 0}`} hint={`${draft.capacity || 0} seats left`} />
        <StatBlock label="Team size" value={`${draft.teamSize.min}–${draft.teamSize.max}`} />
        <StatBlock label="Theme" value={<span className="text-lg">{draft.theme || "—"}</span>} />
      </div>
      <Section title="About">
        <p className="text-sm leading-relaxed">{draft.description || "No description yet."}</p>
        {orgName && <p className="text-muted-foreground text-sm">Organized by {orgName}</p>}
      </Section>
      <Section title="Rules & prizes">
        <p className="text-muted-foreground text-sm">{draft.rules}</p>
        <ul className="flex flex-col gap-1.5 text-sm">
          {draft.prizes.map((prize) => (
            <li key={prize} className="flex items-center gap-2">
              <Trophy className="text-muted-foreground size-4" /> {prize}
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Timeline">
        <ol className="flex flex-col">
          {timeline.map((step) => (
            <li key={step.label} className="border-border flex items-center gap-3 border-l-2 py-2 pl-4 text-sm">
              <span className="font-medium">{step.label}</span>
              <span className="text-muted-foreground ml-auto">{formatDateTime(step.at)}</span>
            </li>
          ))}
        </ol>
      </Section>
      {draft.sponsorshipTiers.length > 0 && (
        <Section title="Sponsorship packages" description="What investors see when they open your sponsor link.">
          <ul className="grid gap-2 sm:grid-cols-3">
            {draft.sponsorshipTiers.map((t) => (
              <li key={t.id} className="border-border rounded-lg border p-3 text-sm">
                <span className="font-medium">{t.name}</span> · {formatINR(t.price)}
                <span className="text-muted-foreground block text-xs">{t.perks.join(", ")}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  )
}
