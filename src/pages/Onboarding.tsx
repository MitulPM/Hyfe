import { radioGroupKeys } from "@/lib/a11y"
import { useEffect, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router"
import { toast } from "sonner"
import { ChipSelect } from "@/components/app/ChipSelect"
import { CitySelect } from "@/components/app/CitySelect"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import {
  updateInvestorProfile,
  updateOrganizerProfile,
  updateParticipantProfile,
  updateRecruiterProfile,
  updateUser,
} from "@/lib/db/actions"
import { INVESTOR_ID, RECRUITER_ID, STUDENT_ID, type CityTier, type ExperienceLevel, type Role } from "@/lib/mock-data"
import { INTERESTS, SKILLS } from "@/lib/mock-data/pools"
import { useSession } from "@/lib/session"

const ROLE_OPTIONS: { role: Role; label: string }[] = [
  { role: "participant", label: "Participant" },
  { role: "organizer", label: "Organizer" },
  { role: "recruiter", label: "Recruiter" },
  { role: "investor", label: "Investor / Sponsor" },
]

const ACCOUNT: Record<Role, string> = {
  participant: STUDENT_ID,
  organizer: STUDENT_ID,
  recruiter: RECRUITER_ID,
  investor: INVESTOR_ID,
}

// See docs/Page Specs - Common.md ("Onboarding / profile setup"). What's entered
// here is saved to the account for that role, so the dashboard greets the person by
// the name they typed. Participants set the skills and interests matching and the
// event feed rank on — the one place those were missing (critique 01, P0).
export function Onboarding() {
  const [params] = useSearchParams()
  const [role, setRole] = useState<Role>((params.get("role") as Role) || "participant")
  const [name, setName] = useState("")
  const [city, setCity] = useState("")
  const [cityTier, setCityTier] = useState<CityTier>(1)
  const [skills, setSkills] = useState<string[]>([])
  const [interests, setInterests] = useState<string[]>([])
  const [experience, setExperience] = useState<ExperienceLevel>("newcomer")
  const [github, setGithub] = useState("")
  const [orgName, setOrgName] = useState("")
  const [firstTimeOrganizer, setFirstTimeOrganizer] = useState(true)
  const [companyName, setCompanyName] = useState("")
  const [firmName, setFirmName] = useState("")
  const [focusAreas, setFocusAreas] = useState<string[]>([])
  const { setActiveRole } = useSession()
  const navigate = useNavigate()

  useEffect(() => {
    document.title = "Set up your profile · Hyfe"
  }, [])

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const missing =
      !name.trim() ? "your name"
      : !city ? "your city"
      : role === "participant" && skills.length === 0 ? "at least one skill"
      : role === "organizer" && !orgName.trim() ? "your community's name"
      : role === "recruiter" && !companyName.trim() ? "your company name"
      : role === "investor" && !firmName.trim() ? "your firm name"
      : null
    if (missing) {
      toast.error(`Add ${missing} to continue.`)
      return
    }
    const userId = ACCOUNT[role]
    updateUser(userId, { name: name.trim(), city, cityTier })
    if (role === "participant") {
      updateParticipantProfile(userId, {
        skills,
        interests,
        experienceLevel: experience,
        portfolioLinks: github.trim() ? { github: github.trim() } : {},
      })
    }
    if (role === "organizer") updateOrganizerProfile(userId, { orgName: orgName.trim(), isFirstTimeOrganizer: firstTimeOrganizer })
    if (role === "recruiter") updateRecruiterProfile(userId, { companyName: companyName.trim(), industryTags: interests })
    if (role === "investor") updateInvestorProfile(userId, { firmName: firmName.trim(), focusAreas })
    toast.success(`Welcome to Hyfe, ${name.trim().split(" ")[0]}.`)
    setActiveRole(role)
    navigate("/today")
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <Link to="/" className="text-lg font-semibold tracking-tight">
        Hyfe
      </Link>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">Set up your profile</h1>
      <p className="text-muted-foreground mt-1 text-sm">Takes under a minute. You can change all of it later in Settings.</p>

      <form onSubmit={submit} className="mt-8 flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Label>I'm joining as</Label>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Role" onKeyDown={radioGroupKeys}>
            {ROLE_OPTIONS.map((opt) => (
              <Button
                key={opt.role}
                type="button"
                size="sm"
                role="radio"
                aria-checked={role === opt.role}
                variant={role === opt.role ? "default" : "outline"}
                onClick={() => setRole(opt.role)}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Your name</Label>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Priya Sharma" autoComplete="name" />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="city">City</Label>
          <CitySelect
            id="city"
            value={city}
            onChange={(c, tier) => {
              setCity(c)
              setCityTier(tier)
            }}
          />
        </div>

        {role === "participant" && (
          <>
            <div className="flex flex-col gap-2">
              <Label>Skills you bring</Label>
              <p className="text-muted-foreground text-xs">Team matching pairs you with people who fill your gaps.</p>
              <ChipSelect label="Skills" options={SKILLS} value={skills} onChange={setSkills} max={4} />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Interests</Label>
              <ChipSelect label="Interests" options={INTERESTS} value={interests} onChange={setInterests} max={4} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="experience">Hackathon experience</Label>
              <Select value={experience} onValueChange={(v) => setExperience(v as ExperienceLevel)}>
                <SelectTrigger id="experience" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newcomer">New to hackathons</SelectItem>
                  <SelectItem value="intermediate">A few under my belt</SelectItem>
                  <SelectItem value="experienced">Experienced</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="github">GitHub profile (optional)</Label>
              <Input id="github" value={github} onChange={(e) => setGithub(e.target.value)} placeholder="https://github.com/you" />
            </div>
          </>
        )}

        {role === "organizer" && (
          <>
            <div className="flex flex-col gap-2">
              <Label htmlFor="org">Community or club name</Label>
              <Input id="org" value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="Aligarh Builders Collective" />
            </div>
            <div className="border-border flex items-center justify-between gap-4 rounded-lg border p-3">
              <div>
                <Label htmlFor="first-time">First hackathon I'm organizing</Label>
                <p className="text-muted-foreground text-sm">Your dashboard will lead with the step-by-step playbook.</p>
              </div>
              <Switch id="first-time" checked={firstTimeOrganizer} onCheckedChange={setFirstTimeOrganizer} />
            </div>
          </>
        )}

        {role === "recruiter" && (
          <>
            <div className="flex flex-col gap-2">
              <Label htmlFor="company">Company name</Label>
              <Input id="company" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Nimbus Labs" />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Industries you hire for</Label>
              <ChipSelect label="Industries" options={INTERESTS} value={interests} onChange={setInterests} max={3} />
            </div>
          </>
        )}

        {role === "investor" && (
          <>
            <div className="flex flex-col gap-2">
              <Label htmlFor="firm">Firm name</Label>
              <Input id="firm" value={firmName} onChange={(e) => setFirmName(e.target.value)} placeholder="Banyan Capital" />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Focus areas</Label>
              <p className="text-muted-foreground text-xs">Discovery ranks events in these areas first.</p>
              <ChipSelect label="Focus areas" options={INTERESTS} value={focusAreas} onChange={setFocusAreas} max={3} />
            </div>
          </>
        )}

        <Button type="submit" size="lg">
          Continue
        </Button>
      </form>
    </div>
  )
}
