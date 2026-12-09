import { Suspense } from "react"
import Link from "next/link"
import { CarteNutrition } from "@/components/accueil/carte-nutrition"
import { CartePoids, TuilesMesures } from "@/components/accueil/cartes-mesures"
import { SemaineSeances } from "@/components/accueil/semaine-seances"
import { EnTete } from "@/components/en-tete"
import { Filet } from "@/components/section"
import { SquelettePage } from "@/components/squelette"
import { buttonVariants } from "@/components/ui/button"
import { prochaineSeance, totauxDuJour } from "@/lib/calculs"
import { aujourdhuiParis, formatDateLongue, semaineDe } from "@/lib/dates"
import {
  lireMesures,
  lireReglages,
  lireRepasDuJour,
  lireSeancesSemaine,
} from "@/lib/donnees"
import { exigerSession } from "@/lib/session"

export default function Page() {
  return (
    <Suspense
      fallback={
        <>
          <EnTete titre="Aujourd'hui" surtitre={" "} />
          <SquelettePage blocs={[112, 64, 92, 150, 52]} />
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
  const [mesures, reglages, seances, repas] = await Promise.all([
    lireMesures(supabase),
    lireReglages(supabase),
    lireSeancesSemaine(supabase, aujourdhui),
    lireRepasDuJour(supabase, aujourdhui),
  ])
  const totaux = totauxDuJour(
    repas.map((r) => ({
      kcal: r.kcal,
      proteines_g: Number(r.proteines_g),
      glucides_g: null,
      lipides_g: null,
    }))
  )
  const mesuresProps = { mesures, reglages, aujourdhui }
  const seanceDuJourNotee = seances.some((seance) => seance.date === aujourdhui)
  const prochaine = prochaineSeance(seances, aujourdhui)

  return (
    <>
      <EnTete titre="Aujourd'hui" surtitre={formatDateLongue(aujourdhui)} />
      <CartePoids {...mesuresProps} />
      <TuilesMesures {...mesuresProps} />
      <Filet />
      <SemaineSeances
        semaine={semaineDe(aujourdhui)}
        seances={seances}
        aujourdhui={aujourdhui}
        objectif={reglages.seances_par_semaine}
      />
      <Filet />
      <CarteNutrition
        totaux={{ kcal: totaux.kcal, proteines_g: totaux.proteines_g }}
        objectifKcal={reglages.objectif_kcal}
        objectifProteines={reglages.objectif_proteines_g}
      />
      {seanceDuJourNotee ? null : (
        <Link href="/seances" className={buttonVariants({ size: "lg", className: "mt-1" })}>
          Démarrer la séance {prochaine}
        </Link>
      )}
    </>
  )
}
