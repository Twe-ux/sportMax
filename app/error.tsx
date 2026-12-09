"use client"

import { useEffect } from "react"
import { EcranErreur, referenceErreur } from "@/components/ecran-erreur"
import { Button } from "@/components/ui/button"

// Erreur hors des écrans à onglets (connexion, page hors ligne) ou dans la
// mise en page de l'app elle-même.
export default function Erreur({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <EcranErreur
      titre="Erreur"
      reference={referenceErreur(error)}
      actions={
        <>
          <Button size="lg" variant="onInk" onClick={() => retry()}>
            Réessayer
          </Button>
          {/* Rechargement complet : repart d'un état propre, même si l'accueil
              redirige vers la page qui vient d'échouer. */}
          <Button size="lg" variant="ink" onClick={() => window.location.replace("/")}>
            Revenir à l&apos;accueil
          </Button>
        </>
      }
    >
      <p>Cette page n&apos;a pas pu s&apos;afficher.</p>
      <p className="text-[15px]">
        Réessaie ; si l&apos;erreur revient, patiente un instant avant de rouvrir l&apos;app.
      </p>
    </EcranErreur>
  )
}
