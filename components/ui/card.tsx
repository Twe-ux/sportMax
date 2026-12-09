import * as React from "react"
import { cn } from "@/lib/utils"

// Aplat sans bordure ni ombre : la carte se détache par sa seule teinte.
// `plate` retire l'aplat : le contenu est posé directement sur le fond.
function Card({
  className,
  plate = false,
  ...props
}: React.ComponentProps<"section"> & { plate?: boolean }) {
  return (
    <section
      data-slot="card"
      className={cn(
        "flex flex-col gap-2.5",
        plate ? "py-1" : "rounded-2xl bg-card p-4 text-card-foreground",
        className
      )}
      {...props}
    />
  )
}

// Carte mise en avant : même aplat, un cran plus clair.
function CardInk({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      data-slot="card-ink"
      className={cn(
        "flex flex-col gap-2.5 rounded-2xl bg-muted px-[18px] py-4 text-foreground",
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
