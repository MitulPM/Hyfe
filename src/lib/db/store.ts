import { create } from "zustand"
import { persist } from "zustand/middleware"
import { immer } from "zustand/middleware/immer"
import { buildSeed, type DbData } from "@/lib/mock-data/seed"
import type { Notification } from "@/lib/mock-data/types"
import { deriveStatus } from "@/lib/rules/event-status"

export type { DbData }

// Bump when DbData's shape changes: a persisted snapshot from another version is
// replaced by a fresh seed rather than read with the wrong shape.
const DB_VERSION = 6

interface DbState {
  data: DbData
}

// The app's single source of mutable data (platform-foundations). Persisted, so the
// app behaves like a real one across reloads; written only through the actions in
// ./actions.ts, never by mutating arrays directly.
export const useDb = create<DbState>()(
  persist(
    immer(() => ({ data: buildSeed() })),
    {
      name: "hyfe:db",
      version: DB_VERSION,
      partialize: (state) => ({ data: state.data }),
      migrate: () => ({ data: buildSeed() }),
    }
  )
)

// Reactive read for components: re-renders on any data change. The data is small
// enough that a whole-snapshot subscription is cheap, and it rules out stale reads.
export function useData(): DbData {
  return useDb((s) => s.data)
}

// Non-reactive read for plain functions (matching, filters). Called during a render
// that already subscribed via useData(), so it always sees current data.
export function db(): DbData {
  return useDb.getState().data
}

// The one write primitive: an immer draft of the data.
export function update(recipe: (draft: DbData) => void) {
  useDb.setState((state) => {
    recipe(state.data)
  })
}

export function resetData() {
  useDb.setState({ data: buildSeed() })
  refreshStatuses()
}

export function getEvent(eventId: string) {
  return db().events.find((e) => e.id === eventId)
}

export function getUser(userId: string) {
  return db().users.find((u) => u.id === userId)
}

let notificationCounter = 0

// Called inside an action's recipe, so the notification lands in the same update
// as the change that caused it.
export function notify(
  draft: DbData,
  userId: string,
  type: Notification["type"],
  message: string,
  linkTo: string,
  id = `notif-${Date.now()}-${notificationCounter++}`
) {
  if (draft.notifications.some((n) => n.id === id)) return
  draft.notifications.push({ id, userId, type, message, linkTo, read: false, createdAt: new Date().toISOString() })
}

const DEADLINE_WARNING_MS = 2 * 86_400_000

// How far an event has progressed, for the sponsor spend-plan milestones.
const STAGE: Record<string, number> = {
  upcoming: 0,
  "registration-open": 1,
  "registration-closed": 2,
  live: 3,
  judging: 4,
  past: 5,
}
// Venue deposit is paid once registration opens, kits before kickoff, prizes at results.
const MILESTONE_STAGE = [1, 2, 5]

// Moves events along as time passes, and raises the one system notification that
// comes from time rather than from a person: registration closing within two days,
// for registrants who still don't have a complete team. Deduplicated by id.
export function refreshStatuses(now = Date.now()) {
  update((d) => {
    for (const event of d.events) {
      const next = deriveStatus(event.dates, d.judging.published[event.id] ?? false, now)
      if (event.status !== next) event.status = next
      for (const inv of d.investments) {
        if (inv.eventId !== event.id || inv.status !== "confirmed") continue
        inv.expenseLedger.forEach((entry, i) => {
          if (!entry.milestoneReached && STAGE[event.status] >= (MILESTONE_STAGE[i] ?? 5)) {
            entry.milestoneReached = true
            entry.reachedAt = new Date(now).toISOString()
          }
        })
      }
      const closesIn = new Date(event.dates.regDeadline).getTime() - now
      if (event.status !== "registration-open" || closesIn > DEADLINE_WARNING_MS) continue
      for (const userId of event.registeredParticipantIds) {
        const teamed = d.teams.some(
          (t) => t.eventId === event.id && t.status === "complete" && t.members.some((m) => m.userId === userId)
        )
        if (teamed || d.preferences[userId]?.deadlineReminders === false) continue
        notify(
          d,
          userId,
          "deadline",
          `Registration for ${event.title} closes soon and you don't have a full team yet.`,
          `/participant/team-matching?eventId=${event.id}`,
          `deadline-${event.id}-${userId}`
        )
      }
    }
  })
}

refreshStatuses()
