"use client"

import { useState, useTransition, type FormEvent } from "react"
import { toast } from "sonner"
import { modifierProduit, supprimerProduit } from "@/app/actions/inventaire"
import { useHorsLigne } from "@/components/hors-ligne"
import { SelecteurEmplacement } from "@/components/placards/selecteur-emplacement"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import type { Produit } from "@/lib/types"

interface Props {
  produit: Produit
  ouvert: boolean
  onOuvertChange: (ouvert: boolean) => void
}

export function FeuilleProduit({ produit, ouvert, onOuvertChange }: Props) {
  return (
    <Sheet open={ouvert} onOpenChange={onOuvertChange}>
      <SheetContent side="bottom">
        <Formulaire produit={produit} fermer={() => onOuvertChange(false)} />
      </SheetContent>
    </Sheet>
  )
}

function Formulaire({ produit, fermer }: { produit: Produit; fermer: () => void }) {
  const [nom, setNom] = useState(produit.nom)
  const [quantite, setQuantite] = useState(produit.quantite ?? "")
  const [emplacement, setEmplacement] = useState(produit.emplacement)
  const [confirmation, setConfirmation] = useState(false)
  const [enCours, demarrer] = useTransition()
  const horsLigne = useHorsLigne()

  function enregistrer(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    if (nom.trim() === "") {
      toast.error("Le produit a besoin d'un nom.")
      return
    }
    demarrer(async () => {
      const resultat = await modifierProduit(produit.id, {
        nom: nom.trim(),
        quantite: quantite.trim() || null,
        emplacement,
      })
      if (resultat.ok) {
        toast.success("Produit modifié")
        fermer()
      } else {
        toast.error(resultat.erreur)
      }
    })
  }

  function supprimer() {
    demarrer(async () => {
      const resultat = await supprimerProduit(produit.id)
      setConfirmation(false)
      if (resultat.ok) {
        toast.success("Produit supprimé")
        fermer()
      } else {
        toast.error(resultat.erreur)
      }
    })
  }

  return (
    <form onSubmit={enregistrer} className="flex flex-col gap-4 pb-5">
      <SheetHeader>
        <SheetTitle>Modifier le produit</SheetTitle>
        <SheetDescription>Nom, quantité en texte libre et emplacement.</SheetDescription>
      </SheetHeader>
      <div className="flex flex-col gap-3 px-5">
        <Label>
          Nom
          <Input value={nom} onChange={(e) => setNom(e.target.value)} maxLength={80} />
        </Label>
        <div className="grid grid-cols-2 gap-2.5">
          <Label>
            Quantité
            <Input
              value={quantite}
              onChange={(e) => setQuantite(e.target.value)}
              placeholder="facultatif"
              maxLength={40}
            />
          </Label>
          <Label>
            Emplacement
            <SelecteurEmplacement value={emplacement} onChange={setEmplacement} />
          </Label>
        </div>
      </div>
      <div className="flex flex-col gap-2 px-5">
        <Button type="submit" size="md" disabled={enCours || horsLigne}>
          {enCours ? "Enregistrement…" : "Enregistrer"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={enCours || horsLigne}
          onClick={() => setConfirmation(true)}
        >
          Supprimer ce produit
        </Button>
      </div>

      <AlertDialog open={confirmation} onOpenChange={setConfirmation}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce produit ?</AlertDialogTitle>
            <AlertDialogDescription>
              « {produit.nom} » disparaîtra de l&apos;inventaire. Pour un produit simplement
              terminé, préfère « Épuisé ».
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={enCours}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              variant="danger"
              disabled={enCours}
              onClick={(e) => {
                e.preventDefault()
                supprimer()
              }}
            >
              {enCours ? "Suppression…" : "Supprimer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  )
}
