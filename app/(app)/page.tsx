import { Suspense } from "react"
import { CartePoids, TuilesMesures } from "@/components/accueil/cartes-mesures"
import { EnTete } from "@/components/en-tete"
import { SquelettePage } from "@/components/squelette"
import { aujourdhuiParis, formatDateLongue } from "@/lib/dates"
import { lireMesures, lireReglages } from "@/lib/donnees"
import { exigerSession } from "@/lib/session"

export default function Page() {
  return (
    <Suspense
      fallback={
        <>
          <EnTete titre="Aujourd'hui" surtitre={" "} />
          <SquelettePage blocs={[124, 104, 132, 150, 52]} />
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
  const [mesures, reglages] = await Promise.all([lireMesures(supabase), lireReglages(supabase)])
  const mesuresProps = { mesures, reglages, aujourdhui }

  return (
    <>
      <EnTete titre="Aujourd'hui" surtitre={formatDateLongue(aujourdhui)} />
      <CartePoids {...mesuresProps} />
      <TuilesMesures {...mesuresProps} />
    </>
  )
}
