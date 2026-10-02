import type { Event, Role } from "@/lib/mock-data"

export interface ActionBarItem {
  label: string
  to?: string
  action?: "register"
  disabled?: boolean
}

// One small, readable dispatch table instead of scattered per-role JSX
// conditionals — see the archived common-event-detail change (openspec/changes/archive).
export function getEventActions(
  activeRole: Role | null,
  event: Event,
  viewerId: string,
  isOnTeamForEvent: boolean,
  isRegistered = false
): ActionBarItem[] {
  if (!activeRole) return []

  switch (activeRole) {
    case "participant":
      // Registration is only possible while it's open: "upcoming" means it hasn't
      // opened yet (see Decision Log), and later statuses mean it has closed.
      if (isOnTeamForEvent) return [{ label: "Open my event page", to: `/participant/events/${event.id}#team` }]
      // Registered but unteamed: the next step is finding teammates, not registering again.
      if (isRegistered)
        return [
          { label: "Open my event page", to: `/participant/events/${event.id}` },
          ...(event.status === "registration-open" || event.status === "registration-closed"
            ? [{ label: "Find teammates", to: `/participant/team-matching?eventId=${event.id}` }]
            : []),
        ]
      if (event.status === "registration-open") return [{ label: "Register", action: "register" }]
      if (event.status === "upcoming") {
        return [
          {
            label: `Registration opens ${new Date(event.dates.regOpen).toLocaleDateString()}`,
            disabled: true,
          },
        ]
      }
      return [{ label: "Registration closed", disabled: true }]
    case "organizer":
      return event.organizerId === viewerId
        ? [{ label: "Manage event", to: `/organizer/events/${event.id}` }]
        : []
    case "recruiter": {
      // The leaderboard section only exists once judging has started.
      const actions: ActionBarItem[] =
        event.status === "judging" || event.status === "past"
          ? [{ label: "View leaderboard", to: `/events/${event.id}#leaderboard` }]
          : []
      if (event.status === "judging" || event.status === "live") {
        actions.push({ label: "Judge this event", to: `/recruiter/judging/${event.id}` })
      }
      return actions
    }
    case "investor":
      // One action: both of the old buttons went to the same page.
      return [{ label: "View sponsorship tiers", to: `/investor/events/${event.id}/sponsor` }]
    default:
      return []
  }
}
