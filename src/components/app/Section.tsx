import type { ReactNode } from "react"
import { cn } from "cn"

interface SectionProps {
  title?: string
  description?: ReactNode
  actions?: ReactNode
  className?: string
  children: ReactNode
}

// Flat content section: whitespace and a small heading separate sections, not
// nested cards (Style Guide, Structure).
export function Section({ title, description, actions, className, children }: SectionProps) {
  return (
    <section className={cn("flex flex-col gap-3", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            {title && <h2 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">{title}</h2>}
            {description && <p className="text-muted-foreground mt-1 text-sm">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}
