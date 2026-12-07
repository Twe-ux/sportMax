"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { terminerSeance } from "@/app/actions/seances"
import { EnTete } from "@/components/en-tete"
import { useHorsLigne } from "@/components/hors-ligne"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { parseDecimal, versSaisie } from "@/lib/format"
import {
  PROGRAMME,
  REGLE_PROGRESSION,
  REPOS,
  TYPES_SEANCE,
  type TypeSeance,
} from "@/lib/programme"

interface Props {
  dateLongue: string
  typeInitial: TypeSeance
  /** Dernière charge connue par exercice. */
  charges: Record<string, number>
  /** Séance déjà notée aujourd'hui, le cas échéant. */
  faiteAujourdhui: TypeSeance | null
}

export function VueSeance({ dateLongue, typeInitial, charges, faiteAujourdhui }: Props) {
  const [type, setType] = useState<TypeSeance>(typeInitial)
  const [saisies, setSaisies] = useState<Record<string, string>>({})
  const [enCours, demarrer] = useTransition()
  const horsLigne = useHorsLigne()
  const router = useRouter()

  const valeur = (id: string) => saisies[id] ?? versSaisie(charges[id])

  function terminer() {
    const modifiees: { exercice_id: string; charge_kg: number }[] = []
    for (const exercice of PROGRAMME[type]) {
      if (exercice.poidsDuCorps) continue
      const texte = valeur(exercice.id).trim()
      if (texte === "") continue
      const charge = parseDecimal(texte)
      if (charge === null || charge < 0 || charge >= 1000) {
        toast.error(`Charge invalide pour « ${exercice.nom} ». Exemple : 62,5`)
        return
      }
      if (charge !== charges[exercice.id]) {
        modifiees.push({ exercice_id: exercice.id, charge_kg: charge })
      }
    }
    demarrer(async () => {
      const resultat = await terminerSeance({ type, charges: modifiees })
      if (resultat.ok) {
        toast.success(`Séance ${type} enregistrée`)
        router.push("/")
      } else {
        toast.error(resultat.erreur)
      }
    })
  }

  return (
    <>
      <EnTete titre={`Séance ${type}`} surtitre={`${dateLongue}, corps entier`} />

      <ToggleGroup
        type="single"
        value={type}
        onValueChange={(choix) => {
          if (choix) setType(choix as TypeSeance)
        }}
        aria-label="Séance affichée"
      >
        {TYPES_SEANCE.map((t) => (
          <ToggleGroupItem key={t} value={t}>
            Séance {t}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <Card className="gap-0 py-1">
        <div className="grid grid-cols-[minmax(0,1fr)_76px_84px] items-center gap-2 border-b border-border py-2.5">
          <span className="etiquette">Exercice</span>
          <span className="etiquette">Séries</span>
          <span className="etiquette text-right">Charge (kg)</span>
        </div>
        <ul className="flex flex-col divide-y divide-border">
          {PROGRAMME[type].map((exercice) => (
            <li
              key={exercice.id}
              className="grid min-h-[60px] grid-cols-[minmax(0,1fr)_76px_84px] items-center gap-2 py-2"
            >
              <span className="text-base leading-tight font-medium">{exercice.nom}</span>
              <span className="chiffre text-[19px] font-semibold">{exercice.series}</span>
              {exercice.poidsDuCorps ? (
                <span className="text-right text-[13px] leading-tight text-muted-foreground">
                  poids du corps
                </span>
              ) : (
                <Input
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="—"
                  aria-label={`Charge en kilos, ${exercice.nom}`}
                  value={valeur(exercice.id)}
                  onChange={(e) =>
                    setSaisies((actuelles) => ({ ...actuelles, [exercice.id]: e.target.value }))
                  }
                  className="chiffre text-right text-[19px] font-semibold"
                />
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card className="gap-1.5 text-[15px] text-muted-foreground">
        <p>{REPOS}</p>
        <p>{REGLE_PROGRESSION}</p>
      </Card>

      {faiteAujourdhui ? (
        <p className="text-center text-[15px] text-muted-foreground" role="status">
          Séance {faiteAujourdhui} déjà notée aujourd&apos;hui.
        </p>
      ) : null}

      <Button size="lg" onClick={terminer} disabled={enCours || horsLigne}>
        {enCours
          ? "Enregistrement…"
          : faiteAujourdhui
            ? `Mettre à jour : séance ${type}`
            : `Terminer la séance ${type}`}
      </Button>
    </>
  )
}
