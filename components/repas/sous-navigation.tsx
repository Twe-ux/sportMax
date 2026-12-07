"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

const POSITIONS = [
  { href: "/repas", label: "Journal" },
  { href: "/repas/placards", label: "Placards" },
  { href: "/repas/courses", label: "Courses" },
]

/** Sélecteur à trois positions en haut des écrans Repas. */
export function SousNavigation() {
  const chemin = usePathname()
  return (
    <nav aria-label="Repas" className="grid grid-cols-3 gap-1.5">
      {POSITIONS.map((position) => {
        const active = chemin === position.href
        return (
          <Link
            key={position.href}
            href={position.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center justify-center rounded-md border border-border bg-card text-base font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              active && "border-primary bg-primary text-primary-foreground"
            )}
          >
            {position.label}
          </Link>
        )
      })}
    </nav>
  )
}
