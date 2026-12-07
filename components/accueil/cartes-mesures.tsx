import Link from "next/link"
import { Card, CardInk } from "@/components/ui/card"
import { formatDateCourte } from "@/lib/dates"
import { formatNombre, formatSouple } from "@/lib/format"
import { cibleDe, dansLaCible, derniereValeur, formatCible, metrique } from "@/lib/mesures"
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

export function CartePoids({ mesures, reglages, aujourdhui }: Props) {
  const poids = derniereValeur(mesures, "poids_kg")
  const cible = cibleDe("poids", reglages)
  const date = poids ? mention(poids.date, aujourdhui) : null

  return (
    <CardInk className="flex-row items-end justify-between gap-4">
      <Link href="/mesures" className="flex flex-col gap-1.5" aria-label="Poids, voir les mesures">
        <span className="text-[13px] tracking-[0.06em] text-ink-muted uppercase">
          Poids{date ? ` · ${date}` : ""}
        </span>
        <span className="flex items-baseline gap-1.5">
          <span className="chiffre text-[60px] font-bold">
            {poids ? formatNombre(poids.valeur, 1) : "—"}
          </span>
          <span className="chiffre text-[24px] font-semibold text-ink-muted">kg</span>
        </span>
      </Link>
      <div className="flex flex-col items-end gap-1 pb-1.5">
        <span className="text-[13px] tracking-[0.06em] text-ink-muted uppercase">Cible</span>
        <span className="chiffre text-[24px] font-semibold">{formatCible(cible, "kg")}</span>
      </div>
    </CardInk>
  )
}

function Tuile({ id, mesures, reglages, aujourdhui }: Props & { id: "taille" | "mg" }) {
  const m = metrique(id)
  const derniere = derniereValeur(mesures, m.champ)
  const cible = cibleDe(id, reglages)
  const atteinte = derniere ? dansLaCible(derniere.valeur, cible) : false
  const date = derniere ? mention(derniere.date, aujourdhui) : null

  return (
    <Card className="gap-1.5">
      <span className="etiquette">{id === "taille" ? "Tour de taille" : "Masse grasse"}</span>
      <span className="flex items-baseline gap-1">
        <span className="chiffre text-[32px] font-bold">
          {derniere ? formatSouple(derniere.valeur) : "—"}
        </span>
        <span className="chiffre text-[16px] font-semibold text-muted-foreground">{m.unite}</span>
      </span>
      <span className={atteinte ? "text-[13px] font-medium text-positive" : "text-[13px] text-muted-foreground"}>
        {atteinte ? "Dans la cible " : "Cible "}
        {formatCible(cible, m.unite)}
        {date ? ` · ${date}` : ""}
      </span>
    </Card>
  )
}

export function TuilesMesures(props: Props) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Tuile id="taille" {...props} />
      <Tuile id="mg" {...props} />
    </div>
  )
}
