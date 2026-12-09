import { Suspense } from "react"
import type { Metadata } from "next"
import { EnTete } from "@/components/en-tete"
import { VueSeance } from "@/components/seances/vue-seance"
import { SquelettePage } from "@/components/squelette"
import { dernieresCharges, historiqueCharges, prochaineSeance } from "@/lib/calculs"
import { aujourdhuiParis, formatDateLongue } from "@/lib/dates"
import { lireCharges, lireSeancesSemaine } from "@/lib/donnees"
import { exigerSession } from "@/lib/session"

export const metadata: Metadata = { title: "Séances" }

export default function Page() {
  return (
    <Suspense
      fallback={
        <>
          <EnTete titre="Séance" surtitre={" "} />
          <SquelettePage blocs={[44, 124, 96, 300, 52]} />
        </>
      }
    >
      <Contenu />
    </Suspense>
  )
}

async function Contenu() {
  const { supabase } = await exigerSession()
  const aujourdhui = aujourdhuiParis()
  const [seances, charges] = await Promise.all([
    lireSeancesSemaine(supabase, aujourdhui),
    lireCharges(supabase),
  ])
  const faiteAujourdhui = seances.find((seance) => seance.date === aujourdhui)?.type ?? null
  const connues = charges.map((c) => ({ ...c, charge_kg: Number(c.charge_kg) }))

  return (
    <VueSeance
      aujourdhui={aujourdhui}
      dateLongue={formatDateLongue(aujourdhui)}
      typeInitial={faiteAujourdhui ?? prochaineSeance(seances, aujourdhui)}
      charges={dernieresCharges(connues)}
      historique={historiqueCharges(connues)}
      faiteAujourdhui={faiteAujourdhui}
    />
  )
}
