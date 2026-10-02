import { useState, type ReactNode } from "react"
import { Trash2 } from "lucide-react"
import { z } from "zod"
import { ChipSelect } from "@/components/app/ChipSelect"
import { CitySelect } from "@/components/app/CitySelect"
import { Section } from "@/components/app/Section"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { formatINR } from "@/lib/format"
import type { CityTier, Event, EventMode, SponsorNeed, SponsorshipTier } from "@/lib/mock-data"
import { EVENT_THEMES } from "@/lib/mock-data/pools"
import { datesOrderError } from "@/lib/rules/event-status"
import { DEFAULT_TEAM_SIZE } from "@/lib/rules/team"

const OTHER = "__other"
export const SPONSOR_NEEDS: SponsorNeed[] = ["Prize money", "Venue", "Mentors", "Food & logistics", "Swag", "Cloud credits"]

export interface EventFormValues {
  title: string
  theme: string // one of EVENT_THEMES, or OTHER with customTheme
  customTheme: string
  description: string
  rules: string
  coverImage: string
  mode: EventMode
  city: string
  cityTier: CityTier
  regOpen: string
  regDeadline: string
  start: string
  end: string
  capacity: string
  teamMin: string
  teamMax: string
  prizes: string
  sponsorNeeds: SponsorNeed[]
  sponsorshipTiers: SponsorshipTier[]
}

const DAY = 86_400_000
const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10)

// The playbook's advice becomes the defaults (organizer/first-time-playbook):
// registration open about four weeks out, closing five days before kickoff, a
// two-day event, and the Community / Growth / Anchor price ladder.
export const PLAYBOOK_TIERS: SponsorshipTier[] = [
  { id: "tier-community", name: "Community", price: 10000, perks: ["Logo on site", "Social shoutout"] },
  { id: "tier-growth", name: "Growth", price: 50000, perks: ["Logo on site", "Mentor slot", "Booth"] },
  { id: "tier-anchor", name: "Anchor", price: 150000, perks: ["Keynote slot", "First access to talent", "Logo everywhere"], slots: 1 },
]

export function eventToFormValues(event?: Event): EventFormValues {
  const now = Date.now()
  const start = now + 28 * DAY
  const knownTheme = event ? (EVENT_THEMES as string[]).includes(event.theme) : true
  return {
    title: event?.title ?? "",
    theme: event ? (knownTheme ? event.theme : OTHER) : "",
    customTheme: event && !knownTheme ? event.theme : "",
    description: event?.description ?? "",
    rules: event?.rules ?? `Teams of ${DEFAULT_TEAM_SIZE.min}–${DEFAULT_TEAM_SIZE.max}. Original work only. Submit code and a 3-minute demo video.`,
    coverImage: event?.coverImage ?? "",
    mode: event?.mode ?? "offline",
    city: event?.city ?? "",
    cityTier: event?.cityTier ?? 1,
    regOpen: event?.dates.regOpen.slice(0, 10) ?? isoDay(now),
    regDeadline: event?.dates.regDeadline.slice(0, 10) ?? isoDay(start - 5 * DAY),
    start: event?.dates.start.slice(0, 10) ?? isoDay(start),
    end: event?.dates.end.slice(0, 10) ?? isoDay(start + 2 * DAY),
    capacity: event ? String(event.capacity) : "100",
    teamMin: String(event?.teamSize.min ?? DEFAULT_TEAM_SIZE.min),
    teamMax: String(event?.teamSize.max ?? DEFAULT_TEAM_SIZE.max),
    prizes: event?.prizes.join("\n") ?? "₹50,000 first prize",
    sponsorNeeds: event?.sponsorNeeds ?? ["Prize money", "Mentors"],
    sponsorshipTiers: event?.sponsorshipTiers ?? PLAYBOOK_TIERS,
  }
}

export type FieldErrors = Partial<Record<keyof EventFormValues, string>>

