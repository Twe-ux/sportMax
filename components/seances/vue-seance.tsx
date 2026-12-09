"use client"

import { useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { PlayIcon } from "lucide-react"
import { toast } from "sonner"
import { terminerSeance } from "@/app/actions/seances"
import { EnTete } from "@/components/en-tete"
import { useHorsLigne } from "@/components/hors-ligne"
import { Etiquette, Filet } from "@/components/section"
import { FigureExercice } from "@/components/seances/figure-exercice"
import { ProgressionCharge } from "@/components/seances/progression-charge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { PointCharge } from "@/lib/calculs"
import type { DateISO } from "@/lib/dates"
import { parseDecimal, versSaisie } from "@/lib/format"
import {
  PROGRAMME,
  REGLE_PROGRESSION,
  REPOS,
  TYPES_SEANCE,
  type TypeSeance,
} from "@/lib/programme"
import { cn } from "@/lib/utils"

interface Props {
  aujourdhui: DateISO
  dateLongue: string
  typeInitial: TypeSeance
  /** Dernière charge connue par exercice. */
  charges: Record<string, number>
  /** Toutes les charges notées par exercice, de la plus ancienne à la plus récente. */
  historique: Record<string, PointCharge[]>
  /** Séance déjà notée aujourd'hui, le cas échéant. */
  faiteAujourdhui: TypeSeance | null
}

export function VueSeance({
  aujourdhui,
  dateLongue,
  typeInitial,
  charges,
  historique,
  faiteAujourdhui,
}: Props) {
  const [type, setType] = useState<TypeSeance>(typeInitial)
  const [choisi, setChoisi] = useState<string | null>(null)
  const [saisies, setSaisies] = useState<Record<string, string>>({})
  const [enCours, demarrer] = useTransition()
  const horsLigne = useHorsLigne()
  const router = useRouter()
  const vedette = useRef<HTMLElement>(null)

  const exercices = PROGRAMME[type]
  const actif = exercices.find((exercice) => exercice.id === choisi) ?? exercices[0]
  const rang = exercices.indexOf(actif) + 1
  const valeur = (id: string) => saisies[id] ?? versSaisie(charges[id])

  function montrer(id: string) {
    setChoisi(id)
    vedette.current?.scrollIntoView({ block: "nearest" })
  }

  function terminer() {
    const modifiees: { exercice_id: string; charge_kg: number }[] = []
    for (const exercice of exercices) {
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
      <EnTete titre="Séances" surtitre={`${dateLongue}, corps entier`} />

      <ToggleGroup
        type="single"
        value={type}
        onValueChange={(choix) => {
          if (choix) {
            setType(choix as TypeSeance)
            setChoisi(null)
          }
        }}
        aria-label="Séance affichée"
      >
        {TYPES_SEANCE.map((t) => (
          <ToggleGroupItem key={t} value={t}>
            Séance {t}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <section
        ref={vedette}
        aria-label={`Exercice affiché : ${actif.nom}`}
        className="flex scroll-mt-4 flex-col gap-3"
      >
        <div className="flex items-center gap-4">
          <div className="flex size-[124px] shrink-0 items-center justify-center rounded-full bg-muted">
            <FigureExercice key={actif.id} id={actif.id} nom={actif.nom} />
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <Etiquette domaine="seances">
              Exercice {rang} sur {exercices.length}
            </Etiquette>
            <h2 className="chiffre text-[28px] font-bold uppercase">{actif.nom}</h2>
            <span className="text-muted-foreground">
              {actif.series}
              {actif.poidsDuCorps ? " · poids du corps" : ""}
            </span>
          </div>
        </div>
        <ul className="flex list-disc flex-col gap-0.5 pl-5 text-[15px] text-muted-foreground">
          {actif.consignes.map((consigne) => (
            <li key={consigne}>{consigne}</li>
          ))}
        </ul>
        {actif.poidsDuCorps ? null : (
          <ProgressionCharge
            nom={actif.nom}
            points={historique[actif.id] ?? []}
            aujourdhui={aujourdhui}
          />
        )}
      </section>

      <ul className="flex flex-col" aria-label={`Exercices de la séance ${type}`}>
        {exercices.map((exercice) => {
          const affiche = exercice.id === actif.id
          return (
            <li
              key={exercice.id}
              className="flex min-h-[60px] items-center gap-3 border-t border-border"
            >
              <button
                type="button"
                aria-pressed={affiche}
                onClick={() => montrer(exercice.id)}
                className="flex min-h-[60px] min-w-0 flex-1 items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  className={cn(
                    "flex size-11 shrink-0 items-center justify-center rounded-full border-[1.5px] border-seances text-seances",
                    affiche && "bg-seances text-primary-foreground"
                  )}
                >
                  <PlayIcon aria-hidden="true" className="size-4 fill-current" />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="sr-only">Voir le mouvement : </span>
                  <span className="leading-tight font-medium">{exercice.nom}</span>
                  <span className="text-sm text-muted-foreground">{exercice.series}</span>
                </span>
              </button>
              {exercice.poidsDuCorps ? (
                <span className="w-[92px] shrink-0 text-right text-sm leading-tight text-muted-foreground">
                  poids du corps
                </span>
              ) : (
                <label className="flex shrink-0 items-baseline gap-1.5 text-sm text-muted-foreground">
                  <Input
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="—"
                    aria-label={`Charge en kilos, ${exercice.nom}`}
                    value={valeur(exercice.id)}
                    onChange={(e) =>
                      setSaisies((actuelles) => ({
                        ...actuelles,
                        [exercice.id]: e.target.value,
                      }))
                    }
                    className="chiffre w-[72px] px-2 text-center text-[20px] font-semibold"
                  />
                  kg
                </label>
              )}
            </li>
          )
        })}
      </ul>

      <Filet />

      <div className="flex flex-col gap-1 text-[15px] text-muted-foreground">
        <p>{REPOS}</p>
        <p>{REGLE_PROGRESSION}</p>
      </div>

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
