import { Suspense } from "react"
import type { Metadata } from "next"
import { EnTete } from "@/components/en-tete"
import { VuePlacards } from "@/components/placards/vue-placards"
import { SousNavigation } from "@/components/repas/sous-navigation"
import { SquelettePage } from "@/components/squelette"
import { lireCourses, lireInventaire } from "@/lib/donnees"
import { exigerSession } from "@/lib/session"

export const metadata: Metadata = { title: "Placards" }

export default function Page() {
  return (
    <>
      <EnTete titre="Repas" surtitre="Ce qu'il y a à la maison" />
      <SousNavigation />
      <Suspense fallback={<SquelettePage blocs={[200, 120, 120, 120]} />}>
        <Contenu />
      </Suspense>
    </>
  )
}

async function Contenu() {
  const { supabase } = await exigerSession()
  const [produits, courses] = await Promise.all([lireInventaire(supabase), lireCourses(supabase)])
  return (
    <VuePlacards
      produits={produits}
      surLaListe={courses.filter((article) => !article.achete).map((article) => article.nom)}
    />
  )
}
