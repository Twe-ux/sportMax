import { Suspense } from "react"
import type { Metadata } from "next"
import { ListeCourses } from "@/components/courses/liste-courses"
import { PlanRepas } from "@/components/courses/plan-repas"
import { EnTete } from "@/components/en-tete"
import { SousNavigation } from "@/components/repas/sous-navigation"
import { Filet } from "@/components/section"
import { SquelettePage } from "@/components/squelette"
import { aujourdhuiParis } from "@/lib/dates"
import { lireAlimentsExclus, lireCourses, lireInventaire, lirePlanActif } from "@/lib/donnees"
import { exigerSession } from "@/lib/session"

export const metadata: Metadata = { title: "Courses" }

export default function Page() {
  return (
    <>
      <EnTete titre="Repas" surtitre="Plan de repas et liste de courses" />
      <SousNavigation />
      <Suspense fallback={<SquelettePage blocs={[220, 260]} />}>
        <Contenu />
      </Suspense>
    </>
  )
}

async function Contenu() {
  const { supabase } = await exigerSession()
  const aujourdhui = aujourdhuiParis()
  const [plan, articles, inventaire, exclusions] = await Promise.all([
    lirePlanActif(supabase),
    lireCourses(supabase),
    lireInventaire(supabase),
    lireAlimentsExclus(supabase, aujourdhui),
  ])

  return (
    <>
      <PlanRepas
        plan={
          plan && plan.contenu.jours.length > 0
            ? { date_debut: plan.date_debut, nb_jours: plan.nb_jours, jours: plan.contenu.jours }
            : null
        }
        aujourdhui={aujourdhui}
        enStock={inventaire
          .filter((produit) => produit.en_stock)
          .map((produit) => ({ id: produit.id, nom: produit.nom }))}
        exclusions={exclusions}
      />
      <Filet />
      <ListeCourses articles={articles} />
    </>
  )
}
