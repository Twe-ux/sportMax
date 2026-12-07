import type { Metadata } from "next"
import { EnTete } from "@/components/en-tete"
import { SousNavigation } from "@/components/repas/sous-navigation"

export const metadata: Metadata = { title: "Courses" }

export default function Page() {
  return (
    <>
      <EnTete titre="Repas" />
      <SousNavigation />
    </>
  )
}
