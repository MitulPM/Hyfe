import { radioGroupKeys } from "@/lib/a11y"
import { useState } from "react"
import { useTheme } from "@/lib/theme"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { ChipSelect } from "@/components/app/ChipSelect"
import { CitySelect } from "@/components/app/CitySelect"
import { ConfirmDialog } from "@/components/app/ConfirmDialog"
import { PageHeader } from "@/components/app/PageHeader"
import { Section } from "@/components/app/Section"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import {
  setPreferences,
  updateInvestorProfile,
  updateOrganizerProfile,
  updateParticipantProfile,
  updateRecruiterProfile,
  updateUser,
} from "@/lib/db/actions"
import { resetData, useData } from "@/lib/db/store"
import type { CityTier, ExperienceLevel } from "@/lib/mock-data"
import { INTERESTS, SKILLS } from "@/lib/mock-data/pools"
import { useSession } from "@/lib/session"
import { clearTaskLog, exportTaskLogCsv, isStudyMode, setStudyMode, taskLogCount } from "@/lib/task-log"
import { useViewer } from "@/lib/viewer"

const rowClass = "border-border flex items-center justify-between gap-4 rounded-lg border p-3"

// See docs/Page Specs - Common.md ("Settings / account") and
// openspec/specs/common/settings-account/spec.md. Every field saves to the acting
// account, including the role-specific ones each persona's pages depend on
// (participant skills drive matching; investor focus areas drive discovery).
export function Settings() {
  const { activeRole, setActiveRole } = useSession()
  const navigate = useNavigate()
  const { theme, setTheme } = useTheme()
  const { userId, user, participant, organizer, recruiter, investor } = useViewer()
  const { preferences } = useData()
  const prefs = preferences[userId] ?? { deadlineReminders: true, emailDigest: true }

  const [name, setName] = useState(user?.name ?? "")
  const [city, setCity] = useState(user?.city ?? "")
  const [cityTier, setCityTier] = useState<CityTier>(user?.cityTier ?? 1)
  const [skills, setSkills] = useState(participant?.skills ?? [])
  const [interests, setInterests] = useState(participant?.interests ?? recruiter?.industryTags ?? [])
  const [experience, setExperience] = useState<ExperienceLevel>(participant?.experienceLevel ?? "newcomer")
  const [github, setGithub] = useState(participant?.portfolioLinks.github ?? "")
  const [linkedin, setLinkedin] = useState(participant?.portfolioLinks.linkedin ?? "")
  const [orgName, setOrgName] = useState(organizer?.orgName ?? "")
  const [companyName, setCompanyName] = useState(recruiter?.companyName ?? "")
  const [openRoles, setOpenRoles] = useState((recruiter?.openRoles ?? []).join(", "))
  const [firmName, setFirmName] = useState(investor?.firmName ?? "")
  const [focusAreas, setFocusAreas] = useState(investor?.focusAreas ?? [])
  const [confirmReset, setConfirmReset] = useState(false)
  const [studyMode, setStudyModeState] = useState(isStudyMode)
  const [logCount, setLogCount] = useState(taskLogCount)

  const isStudent = activeRole === "participant" || activeRole === "organizer"
  const otherStudentMode = activeRole === "participant" ? "organizer" : "participant"

  function save() {
    if (!name.trim() || !city) {
      toast.error("Name and city can't be empty.")
      return
    }
    if (activeRole === "participant" && skills.length === 0) {
      toast.error("Keep at least one skill — team matching depends on it.")
      return
    }
    updateUser(userId, { name: name.trim(), city, cityTier })
    if (activeRole === "participant") {
      updateParticipantProfile(userId, {
        skills,
        interests,
        experienceLevel: experience,
        portfolioLinks: { github: github.trim() || undefined, linkedin: linkedin.trim() || undefined },
      })
    }
    if (activeRole === "organizer") updateOrganizerProfile(userId, { orgName: orgName.trim() })
    if (activeRole === "recruiter") {
      updateRecruiterProfile(userId, {
        companyName: companyName.trim(),
        industryTags: interests,
        openRoles: openRoles.split(",").map((r) => r.trim()).filter(Boolean),
      })
    }
    if (activeRole === "investor") updateInvestorProfile(userId, { firmName: firmName.trim(), focusAreas })
    toast.success("Profile updated.")
  }

  return (
    <div className="flex max-w-2xl flex-col gap-10">
      <PageHeader title="Settings" description="Your profile, notifications and how Hyfe looks." />

      <Section title="Profile">
        <div className="flex flex-col gap-2">
          <Label htmlFor="settings-name">Name</Label>
          <Input id="settings-name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="settings-city">City</Label>
          <CitySelect
            id="settings-city"
            value={city}
            onChange={(c, tier) => {
              setCity(c)
              setCityTier(tier)
            }}
          />
        </div>

        {activeRole === "participant" && (
          <>
            <div className="flex flex-col gap-2">
              <Label>Skills</Label>
              <ChipSelect label="Skills" options={SKILLS} value={skills} onChange={setSkills} max={4} />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Interests</Label>
              <ChipSelect label="Interests" options={INTERESTS} value={interests} onChange={setInterests} max={4} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="settings-experience">Hackathon experience</Label>
              <Select value={experience} onValueChange={(v) => setExperience(v as ExperienceLevel)}>
                <SelectTrigger id="settings-experience" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newcomer">New to hackathons</SelectItem>
                  <SelectItem value="intermediate">A few under my belt</SelectItem>
                  <SelectItem value="experienced">Experienced</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="settings-github">GitHub</Label>
                <Input id="settings-github" value={github} onChange={(e) => setGithub(e.target.value)} placeholder="https://github.com/you" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="settings-linkedin">LinkedIn</Label>
                <Input id="settings-linkedin" value={linkedin} onChange={(e) => setLinkedin(e.target.value)} placeholder="https://linkedin.com/in/you" />
              </div>
            </div>
          </>
        )}

        {activeRole === "organizer" && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="settings-org">Community or club name</Label>
            <Input id="settings-org" value={orgName} onChange={(e) => setOrgName(e.target.value)} />
          </div>
        )}

        {activeRole === "recruiter" && (
          <>
            <div className="flex flex-col gap-2">
              <Label htmlFor="settings-company">Company</Label>
              <Input id="settings-company" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Industries you hire for</Label>
              <ChipSelect label="Industries" options={INTERESTS} value={interests} onChange={setInterests} max={3} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="settings-roles">Open roles</Label>
              <Input id="settings-roles" value={openRoles} onChange={(e) => setOpenRoles(e.target.value)} placeholder="Frontend Engineer, Design Intern" />
              <p className="text-muted-foreground text-xs">Comma-separated. Shown on your company page.</p>
            </div>
          </>
        )}

        {activeRole === "investor" && (
          <>
            <div className="flex flex-col gap-2">
              <Label htmlFor="settings-firm">Firm</Label>
              <Input id="settings-firm" value={firmName} onChange={(e) => setFirmName(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Focus areas</Label>
              <ChipSelect label="Focus areas" options={INTERESTS} value={focusAreas} onChange={setFocusAreas} max={3} />
            </div>
          </>
        )}

        <Button className="self-start" onClick={save}>
          Save changes
        </Button>
      </Section>

      {isStudent && (
        <Section title="Mode">
          <div className={rowClass}>
            <div>
              <p className="text-sm font-medium capitalize">Currently: {activeRole}</p>
              <p className="text-muted-foreground text-sm">Participating and organizing are two modes of the same account.</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setActiveRole(otherStudentMode)
                navigate("/today")
              }}
            >
              Switch to {otherStudentMode}
            </Button>
          </div>
        </Section>
      )}

      <Section title="Notifications">
        {activeRole === "participant" && (
          <div className={rowClass}>
            <div>
              <Label htmlFor="deadline-reminders">Deadline reminders</Label>
              <p className="text-muted-foreground text-sm">When registration is about to close and you don't have a full team.</p>
            </div>
            <Switch
              id="deadline-reminders"
              checked={prefs.deadlineReminders}
              onCheckedChange={(v) => setPreferences(userId, { deadlineReminders: v })}
            />
          </div>
        )}
        <div className={rowClass}>
          <div>
            <Label htmlFor="email-digest">Weekly email digest</Label>
            <p className="text-muted-foreground text-sm">A summary of your notifications. Email delivery isn't connected yet.</p>
          </div>
          <Switch id="email-digest" checked={prefs.emailDigest} onCheckedChange={(v) => setPreferences(userId, { emailDigest: v })} />
        </div>
      </Section>

      <Section title="Appearance">
        <div className="flex gap-2" role="radiogroup" aria-label="Theme" onKeyDown={radioGroupKeys}>
          {(["system", "light", "dark"] as const).map((option) => (
            <Button
              key={option}
              size="sm"
              role="radio"
              aria-checked={theme === option}
              variant={theme === option ? "default" : "outline"}
              onClick={() => setTheme(option)}
              className="capitalize"
            >
              {option}
            </Button>
          ))}
        </div>
      </Section>

      <Section title="Study mode" description="For usability sessions: records the pages visited and key actions in this browser only, with timestamps.">
        <div className={rowClass}>
          <div>
            <Label htmlFor="study-mode">Record a task log</Label>
            <p className="text-muted-foreground text-sm">{logCount} entries recorded.</p>
          </div>
          <Switch
            id="study-mode"
            checked={studyMode}
            onCheckedChange={(on) => {
              setStudyMode(on)
              setStudyModeState(on)
            }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={logCount === 0} onClick={exportTaskLogCsv}>
            Export CSV
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={logCount === 0}
            onClick={() => {
              clearTaskLog()
              setLogCount(0)
              toast.success("Task log cleared.")
            }}
          >
            Clear log
          </Button>
        </div>
      </Section>

      <Section title="Data">
        <div className={rowClass}>
          <div>
            <p className="text-sm font-medium">Reset all data</p>
            <p className="text-muted-foreground text-sm">
              Your changes are saved in this browser. Resetting restores the original data for every role.
            </p>
          </div>
          <Button variant="outline" onClick={() => setConfirmReset(true)}>
            Reset
          </Button>
        </div>
      </Section>

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset all data?"
        description="Everything you've changed — in every role — goes back to the original data. This can't be undone."
        confirmLabel="Reset data"
        destructive
        onConfirm={() => {
          resetData()
          toast.success("Data reset.")
        }}
      />
    </div>
  )
}
