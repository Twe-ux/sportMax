"use client"

import { useState, useTransition, type FormEvent } from "react"
import { toast } from "sonner"
import { enregistrerObjectifs } from "@/app/actions/reglages"
import { useHorsLigne } from "@/components/hors-ligne"
import { Etiquette, Filet, Section } from "@/components/section"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { parseDecimal, versSaisie } from "@/lib/format"
import type { Reglages } from "@/lib/types"

const SEANCES = [1, 2, 3, 4, 5, 6, 7] as const

type Cle =
  | "poidsMin"
  | "poidsMax"
  | "tailleMin"
  | "tailleMax"
  | "mgMin"
  | "mgMax"
  | "kcal"
  | "proteines"

function initial(reglages: Reglages): Record<Cle, string> {
  return {
    poidsMin: versSaisie(Number(reglages.cible_poids_min)),
    poidsMax: versSaisie(Number(reglages.cible_poids_max)),
    tailleMin: versSaisie(Number(reglages.cible_taille_min)),
    tailleMax: versSaisie(Number(reglages.cible_taille_max)),
    mgMin: versSaisie(Number(reglages.cible_mg_min)),
    mgMax: versSaisie(Number(reglages.cible_mg_max)),
    kcal: versSaisie(reglages.objectif_kcal),
    proteines: versSaisie(reglages.objectif_proteines_g),
  }
}

export function FormulaireObjectifs({ reglages }: { reglages: Reglages }) {
  const [champs, setChamps] = useState(() => initial(reglages))
  const [seances, setSeances] = useState(reglages.seances_par_semaine)
  const [enCours, demarrer] = useTransition()
  const horsLigne = useHorsLigne()

  function soumettre(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    const nombres = Object.fromEntries(
      Object.entries(champs).map(([cle, texte]) => [cle, parseDecimal(texte)])
    ) as Record<Cle, number | null>
    if (Object.values(nombres).some((n) => n === null)) {
      toast.error("Tous les champs attendent un nombre. Exemple : 71,5")
      return
    }
    const n = nombres as Record<Cle, number>
    demarrer(async () => {
      const resultat = await enregistrerObjectifs({
        poids: { min: n.poidsMin, max: n.poidsMax },
        taille: { min: n.tailleMin, max: n.tailleMax },
        mg: { min: n.mgMin, max: n.mgMax },
        objectif_kcal: Math.round(n.kcal),
        objectif_proteines_g: Math.round(n.proteines),
        seances_par_semaine: seances,
      })
      if (resultat.ok) toast.success("Objectifs enregistrés")
      else toast.error(resultat.erreur)
    })
  }

  const champ = (cle: Cle, entier = false) => ({
    value: champs[cle],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setChamps((actuels) => ({ ...actuels, [cle]: e.target.value })),
    inputMode: entier ? ("numeric" as const) : ("decimal" as const),
    autoComplete: "off",
    required: true,
    className: "chiffre text-center text-[20px] font-semibold",
  })

  const plage = (titre: string, unite: string, min: Cle, max: Cle) => (
    <fieldset className="grid grid-cols-[minmax(0,1fr)_76px_76px] items-end gap-2.5">
      <legend className="sr-only">
        {titre} ({unite})
      </legend>
      <span className="pb-2.5 text-base">
        {titre} <span className="text-muted-foreground">({unite})</span>
      </span>
      <Label>
        de
        <Input {...champ(min)} aria-label={`${titre}, minimum en ${unite}`} />
      </Label>
      <Label>
        à
        <Input {...champ(max)} aria-label={`${titre}, maximum en ${unite}`} />
      </Label>
    </fieldset>
  )

  return (
    <form onSubmit={soumettre} className="flex flex-col gap-4">
      <Section>
        <Etiquette titre domaine="mesures">Mesures : zones cibles</Etiquette>
        {plage("Poids", "kg", "poidsMin", "poidsMax")}
        {plage("Tour de taille", "cm", "tailleMin", "tailleMax")}
        {plage("Masse grasse", "%", "mgMin", "mgMax")}
      </Section>
      <Filet />
      <Section>
        <Etiquette titre domaine="seances">Séances par semaine</Etiquette>
        <ToggleGroup
          type="single"
          value={String(seances)}
          onValueChange={(choix) => {
            if (choix) setSeances(Number(choix))
          }}
          aria-label="Nombre de séances par semaine"
        >
          {SEANCES.map((nombre) => (
            <ToggleGroupItem key={nombre} value={String(nombre)} className="chiffre text-[20px]">
              {nombre}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Section>
      <Filet />
      <Section>
        <Etiquette titre domaine="nutrition">Nutrition : objectifs par jour</Etiquette>
        <div className="grid grid-cols-2 gap-2.5">
          <Label>
            Calories (kcal)
            <Input {...champ("kcal", true)} />
          </Label>
          <Label>
            Protéines (g)
            <Input {...champ("proteines", true)} />
          </Label>
        </div>
      </Section>
      <Button type="submit" size="lg" className="mt-1" disabled={enCours || horsLigne}>
        {enCours ? "Enregistrement…" : "Enregistrer mes objectifs"}
      </Button>
    </form>
  )
}
