"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"
import { ajouterArticles } from "@/app/actions/courses"
import { useHorsLigne } from "@/components/hors-ligne"
import { AlimentsExclus } from "@/components/repas/aliments-exclus"
import { FeuilleRepas } from "@/components/repas/feuille-repas"
import { Squelette } from "@/components/squelette"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardTitle } from "@/components/ui/card"
import { appelerClaude } from "@/lib/client-claude"
import { formatNombre, formatSouple } from "@/lib/format"
import { libelleMoment, type AlimentExclu, type Idee, type ReponseIdees } from "@/lib/types"

type Etat =
  | { statut: "repos" }
  | { statut: "chargement" }
  | { statut: "erreur"; message: string }
  | { statut: "pret"; reponse: ReponseIdees }

function enListe(ingredients: Idee["ingredients"]): string {
  return ingredients.map((i) => (i.quantite ? `${i.nom} (${i.quantite})` : i.nom)).join(", ")
}

/** Description du repas pour le journal : « Titre : poulet (150 g), riz (60 g) ». */
function descriptionPour(idee: Idee): string {
  const detail = enListe(idee.ingredients)
  return (detail ? `${idee.titre} : ${detail}` : idee.titre).slice(0, 500)
}

interface Props {
  /** Allergies et aliments exclus en vigueur. */
  exclusions: AlimentExclu[]
  aujourdhui: string
}

export function IdeesRepas({ exclusions, aujourdhui }: Props) {
  const [etat, setEtat] = useState<Etat>({ statut: "repos" })
  const [choisie, setChoisie] = useState<Idee | null>(null)
  const [feuilleOuverte, setFeuilleOuverte] = useState(false)
  const [envoyees, setEnvoyees] = useState<number[]>([])
  const [, demarrer] = useTransition()
  const horsLigne = useHorsLigne()

  async function demander() {
    setEtat({ statut: "chargement" })
    setEnvoyees([])
    const reponse = await appelerClaude<ReponseIdees>("/api/repas/idee", {})
    setEtat(
      reponse.ok
        ? { statut: "pret", reponse: reponse.data }
        : { statut: "erreur", message: reponse.erreur }
    )
  }

  function ajouterAuxCourses(idee: Idee, indice: number) {
    const manquants = idee.ingredients.filter((i) => !i.en_stock)
    demarrer(async () => {
      const resultat = await ajouterArticles(
        manquants.map((i) => ({ nom: i.nom, quantite: i.quantite || null, rayon: null }))
      )
      if (resultat.ok) {
        setEnvoyees((actuelles) => [...actuelles, indice])
        const n = resultat.data.ajoutes
        toast.success(
          n === 0
            ? "Déjà sur la liste de courses"
            : n === 1
              ? "1 article ajouté aux courses"
              : `${n} articles ajoutés aux courses`
        )
      } else {
        toast.error(resultat.erreur)
      }
    })
  }

  const chargement = etat.statut === "chargement"

  return (
    <Card>
      <CardTitle>Idées de repas</CardTitle>

      {etat.statut === "pret" ? (
        <>
          <CardDescription>
            Pour {libelleMoment(etat.reponse.moment).toLowerCase()}, selon ce qu&apos;il te reste à
            manger aujourd&apos;hui.
          </CardDescription>
          <ul className="flex flex-col divide-y divide-border">
            {etat.reponse.idees.map((idee, indice) => {
              const enStock = idee.ingredients.filter((i) => i.en_stock)
              const manquants = idee.ingredients.filter((i) => !i.en_stock)
              return (
                <li key={indice} className="flex flex-col gap-2 py-3 first:pt-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-[17px] leading-snug font-semibold">{idee.titre}</h3>
                    <span className="chiffre shrink-0 text-[17px] font-semibold text-muted-foreground">
                      env. {formatNombre(idee.kcal)} kcal · {formatSouple(idee.proteines_g)} g
                    </span>
                  </div>
                  <p className="text-[15px] leading-snug">{idee.description}</p>
                  <dl className="flex flex-col gap-1 text-[14px] leading-snug">
                    <div>
                      <dt className="inline font-semibold">En stock : </dt>
                      <dd className="inline text-muted-foreground">
                        {enStock.length > 0 ? enListe(enStock) : "rien"}
                      </dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold">À acheter : </dt>
                      <dd className="inline text-muted-foreground">
                        {manquants.length > 0 ? enListe(manquants) : "rien, tout est là"}
                      </dd>
                    </div>
                  </dl>
                  <div className="flex flex-col gap-2 pt-0.5">
                    <Button
                      variant="accent"
                      onClick={() => {
                        setChoisie(idee)
                        setFeuilleOuverte(true)
                      }}
                    >
                      Ajouter à ma journée
                    </Button>
                    {manquants.length > 0 ? (
                      <Button
                        variant="outline"
                        className="h-auto py-2 whitespace-normal"
                        disabled={horsLigne || envoyees.includes(indice)}
                        onClick={() => ajouterAuxCourses(idee, indice)}
                      >
                        {envoyees.includes(indice)
                          ? "Ajouté aux courses"
                          : "Ajouter ce qui manque aux courses"}
                      </Button>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      ) : null}

      {chargement ? (
        <div className="flex flex-col gap-2" role="status" aria-label="Claude prépare trois idées">
          <Squelette hauteur={56} />
          <Squelette hauteur={56} />
          <Squelette hauteur={56} />
        </div>
      ) : null}

      {etat.statut === "erreur" ? (
        <p role="alert" className="text-[15px]">
          {etat.message} Tu peux réessayer, ou ajouter un repas à la main plus haut.
        </p>
      ) : null}

      <Button
        variant={etat.statut === "pret" ? "outline" : "default"}
        disabled={chargement || horsLigne}
        onClick={demander}
      >
        {chargement
          ? "Claude réfléchit…"
          : etat.statut === "pret"
            ? "Demander d'autres idées"
            : etat.statut === "erreur"
              ? "Réessayer"
              : "Demander une idée à Claude"}
      </Button>
      {etat.statut === "repos" ? (
        <CardDescription>
          Trois propositions adaptées à ce qu&apos;il te reste à manger aujourd&apos;hui, avec en
          priorité ce que tu as en stock.
        </CardDescription>
      ) : null}
      <AlimentsExclus exclusions={exclusions} aujourdhui={aujourdhui} />

      {choisie && etat.statut === "pret" ? (
        <FeuilleRepas
          ouvert={feuilleOuverte}
          onOuvertChange={setFeuilleOuverte}
          moment={etat.reponse.moment}
          prerempli={{
            description: descriptionPour(choisie),
            kcal: choisie.kcal,
            proteines_g: choisie.proteines_g,
          }}
          ingredients={choisie.ingredients.flatMap((i) =>
            i.produit_id ? [{ id: i.produit_id, nom: i.nom }] : []
          )}
        />
      ) : null}
    </Card>
  )
}
