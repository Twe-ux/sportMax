import * as React from "react"
import { cn } from "@/lib/utils"

// Cartes de la maquette : coins de 12 px, filet d'un pixel, pas d'ombre.
function Card({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      data-slot="card"
      className={cn(
        "flex flex-col gap-2.5 rounded-lg border border-border bg-card p-3.5 text-card-foreground",
        className
      )}
      {...props}
    />
  )
}

// Carte mise en avant : fond encre, texte blanc.
function CardInk({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      data-slot="card-ink"
      className={cn(
        "flex flex-col gap-2.5 rounded-xl bg-ink px-[18px] py-4 text-ink-foreground",
        className
      )}
      {...props}
    />
  )
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn("flex items-baseline justify-between gap-3", className)}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <h2 data-slot="card-title" className={cn("titre-carte", className)} {...props} />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="card-description"
      className={cn("text-[13px] text-muted-foreground", className)}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn("flex flex-col gap-2.5", className)}
      {...props}
    />
  )
}

export { Card, CardInk, CardHeader, CardTitle, CardDescription, CardContent }
