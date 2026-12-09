import { Etiquette } from "@/components/section"
import { progressionCharge, type PointCharge } from "@/lib/calculs"
import { formatDateCourte, horodatage, type DateISO } from "@/lib/dates"
import { formatSouple } from "@/lib/format"

const LARGEUR = 116
const HAUTEUR = 44
const MARGE = 5

/**
 * Courbe en escalier : une charge reste valable jusqu'à la suivante. Sans
 * axes, les valeurs datées sont écrites juste en dessous.
 */
function Courbe({ points, aujourdhui }: { points: PointCharge[]; aujourdhui: DateISO }) {
  const debut = horodatage(points[0].date)
  const duree = Math.max(horodatage(aujourdhui) - debut, 1)
  const valeurs = points.map((p) => p.charge_kg)
  const min = Math.min(...valeurs)
  const etendue = Math.max(...valeurs) - min
  const x = (date: DateISO) =>
    MARGE + (Math.min(horodatage(date) - debut, duree) / duree) * (LARGEUR - 2 * MARGE)
  const y = (charge: number) =>
    etendue === 0
      ? HAUTEUR / 2
      : MARGE + (1 - (charge - min) / etendue) * (HAUTEUR - 2 * MARGE)

  const trace: string[] = []
  points.forEach((point, i) => {
    if (i > 0) trace.push(`${x(point.date).toFixed(1)},${y(points[i - 1].charge_kg).toFixed(1)}`)
    trace.push(`${x(point.date).toFixed(1)},${y(point.charge_kg).toFixed(1)}`)
  })
  const fin = y(points[points.length - 1].charge_kg)
  trace.push(`${(LARGEUR - MARGE).toFixed(1)},${fin.toFixed(1)}`)

  return (
    <svg
      aria-hidden="true"
      width={LARGEUR}
      height={HAUTEUR}
      viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`}
      fill="none"
      className="shrink-0"
    >
      <polyline
        points={trace.join(" ")}
        stroke="var(--seances)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={LARGEUR - MARGE} cy={fin} r="4" fill="var(--seances)" />
    </svg>
  )
}

function ecartEnClair(ecart: number): string {
  if (ecart === 0) return "Stable"
  return `${ecart > 0 ? "+" : "−"}${formatSouple(Math.abs(ecart), 2)} kg`
}

/** Évolution de la charge d'un exercice, à partir des charges notées en fin de séance. */
export function ProgressionCharge({
  nom,
  points,
  aujourdhui,
}: {
  nom: string
  points: PointCharge[]
  aujourdhui: DateISO
}) {
  const progression = progressionCharge(points)
  const recents = points.slice(-4)

  return (
    <section aria-label={`Évolution de la charge, ${nom}`} className="flex flex-col gap-2">
      <Etiquette titre domaine="seances">Évolution de la charge</Etiquette>
      {progression === null ? (
        <p className="text-sm text-muted-foreground">
          Pas encore de charge notée. Elle s&apos;enregistre quand tu termines la séance.
        </p>
      ) : (
        <>
          <div className="flex items-center gap-4">
            {points.length > 1 ? <Courbe points={points} aujourdhui={aujourdhui} /> : null}
            <div className="flex min-w-0 flex-col gap-1">
              <span className="chiffre text-[26px] font-bold">
                {points.length > 1
                  ? `${formatSouple(progression.depart.charge_kg, 2)} → ${formatSouple(progression.actuelle.charge_kg, 2)} kg`
                  : `${formatSouple(progression.actuelle.charge_kg, 2)} kg`}
              </span>
              <span className="text-sm text-muted-foreground">
                {points.length > 1
                  ? `${ecartEnClair(progression.ecart)} depuis le ${formatDateCourte(progression.depart.date)}`
                  : `Notée le ${formatDateCourte(progression.actuelle.date)}`}
              </span>
            </div>
          </div>
          {points.length > 1 ? (
            <ol className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              {recents.map((point) => (
                <li key={point.date} className="flex items-baseline gap-1.5">
                  <span>{formatDateCourte(point.date)}</span>
                  <span className="chiffre text-base font-semibold text-foreground">
                    {formatSouple(point.charge_kg, 2)} kg
                  </span>
                </li>
              ))}
            </ol>
          ) : null}
        </>
      )}
    </section>
  )
}
