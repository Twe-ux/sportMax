"use client"

import { useEffect } from "react"
import { referenceErreur } from "@/components/ecran-erreur"
import { EnTete } from "@/components/en-tete"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardTitle } from "@/components/ui/card"

// Erreur dans un écran de l'app : la barre d'onglets reste disponible pour
// aller ailleurs, et « Réessayer » relance la lecture des données.
export default function ErreurEcran({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  const reference = referenceErreur(error)

  return (
    <>
      <EnTete titre="Erreur" />
      <Card role="alert">
        <CardTitle>Cet écran n&apos;a pas pu s&apos;afficher</CardTitle>
        <p className="text-[15px] text-muted-foreground">
          Un problème est survenu pendant le chargement. Réessaie ; si l&apos;erreur revient,
          patiente un instant ou passe par un autre onglet.
        </p>
        <Button size="md" onClick={() => retry()}>
          Réessayer
        </Button>
        {reference ? <CardDescription>Référence de l&apos;erreur : {reference}</CardDescription> : null}
      </Card>
    </>
  )
}
