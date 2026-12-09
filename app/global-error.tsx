"use client"

import { useEffect } from "react"
import { EcranErreur, referenceErreur } from "@/components/ecran-erreur"
import { Button } from "@/components/ui/button"
import "./globals.css"

// Dernier recours : erreur dans la mise en page racine. Ce fichier remplace
// alors tout le document, d'où ses propres <html> et <body>. Les polices de
// l'app ne sont pas chargées ici : la police du système prend le relais.
export default function ErreurGlobale({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full" style={{ fontFamily: "system-ui, sans-serif" }}>
        <title>Erreur · Suivi forme</title>
        <EcranErreur
          titre="Erreur"
          reference={referenceErreur(error)}
          actions={
            <Button size="lg" variant="onInk" onClick={() => retry()}>
              Réessayer
            </Button>
          }
        >
          <p>L&apos;app n&apos;a pas pu s&apos;afficher.</p>
          <p className="text-[15px]">
            Réessaie ; si l&apos;erreur revient, patiente un instant avant de rouvrir l&apos;app.
          </p>
        </EcranErreur>
      </body>
    </html>
  )
}
