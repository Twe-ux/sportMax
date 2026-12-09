"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { RecetteDuPlan } from "@/components/courses/recette-du-plan"
import { useHorsLigne } from "@/components/hors-ligne"
import { AlimentsExclus } from "@/components/repas/aliments-exclus"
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
import { Etiquette } from "@/components/section"
import { Card, CardDescription, CardHeader } from "@/components/ui/card"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { planRepetitif } from "@/lib/carte"
import { appelerClaude } from "@/lib/client-claude"
import { trouverProduit } from "@/lib/courses"
import {
  INITIALES_JOURS,
  formatDateCourte,
  formatDateLongue,
  indiceJour,
  numeroDuJour,
} from "@/lib/dates"
import { exclusionsTouchees, textesDeRecette } from "@/lib/exclusions"
import { formatNombre, formatSouple } from "@/lib/format"
import type { JourPlan, RepasPlan } from "@/lib/schemas"
import { libelleMoment, type AlimentExclu } from "@/lib/types"
import { cn } from "@/lib/utils"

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
  /** Allergies et aliments exclus en vigueur. */
  exclusions: AlimentExclu[]
}

const DUREES = [3, 5, 7] as const

function enListe(repas: RepasPlan): string {
  return repas.ingredients.map((i) => (i.quantite ? `${i.nom} (${i.quantite})` : i.nom)).join(", ")
}

