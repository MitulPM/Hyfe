import { Navigate, Outlet } from "react-router"
import type { Role } from "@/lib/mock-data"
import { useSession } from "@/lib/session"

// Role areas render only for their role; anyone else lands on their own dashboard.
export function RequireRole({ role }: { role: Role }) {
  const { activeRole } = useSession()
  if (activeRole !== role) return <Navigate to="/dashboard" replace />
  return <Outlet />
}
