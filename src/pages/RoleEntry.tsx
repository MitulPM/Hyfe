import { useEffect } from "react"
import { ArrowRight } from "lucide-react"
import { Link, useNavigate, useSearchParams } from "react-router"
import { cn } from "cn"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useData } from "@/lib/db/store"
import { INVESTOR_ID, RECRUITER_ID, STUDENT_ID, type Role } from "@/lib/mock-data"
import { useSession } from "@/lib/session"

const ROLE_TILES: { role: Role; label: string; blurb: string }[] = [
  { role: "participant", label: "Participant", blurb: "Join hackathons and get matched into a team with the skills yours is missing." },
  { role: "organizer", label: "Organizer", blurb: "Start and run a hackathon — the on-ramp for cities with no local scene yet." },
  { role: "recruiter", label: "Recruiter", blurb: "Browse verified talent across every event, not just the ones you sponsor." },
  { role: "investor", label: "Investor / Sponsor", blurb: "Discover events worth backing, anywhere — including cities the walled networks miss." },
]

// Replaces login — see docs/Page Specs - Common.md ("Role entry"). Each tile says
// whose account it opens ("Continue as …"). Four distinct tiles, not a merged
// "Participant/Organizer" option: a student can hold both but picks one at a time
// (Decision Log: "don't merge participants and organizers"). ?role= (from the
// Landing page's "Who are you" cards) highlights the visitor's choice.
export function RoleEntry() {
  const { setActiveRole, investorId } = useSession()
  const { users, investorProfiles } = useData()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const preselected = params.get("role") as Role | null

  useEffect(() => {
    document.title = "Continue as… · Hyfe"
  }, [])

  const accountFor: Record<Role, string> = {
    participant: STUDENT_ID,
    organizer: STUDENT_ID,
    recruiter: RECRUITER_ID,
    investor: investorProfiles.some((p) => p.userId === investorId) ? investorId : INVESTOR_ID,
  }

  function choose(role: Role) {
    setActiveRole(role)
    navigate("/dashboard")
  }

  return (
    <div className="mx-auto flex min-h-svh max-w-3xl flex-col justify-center gap-8 px-4 py-16">
      <div className="text-center">
        <Link to="/" className="text-lg font-semibold tracking-tight">
          Hyfe
        </Link>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight">Continue as…</h1>
        <p className="text-muted-foreground mt-1 text-sm">Pick how you're using Hyfe today.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {ROLE_TILES.map((tile) => {
          const account = users.find((u) => u.id === accountFor[tile.role])
          return (
            <button
              key={tile.role}
              onClick={() => choose(tile.role)}
              className={cn(
                "group border-border hover:border-foreground/40 flex flex-col gap-3 rounded-xl border p-5 text-left transition-colors active:translate-y-px",
                preselected === tile.role && "border-primary ring-primary/40 ring-2"
              )}
            >
              <span className="flex items-center justify-between font-semibold">
                {tile.label}
                <ArrowRight className="size-4 opacity-40 transition-opacity group-hover:opacity-100" />
              </span>
              <span className="text-muted-foreground text-sm">{tile.blurb}</span>
              {account && (
                <span className="flex items-center gap-2 text-sm">
                  <Avatar className="size-6">
                    <AvatarImage src={account.avatar} alt="" />
                    <AvatarFallback>{account.name.slice(0, 2)}</AvatarFallback>
                  </Avatar>
                  {account.name}
                </span>
              )}
            </button>
          )
        })}
      </div>
      <p className="text-muted-foreground text-center text-sm">
        New here?{" "}
        <Link
          to={`/onboarding${preselected ? `?role=${preselected}` : ""}`}
          className="text-foreground font-medium underline-offset-4 hover:underline"
        >
          Set up your profile first
        </Link>
      </p>
    </div>
  )
}
