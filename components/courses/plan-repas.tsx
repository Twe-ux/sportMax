"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useHorsLigne } from "@/components/hors-ligne"
import { FeuilleRepas } from "@/components/repas/feuille-repas"
import { Squelette } from "@/components/squelette"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardTitle } from "@/components/ui/card"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { appelerClaude } from "@/lib/client-claude"
import { trouverProduit } from "@/lib/courses"
import { formatDateCourte, formatDateLongue } from "@/lib/dates"
import { formatNombre, formatSouple } from "@/lib/format"
import type { JourPlan, RepasPlan } from "@/lib/schemas"
import { libelleMoment } from "@/lib/types"

export interface PlanAffiche {
  date_debut: string
  nb_jours: number
  jours: JourPlan[]
}

interface Props {
  plan: PlanAffiche | null
  aujourdhui: string
  /** Produits en stock, pour proposer « Un ingrédient est-il terminé ? ». */
  enStock: { id: string; nom: string }[]
}

const DUREES = [3, 5, 7] as const

function enListe(repas: RepasPlan): string {
  return repas.ingredients.map((i) => (i.quantite ? `${i.nom} (${i.quantite})` : i.nom)).join(", ")
}

export function PlanRepas({ plan, aujourdhui, enStock }: Props) {
  const [nbJours, setNbJours] = useState<(typeof DUREES)[number]>(5)
  const [generation, setGeneration] = useState(false)
  const [confirmation, setConfirmation] = useState(false)
  const [remplacement, setRemplacement] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [aAjouter, setAAjouter] = useState<RepasPlan | null>(null)
  const [feuilleOuverte, setFeuilleOuverte] = useState(false)
  const horsLigne = useHorsLigne()
  const router = useRouter()

  async function preparer() {
    setConfirmation(false)
    setGeneration(true)
    setErreur(null)
    // Le serveur se donne 60 s pour cette route.
    const reponse = await appelerClaude<{ ok: true }>("/api/repas/plan", { nb_jours: nbJours }, 65_000)
    if (reponse.ok) {
      router.refresh()
      toast.success("Plan et liste de courses prêts")
    } else {
      setErreur(`${reponse.erreur} Tu peux réessayer, ou ajouter des articles à la main.`)
    }
    setGeneration(false)
  }

  async function remplacer(date: string, repas: RepasPlan) {
    const cle = `${date}:${repas.moment}`
    setRemplacement(cle)
    const reponse = await appelerClaude<{ ok: true }>("/api/repas/plan/remplacer", {
      date,
      moment: repas.moment,
    })
    if (reponse.ok) {
      router.refresh()
      toast.success("Repas remplacé, liste de courses ajustée")
    } else {
      toast.error(reponse.erreur)
    }
    setRemplacement(null)
  }

  const choixDuree = (
    <ToggleGroup
      type="single"
      value={String(nbJours)}
      onValueChange={(valeur) => {
        if (valeur) setNbJours(Number(valeur) as (typeof DUREES)[number])
      }}
      aria-label="Nombre de jours du plan"
    >
      {DUREES.map((duree) => (
        <ToggleGroupItem key={duree} value={String(duree)} disabled={generation}>
          {duree} jours
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )

  return (
    <Card>
      <CardTitle>Plan de repas</CardTitle>

      {generation ? (
        <div className="flex flex-col gap-2" role="status">
          <p className="text-[15px]">
            Claude prépare ton plan sur {nbJours} jours et la liste de courses. Cela peut prendre
            jusqu&apos;à une minute.
          </p>
          <Squelette hauteur={52} />
          <Squelette hauteur={52} />
          <Squelette hauteur={52} />
        </div>
      ) : plan ? (
        <>
          <CardDescription>
            Du {formatDateCourte(plan.jours[0].date)} au{" "}
            {formatDateCourte(plan.jours[plan.jours.length - 1].date)}, à partir de ce que tu as
            en stock.
          </CardDescription>
          <div className="flex flex-col divide-y divide-border border-y border-border">
            {plan.jours.map((jour, indice) => {
              const kcal = jour.repas.reduce((somme, r) => somme + r.kcal, 0)
              const proteines = jour.repas.reduce((somme, r) => somme + r.proteines_g, 0)
              const estAujourdhui = jour.date === aujourdhui
              const ouvertParDefaut = plan.jours.some((j) => j.date === aujourdhui)
                ? estAujourdhui
                : indice === 0
              return (
                <details key={jour.date} className="group" open={ouvertParDefaut}>
                  <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0 text-[17px] leading-tight font-semibold">
                      {formatDateLongue(jour.date)}
                      {estAujourdhui ? " · aujourd'hui" : ""}
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-muted-foreground">
                      <span className="chiffre text-[17px] font-semibold whitespace-nowrap">
                        {formatNombre(kcal)} kcal · {formatSouple(proteines)} g
                      </span>
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        className="size-5 transition-transform group-open:rotate-180"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </span>
                  </summary>
                  <ul className="flex flex-col gap-3 pb-3">
                    {jour.repas.map((repas) => {
                      const cle = `${jour.date}:${repas.moment}`
                      return (
                        <li key={repas.moment} className="flex flex-col gap-1">
                          <span className="etiquette">{libelleMoment(repas.moment)}</span>
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="text-base leading-snug font-semibold">
                              {repas.titre}
                            </span>
                            <span className="chiffre shrink-0 text-[16px] font-semibold text-muted-foreground">
                              {formatNombre(repas.kcal)} kcal · {formatSouple(repas.proteines_g)} g
                            </span>
                          </div>
                          <p className="text-[14px] leading-snug text-muted-foreground">
                            {repas.description} {enListe(repas)}.
                          </p>
                          <div className="flex flex-wrap gap-2 pt-1">
                            <Button
                              variant="accent"
                              className="px-3"
                              disabled={remplacement !== null || horsLigne}
                              aria-label={`Proposer autre chose : ${libelleMoment(repas.moment)}, ${formatDateLongue(jour.date)}`}
                              onClick={() => remplacer(jour.date, repas)}
                            >
                              {remplacement === cle ? "Claude cherche…" : "Proposer autre chose"}
                            </Button>
                            {estAujourdhui ? (
                              <Button
                                variant="outline"
                                className="px-3"
                                aria-label={`Ajouter au journal : ${repas.titre}`}
                                onClick={() => {
                                  setAAjouter(repas)
                                  setFeuilleOuverte(true)
                                }}
                              >
                                Ajouter au journal
                              </Button>
                            ) : null}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </details>
              )
            })}
          </div>
        </>
      ) : (
        <CardDescription>
          Claude compose des repas qui respectent tes objectifs en utilisant d&apos;abord ce que
          tu as en stock, puis en déduit la liste de courses.
        </CardDescription>
      )}

      {erreur ? (
        <p role="alert" className="text-[15px]">
          {erreur}
        </p>
      ) : null}

      {choixDuree}
      <Button
        variant={plan ? "outline" : "default"}
        size={plan ? "default" : "md"}
        disabled={generation || horsLigne}
        onClick={() => (plan ? setConfirmation(true) : preparer())}
      >
        {generation ? "Préparation en cours…" : plan ? "Refaire un plan" : "Préparer mes courses"}
      </Button>

      <AlertDialog open={confirmation} onOpenChange={setConfirmation}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Refaire un plan ?</AlertDialogTitle>
            <AlertDialogDescription>
              Le plan actuel sera remplacé par un nouveau plan de {nbJours} jours. Les articles du
              plan pas encore achetés quitteront la liste ; les articles cochés ou ajoutés à la
              main restent.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                void preparer()
              }}
            >
              Refaire le plan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {aAjouter ? (
        <FeuilleRepas
          ouvert={feuilleOuverte}
          onOuvertChange={setFeuilleOuverte}
          moment={aAjouter.moment}
          prerempli={{
            description: `${aAjouter.titre} : ${enListe(aAjouter)}`.slice(0, 500),
            kcal: aAjouter.kcal,
            proteines_g: aAjouter.proteines_g,
          }}
          ingredients={aAjouter.ingredients.flatMap((ingredient) => {
            const produit = trouverProduit(ingredient.nom, enStock)
            return produit ? [{ id: produit.id, nom: produit.nom }] : []
          })}
        />
      ) : null}
    </Card>
  )
}
