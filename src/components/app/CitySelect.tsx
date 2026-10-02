import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CITIES } from "@/lib/mock-data/pools"
import type { CityTier } from "@/lib/mock-data"

// Cities come from a known list so every profile and event carries a real city
// tier — the underserved-region features depend on it.
export function CitySelect({
  id,
  value,
  onChange,
}: {
  id?: string
  value: string
  onChange: (city: string, tier: CityTier) => void
}) {
  return (
    <Select
      value={value || undefined}
      onValueChange={(city) => {
        const tier = CITIES.find(([c]) => c === city)?.[1] ?? 1
        onChange(city, tier)
      }}
    >
      <SelectTrigger id={id} className="w-full">
        <SelectValue placeholder="Choose your city" />
      </SelectTrigger>
      <SelectContent>
        {CITIES.map(([city, tier]) => (
          <SelectItem key={city} value={city}>
            {city} <span className="text-muted-foreground">· tier {tier}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
