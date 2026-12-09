import { EMPLACEMENTS, type Emplacement } from "@/lib/types"
import { cn } from "@/lib/utils"

interface Props {
  value: Emplacement
  onChange: (emplacement: Emplacement) => void
  className?: string
  "aria-label"?: string
}

export function SelecteurEmplacement({ value, onChange, className, ...props }: Props) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as Emplacement)}
      className={cn(
        "min-h-11 w-full min-w-0 rounded-full border border-transparent bg-muted px-4 text-base text-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30",
        className
      )}
      {...props}
    >
      {EMPLACEMENTS.map((emplacement) => (
        <option key={emplacement.id} value={emplacement.id}>
          {emplacement.label}
        </option>
      ))}
    </select>
  )
}
