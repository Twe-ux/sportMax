import { Suspense } from "react"
import type { Metadata } from "next"
import { EnTete } from "@/components/en-tete"
import { VueMesures } from "@/components/mesures/vue-mesures"
import { SquelettePage } from "@/components/squelette"
import { aujourdhuiParis } from "@/lib/dates"
import { lireMesures, lireReglages } from "@/lib/donnees"
import { exigerSession } from "@/lib/session"

export const metadata: Metadata = { title: "Mesures" }

export default function Page() {
  return (
    <>
      <EnTete titre="Mesures" />
      <Suspense fallback={<SquelettePage blocs={[44, 270, 230, 120]} />}>
        <Contenu />
      </Suspense>
    </>
  )
}

async function Contenu() {
  const { supabase } = await exigerSession()
  const [mesures, reglages] = await Promise.all([lireMesures(supabase), lireReglages(supabase)])
  return <VueMesures mesures={mesures} reglages={reglages} aujourdhui={aujourdhuiParis()} />
}
