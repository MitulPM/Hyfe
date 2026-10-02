import { createContext, useContext, useState, type ReactNode } from "react"
import { INVESTOR_ID } from "./mock-data/personas"
import type { Role } from "./mock-data/types"

const ROLE_KEY = "hyfe:active-role"
const INVESTOR_KEY = "hyfe:investor-viewer"
const ROLES: Role[] = ["participant", "organizer", "recruiter", "investor"]

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null // localStorage unavailable (private window, etc.) — session just won't persist
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // ignore — session-only for this tab
  }
}

// A stored value that isn't a real role (stale or tampered) counts as no session.
function readStoredRole(): Role | null {
  const value = read(ROLE_KEY)
  return ROLES.includes(value as Role) ? (value as Role) : null
}

interface SessionContextValue {
  activeRole: Role | null
  // The investor account in use: the pinned persona, or a firm that signed up via an
  // organizer's QR link. Student, recruiter ids are fixed (see src/lib/viewer.ts).
  investorId: string
  setActiveRole: (role: Role) => void
  setInvestorId: (userId: string) => void
  clearSession: () => void
}

const SessionContext = createContext<SessionContextValue | undefined>(undefined)

export function SessionProvider({ children }: { children: ReactNode }) {
  // Read synchronously in the useState initializer, not a useEffect — a
  // direct navigation/refresh to a dashboard route otherwise remounts this
  // provider with activeRole momentarily null, and DashboardLayout's guard
  // fires on that first render and bounces to /start before the effect
  // would have restored the real value.
  const [activeRole, setActiveRoleState] = useState<Role | null>(readStoredRole)
  const [investorId, setInvestorIdState] = useState<string>(() => read(INVESTOR_KEY) ?? INVESTOR_ID)

  function setActiveRole(role: Role) {
    setActiveRoleState(role)
    write(ROLE_KEY, role)
  }

  function setInvestorId(userId: string) {
    setInvestorIdState(userId)
    write(INVESTOR_KEY, userId)
  }

  function clearSession() {
    setActiveRoleState(null)
    write(ROLE_KEY, null)
  }

  return (
    <SessionContext.Provider value={{ activeRole, investorId, setActiveRole, setInvestorId, clearSession }}>
      {children}
    </SessionContext.Provider>
  )
}

export function useSession() {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error("useSession must be used within a SessionProvider")
  return ctx
}
