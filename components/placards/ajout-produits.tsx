"use client"

import { useState, useTransition } from "react"
import { X } from "lucide-react"
import { toast } from "sonner"
import { ajouterProduits } from "@/app/actions/inventaire"
import { useHorsLigne } from "@/components/hors-ligne"
import { SelecteurEmplacement } from "@/components/placards/selecteur-emplacement"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { appelerClaude } from "@/lib/client-claude"
import type { ProduitPropose } from "@/lib/schemas"
import type { Emplacement } from "@/lib/types"

interface Ligne {
  cle: number
  nom: string
  quantite: string
  emplacement: Emplacement
}

let compteur = 0
const ligneVide = (): Ligne => ({ cle: ++compteur, nom: "", quantite: "", emplacement: "placard" })

/**
 * Ajout à l'inventaire : par phrase (Claude découpe et propose un emplacement)
 * ou à la main. Dans les deux cas, la liste se valide avant l'enregistrement.
 */
export function AjoutProduits() {
  const [texte, setTexte] = useState("")
  const [lignes, setLignes] = useState<Ligne[] | null>(null)
  const [analyse, setAnalyse] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, demarrer] = useTransition()
  const horsLigne = useHorsLigne()

  async function analyser() {
    if (texte.trim() === "") {
      toast.error("Écris d'abord ce que tu veux ajouter.")
      return
    }
    setAnalyse(true)
    setErreur(null)
    const reponse = await appelerClaude<{ produits: ProduitPropose[] }>(
      "/api/inventaire/analyser",
      { texte: texte.trim() }
    )
    setAnalyse(false)
    if (!reponse.ok) {
      // Claude ne répond pas : l'ajout à la main prend le relais.
      setErreur(`${reponse.erreur} Tu peux ajouter les produits à la main.`)
      setLignes((actuelles) => actuelles ?? [ligneVide()])
      return
    }
    if (reponse.data.produits.length === 0) {
      setErreur("Aucun produit reconnu dans cette phrase. Tu peux l'ajouter à la main.")
      setLignes((actuelles) => actuelles ?? [ligneVide()])
      return
    }
    setLignes(
      reponse.data.produits.map((produit) => ({
        cle: ++compteur,
        nom: produit.nom,
        quantite: produit.quantite ?? "",
        emplacement: produit.emplacement,
      }))
    )
  }

  function modifier(cle: number, champs: Partial<Ligne>) {
    setLignes((actuelles) =>
      (actuelles ?? []).map((ligne) => (ligne.cle === cle ? { ...ligne, ...champs } : ligne))
    )
  }

  function valider() {
    const produits = (lignes ?? [])
      .filter((ligne) => ligne.nom.trim() !== "")
      .map((ligne) => ({
        nom: ligne.nom.trim(),
        quantite: ligne.quantite.trim() || null,
        emplacement: ligne.emplacement,
      }))
    if (produits.length === 0) {
      toast.error("Donne un nom à au moins un produit.")
      return
    }
    demarrer(async () => {
      const resultat = await ajouterProduits(produits)
      if (resultat.ok) {
        toast.success(
          produits.length === 1 ? "1 produit ajouté" : `${produits.length} produits ajoutés`
        )
        setLignes(null)
        setTexte("")
        setErreur(null)
      } else {
        toast.error(resultat.erreur)
      }
    })
  }

  return (
    <Card>
      <CardTitle>Ajouter des produits</CardTitle>
      {lignes === null ? (
        <>
          <Label>
            Dis ce que tu as acheté ou ce qu&apos;il y a chez toi
            <Textarea
              value={texte}
              onChange={(e) => setTexte(e.target.value)}
              placeholder="6 œufs, du riz basmati, 2 blancs de poulet, skyr"
              maxLength={1000}
              rows={2}
            />
          </Label>
          <Button disabled={analyse || horsLigne} onClick={analyser}>
            {analyse ? "Claude trie les produits…" : "Analyser avec Claude"}
          </Button>
          <Button
            variant="link"
            className="self-start px-0"
            onClick={() => setLignes([ligneVide()])}
          >
            Ajouter un produit à la main
          </Button>
        </>
      ) : (
        <>
          <CardDescription>
            Vérifie la liste, corrige si besoin. Rien n&apos;est enregistré avant « Ajouter à
            l&apos;inventaire ».
          </CardDescription>
          {erreur ? (
            <p role="alert" className="text-[15px]">
              {erreur}
            </p>
          ) : null}
          <ul className="flex flex-col divide-y divide-border">
            {lignes.map((ligne, indice) => (
              <li key={ligne.cle} className="flex flex-col gap-2 py-2.5 first:pt-0">
                <div className="flex items-center gap-2">
                  <Input
                    value={ligne.nom}
                    onChange={(e) => modifier(ligne.cle, { nom: e.target.value })}
                    placeholder="Produit"
                    aria-label={`Nom du produit ${indice + 1}`}
                    maxLength={80}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="-mr-2 shrink-0"
                    aria-label={`Retirer ${ligne.nom || `le produit ${indice + 1}`} de la liste`}
                    onClick={() =>
                      setLignes((actuelles) =>
                        (actuelles ?? []).filter((autre) => autre.cle !== ligne.cle)
                      )
                    }
                  >
                    <X aria-hidden="true" />
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    value={ligne.quantite}
                    onChange={(e) => modifier(ligne.cle, { quantite: e.target.value })}
                    placeholder="Quantité"
                    aria-label={`Quantité, ${ligne.nom || `produit ${indice + 1}`}`}
                    maxLength={40}
                  />
                  <SelecteurEmplacement
                    value={ligne.emplacement}
                    onChange={(emplacement) => modifier(ligne.cle, { emplacement })}
                    aria-label={`Emplacement, ${ligne.nom || `produit ${indice + 1}`}`}
                  />
                </div>
              </li>
            ))}
          </ul>
          <Button
            variant="accent"
            onClick={() => setLignes((actuelles) => [...(actuelles ?? []), ligneVide()])}
          >
            Ajouter une ligne
          </Button>
          <Button size="md" disabled={enCours || horsLigne} onClick={valider}>
            {enCours ? "Enregistrement…" : "Ajouter à l'inventaire"}
          </Button>
          <Button
            variant="ghost"
            disabled={enCours}
            onClick={() => {
              setLignes(null)
              setErreur(null)
            }}
          >
            Annuler
          </Button>
        </>
      )}
    </Card>
  )
}
