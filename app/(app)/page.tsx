import { Suspense } from "react"
import Link from "next/link"
import { CartePoids, TuilesMesures } from "@/components/accueil/cartes-mesures"
import { SemaineSeances } from "@/components/accueil/semaine-seances"
import { EnTete } from "@/components/en-tete"
import { SquelettePage } from "@/components/squelette"
import { buttonVariants } from "@/components/ui/button"
import { prochaineSeance } from "@/lib/calculs"
import { aujourdhuiParis, formatDateLongue, semaineDe } from "@/lib/dates"
import { lireMesures, lireReglages, lireSeancesSemaine } from "@/lib/donnees"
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
  const [mesures, reglages, seances] = await Promise.all([
    lireMesures(supabase),
    lireReglages(supabase),
    lireSeancesSemaine(supabase, aujourdhui),
  ])
  const mesuresProps = { mesures, reglages, aujourdhui }
  const seanceDuJourNotee = seances.some((seance) => seance.date === aujourdhui)
  const prochaine = prochaineSeance(seances, aujourdhui)

  return (
    <>
      <EnTete titre="Aujourd'hui" surtitre={formatDateLongue(aujourdhui)} />
      <CartePoids {...mesuresProps} />
      <TuilesMesures {...mesuresProps} />
      <SemaineSeances
        semaine={semaineDe(aujourdhui)}
        seances={seances}
        aujourdhui={aujourdhui}
        objectif={reglages.seances_par_semaine}
      />
      {seanceDuJourNotee ? null : (
        <Link href="/seances" className={buttonVariants({ size: "lg" })}>
          Démarrer la séance {prochaine}
        </Link>
      )}
    </>
  )
}
