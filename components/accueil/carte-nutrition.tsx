"use client"

import { useOptimistic, useTransition } from "react"
import { toast } from "sonner"
import { ajoutRapideProteines } from "@/app/actions/repas"
import { BarreProgression } from "@/components/barre-progression"
import { useHorsLigne } from "@/components/hors-ligne"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle } from "@/components/ui/card"
import { kcalPourProteines } from "@/lib/calculs"
import { formatNombre, formatSouple } from "@/lib/format"

interface Totaux {
  kcal: number
  proteines_g: number
}

interface Props {
  totaux: Totaux
  objectifKcal: number
  objectifProteines: number
}

const AJOUTS = [10, 20, 30] as const

function ajouter(totaux: Totaux, grammes: number): Totaux {
  return {
    kcal: totaux.kcal + kcalPourProteines(grammes),
    proteines_g: totaux.proteines_g + grammes,
  }
}

export function CarteNutrition({ totaux, objectifKcal, objectifProteines }: Props) {
  const [affiches, ajouterOptimiste] = useOptimistic(totaux, ajouter)
  const [, demarrer] = useTransition()
  const horsLigne = useHorsLigne()

  function appuyer(grammes: (typeof AJOUTS)[number]) {
    demarrer(async () => {
      ajouterOptimiste(grammes)
      const resultat = await ajoutRapideProteines(grammes)
      if (!resultat.ok) toast.error(resultat.erreur)
    })
  }

  return (
    <Card className="gap-3">
      <div className="flex flex-col gap-2">
        <CardHeader>
          <CardTitle>Protéines</CardTitle>
          <span className="chiffre text-[22px] font-semibold">
            {formatSouple(affiches.proteines_g)} / {formatNombre(objectifProteines)} g
          </span>
        </CardHeader>
        <BarreProgression
          valeur={affiches.proteines_g}
          objectif={objectifProteines}
          label="Protéines du jour"
          cible
        />
      </div>
      <div className="grid grid-cols-3 gap-2">
        {AJOUTS.map((grammes) => (
          <Button
            key={grammes}
            variant="outline"
            disabled={horsLigne}
            onClick={() => appuyer(grammes)}
            aria-label={`Ajouter ${grammes} grammes de protéines`}
          >
            +{grammes} g
          </Button>
        ))}
      </div>
      <div className="flex flex-col gap-2 border-t border-border pt-3">
        <CardHeader>
          <CardTitle>Calories</CardTitle>
          <span className="chiffre text-[22px] font-semibold">
            {formatNombre(affiches.kcal)} / {formatNombre(objectifKcal)} kcal
          </span>
        </CardHeader>
        <BarreProgression valeur={affiches.kcal} objectif={objectifKcal} label="Calories du jour" />
      </div>
    </Card>
  )
}
