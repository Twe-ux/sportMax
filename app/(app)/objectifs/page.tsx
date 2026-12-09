import { Suspense } from "react"
import type { Metadata } from "next"
import { EnTete } from "@/components/en-tete"
import { FormulaireObjectifs } from "@/components/profil/formulaire-objectifs"
import { SquelettePage } from "@/components/squelette"
import { lireReglages } from "@/lib/donnees"
import { exigerSession } from "@/lib/session"

export const metadata: Metadata = { title: "Mes objectifs" }

export default function Page() {
  return (
    <>
      <EnTete titre="Mes objectifs" surtitre="Profil" />
      <Suspense fallback={<SquelettePage blocs={[196, 84, 92, 52]} />}>
        <Contenu />
      </Suspense>
    </>
  )
}

async function Contenu() {
  const { supabase } = await exigerSession()
  const reglages = await lireReglages(supabase)
  return <FormulaireObjectifs reglages={reglages} />
}
