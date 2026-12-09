import type { Metadata } from "next"
import Link from "next/link"
import { EcranErreur } from "@/components/ecran-erreur"
import { Button } from "@/components/ui/button"

export const metadata: Metadata = { title: "Page introuvable" }

export default function PageIntrouvable() {
  return (
    <EcranErreur
      titre="Page introuvable"
      actions={
        <Button asChild size="lg" variant="onInk">
          <Link href="/">Revenir à l&apos;accueil</Link>
        </Button>
      }
    >
      <p>Cette adresse ne correspond à aucun écran de l&apos;app.</p>
    </EcranErreur>
  )
}
