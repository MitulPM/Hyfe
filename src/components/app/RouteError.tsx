import { AlertTriangle } from "lucide-react"
import { isRouteErrorResponse, Link, useRouteError } from "react-router"
import { EmptyState } from "@/components/app/EmptyState"
import { Button } from "@/components/ui/button"

// A page that fails to render shows this in its place instead of a blank screen
// (p7-01). The navigation around it keeps working, so the person can carry on.
export function RouteError() {
  const error = useRouteError()
  const notFound = isRouteErrorResponse(error) && error.status === 404
  if (!notFound) console.error(error)
  return (
    <div className="py-10">
      <EmptyState
        icon={AlertTriangle}
        title={notFound ? "This page doesn't exist" : "Something went wrong on this page"}
        description={
          notFound
            ? "The link may be old or mistyped."
            : "Your data is safe — nothing was lost. Try again, or head back to Today."
        }
        action={
          <div className="flex flex-wrap justify-center gap-2">
            {!notFound && <Button onClick={() => window.location.reload()}>Try again</Button>}
            <Button variant="outline" asChild>
              <Link to="/today">Go to Today</Link>
            </Button>
          </div>
        }
      />
    </div>
  )
}
