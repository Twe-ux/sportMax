"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"
import { definirStock, racheterProduit } from "@/app/actions/inventaire"
import { useHorsLigne } from "@/components/hors-ligne"
import { AjoutProduits } from "@/components/placards/ajout-produits"
import { FeuilleProduit } from "@/components/placards/feuille-produit"
import { Button } from "@/components/ui/button"
import { Etiquette } from "@/components/section"
import { Card, CardHeader } from "@/components/ui/card"
import { normaliserNom } from "@/lib/courses"
import { EMPLACEMENTS, type Produit } from "@/lib/types"

interface Props {
  produits: Produit[]
  /** Noms des articles déjà sur la liste de courses (pas encore achetés). */
  surLaListe: string[]
}

export function VuePlacards({ produits, surLaListe }: Props) {
  const [enEdition, setEnEdition] = useState<Produit | null>(null)
  const [feuilleOuverte, setFeuilleOuverte] = useState(false)
  const [enCours, demarrer] = useTransition()
  const horsLigne = useHorsLigne()

  const enStock = produits.filter((produit) => produit.en_stock)
  const epuises = produits.filter((produit) => !produit.en_stock)
  const liste = new Set(surLaListe.map(normaliserNom))

  function epuiser(produit: Produit) {
    demarrer(async () => {
      const resultat = await definirStock([produit.id], false)
      if (resultat.ok) toast.success(`${produit.nom} : épuisé`)
      else toast.error(resultat.erreur)
    })
  }

  function racheter(produit: Produit) {
    demarrer(async () => {
      const resultat = await racheterProduit(produit.id)
      if (resultat.ok) toast.success(`${produit.nom} : ajouté aux courses`)
      else toast.error(resultat.erreur)
    })
  }

  return (
    <>
      <AjoutProduits />

      {EMPLACEMENTS.map((emplacement) => {
        const lignes = enStock.filter((produit) => produit.emplacement === emplacement.id)
        return (
          <Card plate key={emplacement.id} className="gap-1 border-t border-border pt-3">
            <CardHeader>
              <Etiquette titre domaine="nutrition">{emplacement.label}</Etiquette>
              <span className="chiffre text-[20px] font-semibold text-muted-foreground">
                {lignes.length}
              </span>
            </CardHeader>
            {lignes.length === 0 ? (
              <p className="py-1.5 text-[15px] text-muted-foreground">Rien pour l&apos;instant.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {lignes.map((produit) => (
                  <li key={produit.id} className="flex min-h-[56px] items-center gap-2 py-1.5">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-base leading-tight font-medium break-words">
                        {produit.nom}
                      </span>
                      {produit.quantite ? (
                        <span className="text-[14px] text-muted-foreground">
                          {produit.quantite}
                        </span>
                      ) : null}
                    </span>
                    <Button
                      variant="outline"
                      className="px-3"
                      disabled={enCours || horsLigne}
                      aria-label={`${produit.nom} : épuisé`}
                      onClick={() => epuiser(produit)}
                    >
                      Épuisé
                    </Button>
                    <Button
                      variant="accent"
                      className="px-3"
                      aria-label={`Modifier ${produit.nom}`}
                      onClick={() => {
                        setEnEdition(produit)
                        setFeuilleOuverte(true)
                      }}
                    >
                      Modifier
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )
      })}

      {epuises.length > 0 ? (
        <Card plate className="gap-0 border-t border-border py-0">
          <details className="group">
            <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
              <span className="titre-carte">Épuisés</span>
              <span className="flex items-center gap-2 text-muted-foreground">
                <span className="chiffre text-[20px] font-semibold">{epuises.length}</span>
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
            <ul className="flex flex-col divide-y divide-border border-t border-border pb-1">
              {epuises.map((produit) => {
                const dejaListe = liste.has(normaliserNom(produit.nom))
                return (
                  <li key={produit.id} className="flex min-h-[56px] items-center gap-2 py-1.5">
                    <span className="min-w-0 flex-1 text-base leading-tight break-words text-muted-foreground">
                      {produit.nom}
                    </span>
                    <Button
                      variant="accent"
                      className="px-3"
                      disabled={dejaListe || enCours || horsLigne}
                      aria-label={
                        dejaListe ? `${produit.nom} : déjà sur la liste` : `Racheter ${produit.nom}`
                      }
                      onClick={() => racheter(produit)}
                    >
                      {dejaListe ? "Sur la liste" : "Racheter"}
                    </Button>
                  </li>
                )
              })}
            </ul>
          </details>
        </Card>
      ) : null}

      {enEdition ? (
        <FeuilleProduit
          key={enEdition.id}
          produit={enEdition}
          ouvert={feuilleOuverte}
          onOuvertChange={setFeuilleOuverte}
        />
      ) : null}
    </>
  )
}