// The creation wizard's steps (p3-07), and which fields each one owns, so each
// step validates only what it shows.
export const WIZARD_STEPS = [
  { key: "basics", label: "Basics", fields: ["title", "theme", "customTheme", "description", "rules", "coverImage", "prizes"] },
  { key: "timeline", label: "Timeline", fields: ["regOpen", "regDeadline", "start", "end"] },
  { key: "teams", label: "Teams & capacity", fields: ["mode", "city", "cityTier", "capacity", "teamMin", "teamMax"] },
  { key: "sponsorship", label: "Sponsorship", fields: ["sponsorNeeds", "sponsorshipTiers"] },
] as const satisfies readonly { key: string; label: string; fields: readonly (keyof EventFormValues)[] }[]

export type WizardStep = (typeof WIZARD_STEPS)[number]["key"]

export function stepErrors(errors: FieldErrors, step: WizardStep): FieldErrors {
  const fields = WIZARD_STEPS.find((s) => s.key === step)!.fields as readonly (keyof EventFormValues)[]
  return Object.fromEntries(Object.entries(errors).filter(([k]) => fields.includes(k as keyof EventFormValues))) as FieldErrors
}

// Publish validation, field by field, so each message sits next to its field.
// `minCapacity` is the current registrant count when editing a live event.
export function validateEvent(values: EventFormValues, minCapacity = 0): FieldErrors {
  const schema = z.object({
    title: z.string().trim().min(4, "Give the event a name (at least 4 characters)."),
    theme: z.string().min(1, "Pick a theme."),
    customTheme: z.string(),
    description: z.string().trim().min(20, "Describe the event in a sentence or two."),
    city: z.string().min(1, "Choose the city."),
    capacity: z.coerce.number().int("Capacity is a whole number.").positive("Capacity is required."),
    teamMin: z.coerce.number().int().min(1, "At least 1."),
    teamMax: z.coerce.number().int().max(10, "At most 10."),
    sponsorshipTiers: z.array(z.any()).min(1, "Add at least one sponsorship tier."),
  })
  const errors: FieldErrors = {}
  const parsed = schema.safeParse(values)
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof EventFormValues
      errors[key] ??= issue.message
    }
  }
  if (values.theme === OTHER && !values.customTheme.trim()) errors.theme = "Name your theme."
  if (Number(values.teamMin) > Number(values.teamMax)) errors.teamMax = "Max must be at least the min."
  if (Number(values.capacity) < minCapacity) errors.capacity = `${minCapacity} people are already registered.`
  if (Number(values.capacity) < Number(values.teamMax)) errors.capacity ??= "Capacity must fit at least one full team."
  const dateFields = ["regOpen", "regDeadline", "start", "end"] as const
  const missing = dateFields.find((f) => !values[f])
  if (missing) errors[missing] = "Required."
  else {
    const order = datesOrderError(formDates(values))
    if (order) errors.end = order
  }
  return errors
}

export function formDates(values: EventFormValues): Event["dates"] {
  // Registration closes at the end of its day; the event runs 9am to 9pm local.
  const at = (day: string, hour: number) => {
    const d = new Date(`${day}T00:00:00`)
    d.setHours(hour, 0, 0, 0)
    return d.toISOString()
  }
  return {
    regOpen: at(values.regOpen, 0),
    regDeadline: at(values.regDeadline, 23),
    start: at(values.start, 9),
    end: at(values.end, 21),
  }
}

export function formToEventFields(values: EventFormValues) {
  return {
    title: values.title.trim(),
    theme: values.theme === OTHER ? values.customTheme.trim() : values.theme,
    description: values.description.trim(),
    rules: values.rules.trim(),
    coverImage: values.coverImage.trim() || `https://picsum.photos/seed/${encodeURIComponent(values.title)}/800/400`,
    mode: values.mode,
    city: values.city,
    cityTier: values.cityTier,
    isUnderservedRegion: values.cityTier >= 3,
    dates: formDates(values),
    capacity: Number(values.capacity),
    teamSize: { min: Number(values.teamMin), max: Number(values.teamMax) },
    prizes: values.prizes.split("\n").map((p) => p.trim()).filter(Boolean),
    sponsorNeeds: values.sponsorNeeds,
    sponsorshipTiers: values.sponsorshipTiers,
  }
}

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-destructive text-xs" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="text-muted-foreground text-xs">{hint}</p>
      )}
    </div>
  )
}

