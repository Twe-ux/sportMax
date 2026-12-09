"use client"

import { useOptimistic, useTransition } from "react"
import { toast } from "sonner"
import { definirSeance } from "@/app/actions/seances"
import { useHorsLigne } from "@/components/hors-ligne"
import { Etiquette, Section } from "@/components/section"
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
    <Section>
      <div className="flex items-baseline justify-between gap-3">
        <Etiquette titre domaine="seances">Séances</Etiquette>
        <span
          className="text-[15px] text-muted-foreground"
          aria-label={`${faites} séances faites sur ${objectif} cette semaine`}
        >
          <strong
            className={cn("font-semibold", faites >= objectif ? "text-positive" : "text-foreground")}
          >
            {faites} / {objectif}
          </strong>{" "}
          cette semaine
        </span>
      </div>
      <div className="grid grid-cols-7 justify-items-center gap-1">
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
              className="group flex flex-col items-center gap-1.5 rounded-xl outline-none disabled:cursor-default"
            >
              <span
                className={cn(
                  "text-xs",
                  estAujourdhui ? "font-semibold text-foreground" : "text-muted-foreground"
                )}
              >
                {INITIALES_JOURS[indice]} {numeroDuJour(date)}
              </span>
              <span
                className={cn(
                  "chiffre flex size-11 items-center justify-center rounded-full text-[20px] font-bold group-focus-visible:ring-[3px] group-focus-visible:ring-ring/50",
                  faite
                    ? "bg-seances text-primary-foreground"
                    : estAujourdhui
                      ? "border-2 border-seances text-seances"
                      : "bg-muted text-muted-foreground"
                )}
              >
                {faite ?? prevue ?? ""}
              </span>
            </button>
          )
        })}
      </div>
    </Section>
  )
}
