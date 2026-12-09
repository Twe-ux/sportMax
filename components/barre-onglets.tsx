"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

const ONGLETS = [
  {
    href: "/",
    label: "Aujourd'hui",
    trace: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  },
  {
    href: "/mesures",
    label: "Mesures",
    trace: (
      <>
        <path d="M3 3v18h18" />
        <path d="M7 14l4-4 3 3 5-6" />
      </>
    ),
  },
  {
    href: "/seances",
    label: "Séances",
    trace: <path d="M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12" />,
  },
  {
    href: "/repas",
    label: "Repas",
    trace: <path d="M7 3v8a2 2 0 0 0 4 0V3M9 13v8M17 3c-2 2-3 5-3 9h3v9" />,
  },
] as const

function estActif(chemin: string, href: string): boolean {
  return href === "/" ? chemin === "/" : chemin === href || chemin.startsWith(`${href}/`)
}

export function BarreOnglets() {
  const chemin = usePathname()

  return (
    <nav
      aria-label="Navigation"
      className="fixed inset-x-0 bottom-0 z-30 mx-auto grid w-full max-w-[480px] grid-cols-4 border-t border-border bg-background pb-[env(safe-area-inset-bottom)]"
    >
      {ONGLETS.map((onglet) => {
        const actif = estActif(chemin, onglet.href)
        return (
          <Link
            key={onglet.href}
            href={onglet.href}
            aria-current={actif ? "page" : undefined}
            className={cn(
              "flex min-h-(--tabbar-height) flex-col items-center justify-center gap-[3px] text-xs font-semibold",
              actif ? "text-primary" : "text-muted-foreground"
            )}
          >
            <svg
              aria-hidden="true"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {onglet.trace}
            </svg>
            {onglet.label}
          </Link>
        )
      })}
    </nav>
  )
}