interface EventFormProps {
  values: EventFormValues
  onChange: (values: EventFormValues) => void
  errors: FieldErrors
  step?: WizardStep // one wizard step; all sections when omitted (editing)
}

// Shared by Create and Edit (organizer/create-manage-event). Flat sections, inline
// errors, and the playbook's advice built into the defaults and hints.
export function EventForm({ values, onChange, errors, step }: EventFormProps) {
  const show = (key: WizardStep) => !step || step === key
  const [tierDraft, setTierDraft] = useState({ name: "", price: "", perks: "", slots: "" })
  const [tierError, setTierError] = useState("")

  function set<K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) {
    onChange({ ...values, [key]: value })
  }
  const invalid = (key: keyof EventFormValues) =>
    errors[key] ? { "aria-invalid": true as const, "aria-describedby": `${key}-error` } : {}

  function addTier() {
    if (!tierDraft.name.trim()) return setTierError("Name the tier.")
    if (!(Number(tierDraft.price) > 0)) return setTierError("Give the tier a price in rupees.")
    setTierError("")
    const tier: SponsorshipTier = {
      id: `tier-${Date.now()}`,
      name: tierDraft.name.trim(),
      price: Number(tierDraft.price),
      perks: tierDraft.perks.split(",").map((p) => p.trim()).filter(Boolean),
      ...(Number(tierDraft.slots) > 0 ? { slots: Number(tierDraft.slots) } : {}),
    }
    set("sponsorshipTiers", [...values.sponsorshipTiers, tier])
    setTierDraft({ name: "", price: "", perks: "", slots: "" })
  }

  return (
    <div className="flex flex-col gap-10">
      {show("basics") && (
      <Section title="Basics">
        <Field id="title" label="Event name" error={errors.title}>
          <Input id="title" value={values.title} onChange={(e) => set("title", e.target.value)} placeholder="Aligarh Hack Day 2026" {...invalid("title")} />
        </Field>
        <Field id="theme" label="Theme" error={errors.theme} hint="Matching suggests teammates by the skills a theme needs.">
          <Select value={values.theme || undefined} onValueChange={(v) => set("theme", v)}>
            <SelectTrigger id="theme" className="w-full" {...invalid("theme")}>
              <SelectValue placeholder="Choose a theme" />
            </SelectTrigger>
            <SelectContent>
              {EVENT_THEMES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
              <SelectItem value={OTHER}>Other…</SelectItem>
            </SelectContent>
          </Select>
          {values.theme === OTHER && (
            <Input aria-label="Custom theme" value={values.customTheme} onChange={(e) => set("customTheme", e.target.value)} placeholder="Your theme" />
          )}
        </Field>
        <Field id="description" label="Description" error={errors.description}>
          <Textarea id="description" value={values.description} onChange={(e) => set("description", e.target.value)} rows={3} {...invalid("description")} />
        </Field>
        <Field id="rules" label="Rules">
          <Textarea id="rules" value={values.rules} onChange={(e) => set("rules", e.target.value)} rows={2} />
        </Field>
        <Field id="coverImage" label="Cover image URL" hint="Optional — we'll generate one if you leave it empty.">
          <Input id="coverImage" value={values.coverImage} onChange={(e) => set("coverImage", e.target.value)} placeholder="https://" />
        </Field>
        <Field id="prizes" label="Prizes, one per line">
          <Textarea id="prizes" value={values.prizes} onChange={(e) => set("prizes", e.target.value)} rows={3} />
        </Field>
      </Section>
      )}

      {show("teams") && (
      <Section title="Where & how big">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="mode" label="Mode">
            <Select value={values.mode} onValueChange={(v) => set("mode", v as EventMode)}>
              <SelectTrigger id="mode" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="offline">In person</SelectItem>
                <SelectItem value="hybrid">Hybrid</SelectItem>
                <SelectItem value="online">Online</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field id="city" label={values.mode === "online" ? "Hosted from" : "City"} error={errors.city}>
            <CitySelect id="city" value={values.city} onChange={(city, tier) => onChange({ ...values, city, cityTier: tier })} />
          </Field>
          <Field id="capacity" label="Capacity" error={errors.capacity}>
            <Input id="capacity" type="number" min={1} value={values.capacity} onChange={(e) => set("capacity", e.target.value)} {...invalid("capacity")} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field id="teamMin" label="Team size: min" error={errors.teamMin}>
              <Input id="teamMin" type="number" min={1} value={values.teamMin} onChange={(e) => set("teamMin", e.target.value)} {...invalid("teamMin")} />
            </Field>
            <Field id="teamMax" label="max" error={errors.teamMax}>
              <Input id="teamMax" type="number" min={1} value={values.teamMax} onChange={(e) => set("teamMax", e.target.value)} {...invalid("teamMax")} />
            </Field>
          </div>
        </div>
      </Section>
      )}

      {show("timeline") && (
      <Section title="Timeline" description="The playbook's rhythm: open registration about four weeks out and close it five days before kickoff, so there's time to place everyone in a team.">
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ["regOpen", "Registration opens"],
              ["regDeadline", "Registration closes"],
              ["start", "Kickoff"],
              ["end", "Ends"],
            ] as const
          ).map(([key, label]) => (
            <Field key={key} id={key} label={label} error={errors[key]}>
              <Input id={key} type="date" value={values[key]} onChange={(e) => set(key, e.target.value)} {...invalid(key)} />
            </Field>
          ))}
        </div>
      </Section>
      )}

      {show("sponsorship") && (
      <Section title="Sponsorship" description="What you need from sponsors, and the packages they can pick. One Anchor sponsor can cover the prize pool.">
        <div className="flex flex-col gap-2">
          <Label>What you need</Label>
          <ChipSelect label="Sponsor needs" options={SPONSOR_NEEDS} value={values.sponsorNeeds} onChange={(v) => set("sponsorNeeds", v as SponsorNeed[])} />
        </div>
        {values.sponsorshipTiers.length > 0 && (
          <ul className="border-border divide-border divide-y rounded-lg border">
            {values.sponsorshipTiers.map((tier) => (
              <li key={tier.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                <span>
                  <span className="font-medium">{tier.name}</span> · {formatINR(tier.price)}
                  {tier.slots !== undefined && ` · ${tier.slots} slot${tier.slots === 1 ? "" : "s"}`}
                  <span className="text-muted-foreground block">{tier.perks.join(", ")}</span>
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove ${tier.name} tier`}
                  onClick={() => set("sponsorshipTiers", values.sponsorshipTiers.filter((t) => t.id !== tier.id))}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
        {errors.sponsorshipTiers && <p className="text-destructive text-xs" role="alert">{errors.sponsorshipTiers}</p>}
        <div className="border-border flex flex-col gap-3 rounded-lg border border-dashed p-3">
          <p className="text-sm font-medium">Add a tier</p>
          <div className="grid gap-3 sm:grid-cols-[1fr_8rem_6rem]">
            <Input aria-label="Tier name" placeholder="Name, e.g. Growth" value={tierDraft.name} onChange={(e) => setTierDraft({ ...tierDraft, name: e.target.value })} />
            <Input aria-label="Price in rupees" type="number" placeholder="₹ price" value={tierDraft.price} onChange={(e) => setTierDraft({ ...tierDraft, price: e.target.value })} />
            <Input aria-label="Slots" type="number" placeholder="Slots" value={tierDraft.slots} onChange={(e) => setTierDraft({ ...tierDraft, slots: e.target.value })} />
          </div>
          <Input aria-label="Perks" placeholder="Perks, comma-separated" value={tierDraft.perks} onChange={(e) => setTierDraft({ ...tierDraft, perks: e.target.value })} />
          {tierError && <p className="text-destructive text-xs" role="alert">{tierError}</p>}
          <Button variant="outline" size="sm" className="self-start" onClick={addTier}>
            Add tier
          </Button>
        </div>
      </Section>
      )}
    </div>
  )
}
