import {
  BookOpen,
  Briefcase,
  CalendarDays,
  Compass,
  FileText,
  History,
  Home,
  Inbox,
  type LucideIcon,
  MessagesSquare,
  PieChart,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react"
import type { DbData } from "@/lib/db/store"
import type { Role } from "@/lib/mock-data/types"

export type BadgeKey = "inbox" | "invites"

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  badge?: BadgeKey
}

// Each role's destinations, in priority order: the first four are what the mobile
// bottom bar shows; the rest live under "More". See common/app-navigation.
export const NAV: Record<Role, NavItem[]> = {
  participant: [
    { label: "Home", to: "/dashboard", icon: Home },
    { label: "Events", to: "/participant/feed", icon: Compass },
    { label: "My team", to: "/participant/my-team", icon: Users, badge: "invites" },
    { label: "Inbox", to: "/inbox", icon: Inbox, badge: "inbox" },
    { label: "History", to: "/participant/history", icon: History },
    { label: "Trust score", to: "/participant/trust-score", icon: ShieldCheck },
  ],
  organizer: [
    { label: "Home", to: "/dashboard", icon: Home },
    { label: "My events", to: "/organizer/events", icon: CalendarDays },
    { label: "Inbox", to: "/inbox", icon: Inbox, badge: "inbox" },
    { label: "Templates", to: "/organizer/templates", icon: FileText },
    { label: "Playbook", to: "/organizer/playbook", icon: BookOpen },
  ],
  recruiter: [
    { label: "Home", to: "/dashboard", icon: Home },
    { label: "Talent", to: "/recruiter/talent", icon: Users },
    { label: "Shortlist", to: "/recruiter/shortlist", icon: Star },
    { label: "Interviews", to: "/recruiter/interviews", icon: MessagesSquare },
    { label: "Inbox", to: "/inbox", icon: Inbox, badge: "inbox" },
  ],
  investor: [
    { label: "Home", to: "/dashboard", icon: Home },
    { label: "Discover", to: "/investor/discover", icon: Compass },
    { label: "Portfolio", to: "/investor/portfolio", icon: PieChart },
    { label: "Inbox", to: "/inbox", icon: Inbox, badge: "inbox" },
  ],
}

export const ROLE_LABEL: Record<Role, string> = {
  participant: "Participant",
  organizer: "Organizer",
  recruiter: "Recruiter",
  investor: "Investor",
}

export const ROLE_ICON: Record<Role, LucideIcon> = {
  participant: Users,
  organizer: CalendarDays,
  recruiter: Briefcase,
  investor: PieChart,
}

// Counts of things waiting on the viewer — the same definitions the Inbox and My
// team pages use for "awaiting your reply".
export function badgeCounts(data: DbData, role: Role, userId: string): Record<BadgeKey, number> {
  let inbox = 0
  if (role === "participant") {
    const unreadFrom = new Set(data.messages.filter((m) => m.toUserId === userId && !m.read).map((m) => m.fromUserId))
    inbox = data.interviewRequests.filter((r) => r.participantId === userId && r.status === "requested").length + unreadFrom.size
  } else if (role === "recruiter") {
    inbox = data.judgeInvitations.filter((j) => j.recruiterId === userId && j.status === "pending").length
  } else if (role === "organizer") {
    const own = new Set(data.events.filter((e) => e.organizerId === userId).map((e) => e.id))
    inbox = data.investments.filter((i) => own.has(i.eventId) && i.status === "interested").length
  }
  const invites = role === "participant" ? data.invites.filter((i) => i.candidateUserId === userId).length : 0
  return { inbox, invites }
}
