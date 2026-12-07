"use client"

import { useOptimistic, useTransition } from "react"
import { toast } from "sonner"
import { definirSeance } from "@/app/actions/seances"
import { useHorsLigne } from "@/components/hors-ligne"
import { Card, CardHeader, CardTitle } from "@/components/ui/card"
import { seancePrevue, typeSuivant } from "@/lib/calculs"
import { INITIALES_JOURS, NOMS_JOURS, numeroDuJour } from "@/lib/dates"
import type { TypeSeance } from "@/lib/programme"
import type { Seance } from "@/lib/types"
import { cn } from "@/lib/utils"

interface Props {
  /** Les sept dates de la semaine, du lundi au dimanche. */
  semaine: string[]
  seances: Seance[]
  aujourdhui: string
  objectif: number
}

type Changement = { date: string; type: TypeSeance | null }

function appliquer(seances: Seance[], { date, type }: Changement): Seance[] {
  const autres = seances.filter((seance) => seance.date !== date)
  return type === null ? autres : [...autres, { date, type }]
}

export function SemaineSeances({ semaine, seances, aujourdhui, objectif }: Props) {
  const [affichees, changer] = useOptimistic(seances, appliquer)
  const [, demarrer] = useTransition()
  const horsLigne = useHorsLigne()
  const parDate = new Map(affichees.map((seance) => [seance.date, seance.type]))
  const faites = affichees.length

  function appuyer(date: string) {
    const type = typeSuivant(parDate.get(date) ?? null)
    demarrer(async () => {
      // Affichage immédiat ; l'état réel revient avec la réponse du serveur.
      changer({ date, type })
      const resultat = await definirSeance({ date, type })
      if (!resultat.ok) toast.error(resultat.erreur)
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Séances de la semaine</CardTitle>
        <span
          className={cn(
            "chiffre text-[22px] font-semibold",
            faites >= objectif ? "text-positive" : "text-foreground"
          )}
          aria-label={`${faites} séances faites sur ${objectif}`}
        >
          {faites} / {objectif}
        </span>
      </CardHeader>
      <div className="grid grid-cols-7 gap-1.5">
        {semaine.map((date, indice) => {
          const faite = parDate.get(date) ?? null
          const prevue = seancePrevue(date)
          const estAujourdhui = date === aujourdhui
          const futur = date > aujourdhui
          const jour = `${NOMS_JOURS[indice]} ${numeroDuJour(date)}`
          const etat = faite
            ? `séance ${faite} faite`
            : prevue
              ? `séance ${prevue} prévue`
              : "repos"
          return (
            <button
              key={date}
              type="button"
              disabled={futur || horsLigne}
              aria-label={`${jour}, ${etat}`}
              aria-current={estAujourdhui ? "date" : undefined}
              onClick={() => appuyer(date)}
              className={cn(
                "flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-md border border-border bg-card outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-default",
                estAujourdhui && "border-2 border-primary",
                faite && "border-primary bg-primary text-primary-foreground",
                estAujourdhui && faite && "ring-2 ring-primary ring-offset-2 ring-offset-card"
              )}
            >
              <span
                className={cn(
                  "text-xs",
                  faite ? "text-primary-foreground/80" : "text-muted-foreground"
                )}
              >
                {INITIALES_JOURS[indice]} {numeroDuJour(date)}
              </span>
              <span
                className={cn(
                  "chiffre text-[20px] font-bold",
                  !faite && estAujourdhui && "text-primary",
                  !faite && !estAujourdhui && "text-muted-foreground/70"
                )}
              >
                {faite ?? prevue ?? "·"}
              </span>
            </button>
          )
        })}
      </div>
    </Card>
  )
}
