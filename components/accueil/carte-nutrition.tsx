"use client"

import { useOptimistic, useTransition } from "react"
import { toast } from "sonner"
import { ajoutRapideProteines } from "@/app/actions/repas"
import { Anneau } from "@/components/anneau"
import { useHorsLigne } from "@/components/hors-ligne"
import { Button } from "@/components/ui/button"
import { Etiquette, Section } from "@/components/section"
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
    <Section>
      <Etiquette titre domaine="nutrition">Nutrition</Etiquette>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex items-center gap-2.5">
          <Anneau
            valeur={affiches.proteines_g}
            objectif={objectifProteines}
            label="Protéines du jour"
            couleur={affiches.proteines_g >= objectifProteines ? "var(--positive)" : undefined}
          />
          <div className="flex min-w-0 flex-col">
            <span className="text-[13px] text-muted-foreground">Protéines</span>
            <span className="chiffre text-[28px] leading-[1.05] font-bold">
              {formatSouple(affiches.proteines_g)} g
            </span>
            <span className="text-[13px] text-muted-foreground">
              sur {formatNombre(objectifProteines)} g
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Anneau valeur={affiches.kcal} objectif={objectifKcal} label="Calories du jour" />
          <div className="flex min-w-0 flex-col">
            <span className="text-[13px] text-muted-foreground">Calories</span>
            <span className="chiffre text-[28px] leading-[1.05] font-bold">
              {formatNombre(affiches.kcal)}
            </span>
            <span className="text-[13px] text-muted-foreground">
              sur {formatNombre(objectifKcal)} kcal
            </span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="flex-1 text-sm text-muted-foreground">Ajout de protéines</span>
        {AJOUTS.map((grammes) => (
          <Button
            key={grammes}
            variant="nutrition"
            className="px-3 text-[15px]"
            disabled={horsLigne}
            onClick={() => appuyer(grammes)}
            aria-label={`Ajouter ${grammes} grammes de protéines`}
          >
            +{grammes} g
          </Button>
        ))}
      </div>
    </Section>
  )
}
