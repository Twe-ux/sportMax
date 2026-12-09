import Link from "next/link"
import { Etiquette, Section } from "@/components/section"
import { formatDateCourte } from "@/lib/dates"
import { formatNombre, formatSouple } from "@/lib/format"
import {
  cibleDe,
  dansLaCible,
  derniereValeur,
  formatCible,
  metrique,
  serie,
  type Point,
} from "@/lib/mesures"
import type { Mesure, Reglages } from "@/lib/types"

interface Props {
  mesures: Mesure[]
  reglages: Reglages
  aujourdhui: string
}

/** « le 5 déc. » quand la dernière mesure n'est pas du jour. */
function mention(date: string, aujourdhui: string): string | null {
  return date === aujourdhui ? null : `le ${formatDateCourte(date)}`
}

/** Écart à la cible, en clair : « encore 1,4 kg », « dans la cible ». */
function ecart(valeur: number, cible: { min: number; max: number }): string {
  if (dansLaCible(valeur, cible)) return "dans la cible"
  if (valeur > cible.max) return `encore ${formatSouple(valeur - cible.max)} kg`
  return `${formatSouple(cible.min - valeur)} kg sous la cible`
}

const LARGEUR = 132
const HAUTEUR = 52

/** Tendance des dernières pesées, sans axes : le détail est dans l'onglet Mesures. */
function Tendance({ points }: { points: Point[] }) {
  const derniers = points.slice(-12)
  if (derniers.length < 2) return null
  const valeurs = derniers.map((p) => p.valeur)
  const min = Math.min(...valeurs)
  const etendue = Math.max(...valeurs) - min || 1
  const coordonnees = derniers.map((p, i) => {
    const x = 4 + (i / (derniers.length - 1)) * (LARGEUR - 8)
    const y = 6 + (1 - (p.valeur - min) / etendue) * (HAUTEUR - 12)
    return [x, y] as const
  })
  const [dernierX, dernierY] = coordonnees[coordonnees.length - 1]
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
        points={coordonnees.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
        stroke="var(--mesures)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={dernierX} cy={dernierY} r="4" fill="var(--mesures)" />
    </svg>
  )
}

export function CartePoids({ mesures, reglages, aujourdhui }: Props) {
  const poids = derniereValeur(mesures, "poids_kg")
  const cible = cibleDe("poids", reglages)
  const date = poids ? mention(poids.date, aujourdhui) : null
  const atteinte = poids ? dansLaCible(poids.valeur, cible) : false

  return (
    <Section className="gap-2">
      <Etiquette titre domaine="mesures">Poids{date ? ` · ${date}` : ""}</Etiquette>
      <Link
        href="/mesures"
        aria-label="Poids, voir les mesures"
        className="flex items-end justify-between gap-3"
      >
        <span className="flex items-baseline gap-1.5">
          <span className="chiffre text-[76px] leading-[0.88] font-bold">
            {poids ? formatNombre(poids.valeur, 1) : "—"}
          </span>
          <span className="chiffre text-[24px] font-semibold text-muted-foreground">kg</span>
        </span>
        <Tendance points={serie(mesures, "poids_kg")} />
      </Link>
      <span className="text-[15px] text-muted-foreground">
        Cible {formatCible(cible, "kg")}
        {poids ? (
          <>
            {" · "}
            <span className={atteinte ? "font-medium text-positive" : undefined}>
              {ecart(poids.valeur, cible)}
            </span>
          </>
        ) : null}
      </span>
    </Section>
  )
}

function Valeur({ id, mesures, reglages, aujourdhui }: Props & { id: "taille" | "mg" }) {
  const m = metrique(id)
  const derniere = derniereValeur(mesures, m.champ)
  const cible = cibleDe(id, reglages)
  const atteinte = derniere ? dansLaCible(derniere.valeur, cible) : false
  const date = derniere ? mention(derniere.date, aujourdhui) : null

  return (
    <Link href="/mesures" className="flex flex-col gap-0.5">
      <span className="text-[13px] text-muted-foreground">
        {id === "taille" ? "Tour de taille" : "Masse grasse"}
      </span>
      <span className="chiffre text-[26px] leading-[1.1] font-semibold">
        {derniere ? `${formatSouple(derniere.valeur)} ${m.unite}` : "—"}
      </span>
      <span className={atteinte ? "text-[13px] font-medium text-positive" : "text-[13px] text-muted-foreground"}>
        {atteinte ? "dans la cible " : "cible "}
        {formatCible(cible, m.unite)}
        {date ? ` · ${date}` : ""}
      </span>
    </Link>
  )
}

export function TuilesMesures(props: Props) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <Valeur id="taille" {...props} />
      <Valeur id="mg" {...props} />
    </div>
  )
}
