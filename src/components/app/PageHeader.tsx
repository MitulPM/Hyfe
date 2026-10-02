import { useEffect, type ReactNode } from "react"
import { Link } from "react-router"
import { ChevronLeft } from "lucide-react"

interface PageHeaderProps {
  title: string
  description?: ReactNode
  actions?: ReactNode
  back?: { to: string; label: string }
  // Overrides the browser tab title when the visible title is too generic.
  documentTitle?: string
}

// The one page header pattern (Style Guide: hierarchy from weight and size, not
// boxes). It also names the browser tab, so history and tabs are readable.
export function PageHeader({ title, description, actions, back, documentTitle }: PageHeaderProps) {
  useEffect(() => {
    document.title = `${documentTitle ?? title} · Hyfe`
  }, [title, documentTitle])

  return (
    <header className="flex flex-col gap-3">
      {back && (
        <Link
          to={back.to}
          className="text-muted-foreground hover:text-foreground inline-flex w-fit items-center gap-1 text-sm"
        >
          <ChevronLeft className="size-4" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description && <div className="text-muted-foreground text-sm">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  )
}
