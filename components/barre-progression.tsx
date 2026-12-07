import { progression } from "@/lib/calculs"
import { cn } from "@/lib/utils"

interface Props {
  valeur: number
  objectif: number
  /** Nom lu par les lecteurs d'écran : « Protéines du jour ». */
  label: string
  /** Sur la carte encre : piste et remplissage adaptés au fond sombre. */
  surEncre?: boolean
  /** L'objectif est une cible à atteindre : la barre passe au vert une fois remplie. */
  cible?: boolean
  className?: string
}

export function BarreProgression({ valeur, objectif, label, surEncre, cible, className }: Props) {
  const part = progression(valeur, objectif)
  const atteinte = cible && part >= 1
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={objectif}
      aria-valuenow={Math.min(valeur, objectif)}
      className={cn(
        "h-2.5 w-full overflow-hidden rounded-full",
        surEncre ? "bg-ink-track" : "bg-border",
        className
      )}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-300",
          surEncre ? "bg-ink-accent" : atteinte ? "bg-positive" : "bg-primary"
        )}
        style={{ width: `${part * 100}%` }}
      />
    </div>
  )
}
