"use client"

import { useState } from "react"
import { CourbeMesure } from "@/components/mesures/courbe-mesure"
import { FormulaireMesure } from "@/components/mesures/formulaire-mesure"
import { HistoriqueMesures } from "@/components/mesures/historique-mesures"
import { Etiquette } from "@/components/section"
import { Card, CardHeader } from "@/components/ui/card"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  METRIQUES,
  cibleDe,
  formatCible,
  metrique,
  serie,
  type IdMetrique,
} from "@/lib/mesures"
import type { Mesure, Reglages } from "@/lib/types"

interface Props {
  mesures: Mesure[]
  reglages: Reglages
  aujourdhui: string
}

export function VueMesures({ mesures, reglages, aujourdhui }: Props) {
  const [choix, setChoix] = useState<IdMetrique>("poids")
  const actuelle = metrique(choix)
  const cible = cibleDe(choix, reglages)
  const points = serie(mesures, actuelle.champ)

  return (
    <>
      <ToggleGroup
        type="single"
        value={choix}
        onValueChange={(valeur) => {
          if (valeur) setChoix(valeur as IdMetrique)
        }}
        aria-label="Mesure affichée"
      >
        {METRIQUES.map((m) => (
          <ToggleGroupItem key={m.id} value={m.id}>
            {m.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <Card plate>
        <CardHeader>
          <Etiquette titre domaine="mesures">{actuelle.nom}</Etiquette>
          <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <span aria-hidden="true" className="size-3 rounded-[3px] bg-positive/25" />
            cible {formatCible(cible, actuelle.unite)}
          </span>
        </CardHeader>
        {points.length > 0 ? (
          <CourbeMesure
            key={choix}
            points={points}
            cible={cible}
            unite={actuelle.unite}
            nom={actuelle.nom}
          />
        ) : (
          <p className="flex h-[120px] items-center justify-center text-center text-[15px] text-muted-foreground">
            Pas encore de mesure : {actuelle.nom}.
            <br />
            La courbe apparaîtra dès la première saisie.
          </p>
        )}
      </Card>

      <FormulaireMesure aujourdhui={aujourdhui} />
      <HistoriqueMesures mesures={mesures} />
    </>
  )
}
