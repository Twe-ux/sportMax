import { progression } from "@/lib/calculs"

interface Props {
  valeur: number
  objectif: number
  /** Nom lu par les lecteurs d'écran : « Protéines du jour ». */
  label: string
  /** Couleur du tracé (variable CSS ou couleur). */
  couleur?: string
  taille?: number
}

const RAYON = 34
const PERIMETRE = 2 * Math.PI * RAYON

/** Progression vers un objectif, en anneau. */
export function Anneau({ valeur, objectif, label, couleur = "var(--nutrition)", taille = 68 }: Props) {
  const part = progression(valeur, objectif)
  return (
    <svg
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={objectif}
      aria-valuenow={Math.min(valeur, objectif)}
      width={taille}
      height={taille}
      viewBox="0 0 84 84"
      fill="none"
      strokeWidth="8"
      className="shrink-0"
    >
      <circle cx="42" cy="42" r={RAYON} stroke="var(--border)" />
      {part > 0 ? (
        <circle
          cx="42"
          cy="42"
          r={RAYON}
          stroke={couleur}
          strokeLinecap="round"
          strokeDasharray={`${PERIMETRE * part} ${PERIMETRE}`}
          transform="rotate(-90 42 42)"
          className="transition-[stroke-dasharray] duration-300"
        />
      ) : null}
    </svg>
  )
}
