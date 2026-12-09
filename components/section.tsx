import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

// Mise en page à plat : des sections séparées par un filet, chacune annoncée
// par une étiquette à la couleur de son domaine.

const COULEURS = {
  mesures: "text-mesures",
  seances: "text-seances",
  nutrition: "text-nutrition",
  neutre: "text-muted-foreground",
} as const

export type Domaine = keyof typeof COULEURS

/** Avec `titre`, l'étiquette est le titre de sa section (balise `h2`). */
export function Etiquette({
  domaine = "neutre",
  titre = false,
  className,
  children,
}: {
  domaine?: Domaine
  titre?: boolean
  className?: string
  children: ReactNode
}) {
  const Balise = titre ? "h2" : "span"
  return <Balise className={cn("etiquette", COULEURS[domaine], className)}>{children}</Balise>
}

export function Section({ className, ...props }: React.ComponentProps<"section">) {
  return <section className={cn("flex flex-col gap-3", className)} {...props} />
}

export function Filet({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("h-px shrink-0 bg-border", className)} />
}
