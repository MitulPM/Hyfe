import { Check } from "lucide-react"
import { cn } from "cn"

interface ChipSelectProps {
  options: readonly string[]
  value: string[]
  onChange: (next: string[]) => void
  label: string
  max?: number
}

// Multi-select as toggle chips — for short, known vocabularies (skills, interests,
// focus areas) so profiles use the same tags that matching and filters search on.
export function ChipSelect({ options, value, onChange, label, max }: ChipSelectProps) {
  function toggle(option: string) {
    if (value.includes(option)) onChange(value.filter((v) => v !== option))
    else if (!max || value.length < max) onChange([...value, option])
  }
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = value.includes(option)
        return (
          <button
            key={option}
            type="button"
            aria-pressed={selected}
            onClick={() => toggle(option)}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm transition-colors active:translate-y-px pointer-coarse:min-h-10",
              selected
                ? "border-foreground bg-foreground text-background"
                : "border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground"
            )}
          >
            {selected && <Check className="size-3.5" />}
            {option}
          </button>
        )
      })}
    </div>
  )
}
