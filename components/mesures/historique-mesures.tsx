"use client"

import { useState, useTransition } from "react"
import { Trash2 } from "lucide-react"
import { toast } from "sonner"
import { supprimerMesure } from "@/app/actions/mesures"
import { useHorsLigne } from "@/components/hors-ligne"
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
import { Card } from "@/components/ui/card"
import { formatDateCourte } from "@/lib/dates"
import { METRIQUES, formatValeur } from "@/lib/mesures"
import type { Mesure } from "@/lib/types"

const VISIBLES = 8

function resume(mesure: Mesure): string {
  return METRIQUES.flatMap((m) => {
    const valeur = mesure[m.champ]
    return valeur === null ? [] : [formatValeur(Number(valeur), m.unite)]
  }).join(" · ")
}

export function HistoriqueMesures({ mesures }: { mesures: Mesure[] }) {
  const [toutVoir, setToutVoir] = useState(false)
  const [aSupprimer, setASupprimer] = useState<Mesure | null>(null)
  const [enCours, demarrer] = useTransition()
  const horsLigne = useHorsLigne()

  const recentes = [...mesures].reverse()
  const lignes = toutVoir ? recentes : recentes.slice(0, VISIBLES)

  function confirmer() {
    const mesure = aSupprimer
    if (!mesure) return
    demarrer(async () => {
      const resultat = await supprimerMesure(mesure.id)
      setASupprimer(null)
      if (resultat.ok) toast.success("Mesure supprimée")
      else toast.error(resultat.erreur)
    })
  }

  return (
    <Card plate>
      <Etiquette titre domaine="mesures">Historique</Etiquette>
      {recentes.length === 0 ? (
        <p className="text-[15px] text-muted-foreground">
          Aucune mesure pour l&apos;instant. La première apparaîtra ici.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-border border-t border-border">
          {lignes.map((mesure) => (
            <li key={mesure.id} className="flex min-h-[52px] items-center gap-3">
              <span className="w-[92px] shrink-0 text-[15px] text-muted-foreground">
                {formatDateCourte(mesure.date, true)}
              </span>
              <span className="chiffre min-w-0 flex-1 text-[19px] font-semibold">
                {resume(mesure)}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="-mr-2"
                disabled={horsLigne}
                aria-label={`Supprimer la mesure du ${formatDateCourte(mesure.date, true)}`}
                onClick={() => setASupprimer(mesure)}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {recentes.length > VISIBLES ? (
        <Button variant="accent" onClick={() => setToutVoir((v) => !v)}>
          {toutVoir ? "Réduire l'historique" : `Voir les ${recentes.length} mesures`}
        </Button>
      ) : null}

      <AlertDialog open={aSupprimer !== null} onOpenChange={(o) => !o && setASupprimer(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cette mesure ?</AlertDialogTitle>
            <AlertDialogDescription>
              {aSupprimer
                ? `${formatDateCourte(aSupprimer.date, true)} : ${resume(aSupprimer)}. Cette suppression est définitive.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={enCours}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              variant="danger"
              disabled={enCours}
              onClick={(e) => {
                e.preventDefault()
                confirmer()
              }}
            >
              {enCours ? "Suppression…" : "Supprimer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
