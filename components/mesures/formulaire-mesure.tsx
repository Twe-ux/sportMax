"use client"

import { useState, useTransition, type FormEvent } from "react"
import { toast } from "sonner"
import { enregistrerMesure } from "@/app/actions/mesures"
import { useHorsLigne } from "@/components/hors-ligne"
import { Button } from "@/components/ui/button"
import { Card, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { parseDecimal } from "@/lib/format"

const VIDE = { poids: "", taille: "", mg: "" }

/** Renvoie `undefined` si le champ contient autre chose qu'un nombre. */
function lire(texte: string): number | null | undefined {
  if (texte.trim() === "") return null
  return parseDecimal(texte) ?? undefined
}

export function FormulaireMesure({ aujourdhui }: { aujourdhui: string }) {
  const [champs, setChamps] = useState(VIDE)
  const [date, setDate] = useState(aujourdhui)
  const [enCours, demarrer] = useTransition()
  const horsLigne = useHorsLigne()

  function soumettre(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    const poids_kg = lire(champs.poids)
    const tour_taille_cm = lire(champs.taille)
    const masse_grasse_pct = lire(champs.mg)
    if (poids_kg === undefined || tour_taille_cm === undefined || masse_grasse_pct === undefined) {
      toast.error("Une valeur n'est pas un nombre. Exemple : 73,4")
      return
    }
    if (poids_kg === null && tour_taille_cm === null && masse_grasse_pct === null) {
      toast.error("Renseigne au moins une valeur.")
      return
    }
    demarrer(async () => {
      const resultat = await enregistrerMesure({ date, poids_kg, tour_taille_cm, masse_grasse_pct })
      if (resultat.ok) {
        setChamps(VIDE)
        toast.success("Mesure enregistrée")
      } else {
        // La saisie reste dans le formulaire : rien n'est perdu.
        toast.error(resultat.erreur)
      }
    })
  }

  const champ = (cle: keyof typeof VIDE) => ({
    value: champs[cle],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setChamps((actuels) => ({ ...actuels, [cle]: e.target.value })),
    inputMode: "decimal" as const,
    autoComplete: "off",
  })

  return (
    <Card>
      <CardTitle>Nouvelle mesure</CardTitle>
      <form onSubmit={soumettre} className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-2.5">
          <Label>
            Poids (kg)
            <Input {...champ("poids")} placeholder="73,4" />
          </Label>
          <Label>
            Tour de taille (cm)
            <Input {...champ("taille")} placeholder="au nombril" />
          </Label>
          <Label>
            Masse grasse (%)
            <Input {...champ("mg")} placeholder="facultatif" />
          </Label>
          <Label>
            Date
            <Input
              type="date"
              value={date}
              max={aujourdhui}
              required
              onChange={(e) => setDate(e.target.value)}
              className="appearance-none"
            />
          </Label>
        </div>
        <Button type="submit" size="md" disabled={enCours || horsLigne}>
          {enCours ? "Enregistrement…" : "Enregistrer la mesure"}
        </Button>
      </form>
    </Card>
  )
}