export function PlanRepas({ plan, aujourdhui, enStock, exclusions }: Props) {
  const [nbJours, setNbJours] = useState<(typeof DUREES)[number]>(5)
  const [generation, setGeneration] = useState(false)
  const [confirmation, setConfirmation] = useState(false)
  const [remplacement, setRemplacement] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [aAjouter, setAAjouter] = useState<RepasPlan | null>(null)
  const [feuilleOuverte, setFeuilleOuverte] = useState(false)
  const [jourChoisi, setJourChoisi] = useState<string | null>(null)
  const horsLigne = useHorsLigne()
  const router = useRouter()

  async function preparer() {
    setConfirmation(false)
    setGeneration(true)
    setErreur(null)
    // Le serveur se donne 60 s pour cette route.
    const reponse = await appelerClaude<{ ok: true }>(
      "/api/repas/plan",
      { nb_jours: nbJours },
      65_000
    )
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

  // Jour affiché : celui choisi, sinon aujourd'hui s'il est au plan, sinon le premier.
  const jour = plan
    ? (plan.jours.find((j) => j.date === jourChoisi) ??
      plan.jours.find((j) => j.date === aujourdhui) ??
      plan.jours[0])
    : null
  const totalKcal = jour ? jour.repas.reduce((somme, r) => somme + r.kcal, 0) : 0
  const totalProteines = jour ? jour.repas.reduce((somme, r) => somme + r.proteines_g, 0) : 0
  const estAujourdhui = jour?.date === aujourdhui
  // Repas du plan qui contiennent un aliment exclu depuis (ou malgré) sa préparation.
  const exclusDe = (repas: RepasPlan) =>
    exclusionsTouchees(textesDeRecette(repas), exclusions).map((exclusion) => exclusion.nom)
  const repasConcernes = plan
    ? plan.jours.reduce(
        (somme, j) => somme + j.repas.filter((repas) => exclusDe(repas).length > 0).length,
        0
      )
    : 0

  return (
    <Card plate className="gap-3">
      <CardHeader>
        <Etiquette titre domaine="nutrition">
          Plan de repas
        </Etiquette>
        {plan && !generation ? (
          <span className="text-sm text-muted-foreground">
            du {formatDateCourte(plan.jours[0].date)} au{" "}
            {formatDateCourte(plan.jours[plan.jours.length - 1].date)}
          </span>
        ) : null}
      </CardHeader>

      {generation ? (
        <div className="flex flex-col gap-2" role="status">
          <p className="text-[15px]">
            Claude prépare ton plan sur {nbJours} jours et la liste de courses. Cela peut prendre
            jusqu&apos;à une minute.
          </p>
          <Squelette hauteur={58} />
          <Squelette hauteur={68} />
          <Squelette hauteur={68} />
        </div>
      ) : plan && jour ? (
        <>
          {repasConcernes > 0 ? (
            <p
              role="status"
              className="rounded-2xl bg-destructive/12 p-4 text-[15px] leading-snug text-destructive"
            >
              {repasConcernes === 1
                ? "1 repas de ce plan contient un aliment que tu as exclu."
                : `${repasConcernes} repas de ce plan contiennent un aliment que tu as exclu.`}{" "}
              Touche « Proposer autre chose » sur les repas signalés, ou « Refaire un plan ».
            </p>
          ) : null}
          {planRepetitif(plan.jours) ? (
            <p role="status" className="rounded-2xl bg-card p-4 text-[15px] leading-snug">
              {exclusions.length > 0
                ? "Ce plan sert plusieurs fois les mêmes plats. Tes aliments exclus laissent peut-être trop peu de plats différents ; sinon, touche « Refaire un plan » en bas."
                : "Ce plan sert les mêmes plats d'un jour à l'autre. Touche « Refaire un plan » en bas : chaque déjeuner et chaque dîner sera désormais un plat différent."}
            </p>
          ) : null}
          <ToggleGroup
            type="single"
            value={jour.date}
            onValueChange={(date) => {
              if (date) setJourChoisi(date)
            }}
            aria-label="Jour du plan affiché"
          >
            {plan.jours.map((j) => (
              <ToggleGroupItem
                key={j.date}
                value={j.date}
                aria-label={formatDateLongue(j.date)}
                className={cn(
                  "h-[58px] flex-col gap-0.5 rounded-2xl px-0",
                  j.date === aujourdhui && "border-primary"
                )}
              >
                <span className="text-[12px] leading-none font-semibold">
                  {INITIALES_JOURS[indiceJour(j.date)]}
                </span>
                <span className="chiffre text-[22px] font-bold">{numeroDuJour(j.date)}</span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          <div className="flex flex-col">
            <div className="flex items-end justify-between gap-3 border-b border-border pb-3">
              <h3 className="titre-carte min-w-0">
                {formatDateLongue(jour.date)}
                {estAujourdhui ? " · aujourd'hui" : ""}
              </h3>
              <span className="shrink-0 text-right text-sm leading-tight text-muted-foreground">
                <span className="chiffre text-[19px] font-semibold text-foreground">
                  {formatNombre(totalKcal)} kcal
                </span>
                <br />
                {formatSouple(totalProteines)} g de protéines
              </span>
            </div>
            {jour.repas.map((repas) => {
              const cle = `${jour.date}:${repas.moment}`
              return (
                <RecetteDuPlan
                  key={cle}
                  repas={repas}
                  enStock={enStock}
                  exclus={exclusDe(repas)}
                  actions={
                    <>
                      <Button
                        variant="nutrition"
                        className="px-4"
                        disabled={remplacement !== null || horsLigne}
                        aria-label={`Proposer autre chose : ${libelleMoment(repas.moment)}, ${formatDateLongue(jour.date)}`}
                        onClick={() => remplacer(jour.date, repas)}
                      >
                        {remplacement === cle ? "Claude cherche…" : "Proposer autre chose"}
                      </Button>
                      {estAujourdhui ? (
                        <Button
                          variant="outline"
                          className="px-4"
                          aria-label={`Ajouter au journal : ${repas.titre}`}
                          onClick={() => {
                            setAAjouter(repas)
                            setFeuilleOuverte(true)
                          }}
                        >
                          Ajouter au journal
                        </Button>
                      ) : null}
                    </>
                  }
                />
              )
            })}
          </div>
        </>
      ) : (
        <CardDescription>
          Claude compose des repas qui respectent tes objectifs en utilisant d&apos;abord ce que tu
          as en stock, puis en déduit la liste de courses.
        </CardDescription>
      )}

      {erreur ? (
        <p role="alert" className="text-[15px]">
          {erreur}
        </p>
      ) : null}

      <AlimentsExclus exclusions={exclusions} aujourdhui={aujourdhui} />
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
              plan pas encore achetés quitteront la liste ; les articles cochés ou ajoutés à la main
              restent.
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
