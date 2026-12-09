import { progression } from "@/lib/calculs"
import { cn } from "@/lib/utils"

interface Props {
  valeur: number
  objectif: number
  /** Nom lu par les lecteurs d'écran : « Protéines du jour ». */
  label: string
  /** Couleur du remplissage : celle du domaine affiché. */
  couleur?: string
  className?: string
}

export function BarreProgression({
  valeur,
  objectif,
  label,
  couleur = "var(--primary)",
  className,
}: Props) {
  const part = progression(valeur, objectif)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={objectif}
      aria-valuenow={Math.min(valeur, objectif)}
      className={cn("h-2.5 w-full overflow-hidden rounded-full bg-border", className)}
    >
      <div
        className="h-full rounded-full transition-[width] duration-300"
        style={{ width: `${part * 100}%`, background: couleur }}
      />
    </div>
  )
}
