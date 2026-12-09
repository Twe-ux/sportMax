"use client"

import { useState } from "react"
import { FeuilleRepas } from "@/components/repas/feuille-repas"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { formatNombre, formatSouple } from "@/lib/format"
import { MOMENTS, type Moment, type Repas } from "@/lib/types"

/** « 380 kcal · 30 g » */
export function resumeValeurs(kcal: number, proteines: number): string {
  return `${formatNombre(kcal)} kcal · ${formatSouple(proteines)} g`
}

type Feuille = { moment: Moment; repas?: Repas }

export function VueJournal({ repas }: { repas: Repas[] }) {
  const [feuille, setFeuille] = useState<Feuille | null>(null)
  const [ouvert, setOuvert] = useState(false)

  function ouvrir(cible: Feuille) {
    setFeuille(cible)
    setOuvert(true)
  }

  return (
    <>
      <Card plate className="gap-0 border-t border-border py-0">
        {MOMENTS.map((moment) => {
          const lignes = repas.filter((r) => r.moment === moment.id)
          return (
            <section
              key={moment.id}
              aria-label={moment.label}
              className="flex flex-col border-b border-border py-1"
            >
              <div className="flex min-h-[52px] items-center justify-between gap-3">
                <h2 className="text-[17px] font-semibold">{moment.label}</h2>
                <Button
                  variant="nutrition"
                  aria-label={`Ajouter un repas : ${moment.label}`}
                  onClick={() => ouvrir({ moment: moment.id })}
                >
                  Ajouter
                </Button>
              </div>
              {lignes.length > 0 ? (
                <ul className="flex flex-col pb-1.5">
                  {lignes.map((ligne) => (
                    <li key={ligne.id}>
                      <button
                        type="button"
                        onClick={() => ouvrir({ moment: moment.id, repas: ligne })}
                        aria-label={`Modifier : ${ligne.description}`}
                        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-md py-1.5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      >
                        <span className="min-w-0 flex-1 text-[15px] leading-snug break-words">
                          {ligne.description}
                        </span>
                        <span className="chiffre shrink-0 text-[17px] font-semibold text-muted-foreground">
                          {resumeValeurs(ligne.kcal, Number(ligne.proteines_g))}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          )
        })}
      </Card>

      {feuille ? (
        <FeuilleRepas
          ouvert={ouvert}
          onOuvertChange={setOuvert}
          moment={feuille.moment}
          repas={feuille.repas}
        />
      ) : null}
    </>
  )
}
