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
  // Pages inside a layout that already has the page's H1 (the organizer event
  // layout) use h2, so every page keeps exactly one H1.
  as?: "h1" | "h2"
}

// The one page header pattern (Style Guide: hierarchy from weight and size, not
// boxes). It also names the browser tab, so history and tabs are readable.
export function PageHeader({ title, description, actions, back, documentTitle, as: Heading = "h1" }: PageHeaderProps) {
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
          <Heading
            className={Heading === "h1" ? "text-3xl font-semibold tracking-tight text-balance md:text-4xl" : "text-xl font-semibold tracking-tight"}
          >
            {title}
          </Heading>
          {description && <div className="text-muted-foreground text-sm">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  )
}
