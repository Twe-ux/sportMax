import { Suspense } from "react"
import type { Metadata } from "next"
import { EnTete } from "@/components/en-tete"
import { CarteDuJour } from "@/components/repas/carte-du-jour"
import { IdeesRepas } from "@/components/repas/idees-repas"
import { SousNavigation } from "@/components/repas/sous-navigation"
import { VueJournal } from "@/components/repas/vue-journal"
import { SquelettePage } from "@/components/squelette"
import { totauxDuJour } from "@/lib/calculs"
import { aujourdhuiParis, formatDateLongue } from "@/lib/dates"
import { lireAlimentsExclus, lireReglages, lireRepasDuJour } from "@/lib/donnees"
import { exigerSession } from "@/lib/session"

export const metadata: Metadata = { title: "Repas" }

export default function Page() {
  return (
    <Suspense
      fallback={
        <>
          <EnTete titre="Repas" surtitre={" "} />
          <SousNavigation />
          <SquelettePage blocs={[150, 230, 150]} />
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
  const [repas, reglages, exclusions] = await Promise.all([
    lireRepasDuJour(supabase, aujourdhui),
    lireReglages(supabase),
    lireAlimentsExclus(supabase, aujourdhui),
  ])
  const totaux = totauxDuJour(
    repas.map((r) => ({
      kcal: r.kcal,
      proteines_g: Number(r.proteines_g),
      glucides_g: r.glucides_g === null ? null : Number(r.glucides_g),
      lipides_g: r.lipides_g === null ? null : Number(r.lipides_g),
    }))
  )

  return (
    <>
      <EnTete titre="Repas" surtitre={formatDateLongue(aujourdhui)} />
      <SousNavigation />
      <CarteDuJour
        kcal={totaux.kcal}
        proteines={totaux.proteines_g}
        objectifKcal={reglages.objectif_kcal}
        objectifProteines={reglages.objectif_proteines_g}
      />
      <VueJournal repas={repas} />
      <IdeesRepas exclusions={exclusions} aujourdhui={aujourdhui} />
    </>
  )
}
