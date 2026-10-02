import { useEffect, useState } from "react"
import { CalendarDays, MapPin, Users } from "lucide-react"
import { Link, useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { ChipSelect } from "@/components/app/ChipSelect"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { celebrate } from "@/lib/celebrate"
import { createInvestorAccount, updateInvestorProfile } from "@/lib/db/actions"
import { useData } from "@/lib/db/store"
import { formatDate, formatINR } from "@/lib/format"
import { getEvent } from "@/lib/mock-data"
import { INTERESTS } from "@/lib/mock-data/pools"
import { useSession } from "@/lib/session"
import { useViewer } from "@/lib/viewer"
import { CoverImage } from "@/components/app/CoverImage"

// See openspec/specs/organizer/investor-qr-signup-link. Where an organizer's QR or
// link lands an outside investor (BareLayout — no session yet). It pitches the event
// in one screen, then signs the firm up in one step and drops them on the packages;
// expressing interest is the investor's own choice there, never automatic.
export function InvestorSignupLanding() {
  const { eventId } = useParams()
  const navigate = useNavigate()
  const { activeRole, setActiveRole, setInvestorId } = useSession()
  const { investor: currentInvestor } = useViewer()
  const { organizerProfiles, users } = useData()
  const event = eventId ? getEvent(eventId) : undefined
  const [firmName, setFirmName] = useState("")
  const [focusAreas, setFocusAreas] = useState<string[]>([])

  useEffect(() => {
    document.title = event ? `Back ${event.title} · Hyfe` : "Hyfe"
  }, [event])

  if (!event) {
    return (
      <div className="mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-2 px-4 text-center">
        <h1 className="text-xl font-semibold">Event not found</h1>
        <p className="text-muted-foreground text-sm">This invite link doesn't match an event on Hyfe.</p>
      </div>
    )
  }

  const organizer = organizerProfiles.find((o) => o.userId === event.organizerId)
  const fromSmallCities = event.registeredParticipantIds.filter((uid) => (users.find((u) => u.id === uid)?.cityTier ?? 1) >= 3).length
  const cheapest = Math.min(...event.sponsorshipTiers.map((t) => t.price))
  const tiersUrl = `/investor/events/${event.id}/sponsor`

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!firmName.trim()) {
      toast.error("Add your firm's name to continue.")
      return
    }
    const userId = createInvestorAccount(firmName.trim(), "")
    if (focusAreas.length) updateInvestorProfile(userId, { focusAreas })
    setInvestorId(userId)
    setActiveRole("investor")
    celebrate()
    toast.success(`Welcome to Hyfe, ${firmName.trim()}. Pick a package below.`)
    navigate(tiersUrl)
  }

  return (
    <div className="mx-auto flex min-h-svh max-w-xl flex-col gap-8 px-4 py-10">
      <Link to="/" className="text-lg font-semibold tracking-tight">
        Hyfe
      </Link>

      <div className="flex flex-col gap-4">
        <CoverImage src={event.coverImage} className="bg-muted h-40 w-full rounded-xl object-cover" />
        <div className="flex flex-col gap-2">
          <p className="text-muted-foreground text-sm">{organizer?.orgName ?? "An organizer"} invites you to back</p>
          <h1 className="text-3xl font-semibold tracking-tight">{event.title}</h1>
          <p className="text-sm leading-relaxed">{event.description}</p>
        </div>
        <ul className="text-muted-foreground flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <li className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" /> {event.city} · tier {event.cityTier}
          </li>
          <li className="inline-flex items-center gap-1">
            <CalendarDays className="size-3.5" /> {formatDate(event.dates.start)}
          </li>
          <li className="inline-flex items-center gap-1">
            <Users className="size-3.5" /> {event.registeredParticipantIds.length} builders registered
            {fromSmallCities > 0 && `, ${fromSmallCities} from tier-3+ cities`}
          </li>
        </ul>
        {event.sponsorNeeds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">Looking for:</span>
            {event.sponsorNeeds.map((n) => (
              <Badge key={n} variant="outline">
                {n}
              </Badge>
            ))}
          </div>
        )}
        <p className="text-sm">
          {event.sponsorshipTiers.length} packages from <span className="font-semibold">{formatINR(cheapest)}</span>
        </p>
      </div>

      {activeRole === "investor" && currentInvestor ? (
        <div className="border-border flex flex-col gap-3 rounded-xl border p-4">
          <p className="text-sm">
            You're signed in as <span className="font-medium">{currentInvestor.firmName}</span>.
          </p>
          <Button onClick={() => navigate(tiersUrl)}>See the packages</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="border-border flex flex-col gap-4 rounded-xl border p-4">
          <p className="font-medium">Create your investor account</p>
          <div className="flex flex-col gap-2">
            <Label htmlFor="firmName">Firm or company name</Label>
            <Input id="firmName" value={firmName} onChange={(e) => setFirmName(e.target.value)} placeholder="Banyan Capital" autoComplete="organization" />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Focus areas (optional)</Label>
            <ChipSelect label="Focus areas" options={INTERESTS} value={focusAreas} onChange={setFocusAreas} max={3} />
          </div>
          <Button type="submit" size="lg">
            Continue to packages
          </Button>
          <p className="text-muted-foreground text-center text-xs">
            Already on Hyfe?{" "}
            <Link to="/start?role=investor" className="text-foreground underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </div>
  )
}
