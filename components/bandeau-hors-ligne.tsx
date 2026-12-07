"use client"

import { WifiOffIcon } from "lucide-react"
import { useHorsLigne } from "@/components/hors-ligne"

export const MESSAGE_HORS_LIGNE = "Hors ligne, la saisie reprendra au retour du réseau"

export function BandeauHorsLigne() {
  const horsLigne = useHorsLigne()
  if (!horsLigne) return null

  return (
    <div
      role="status"
      className="sticky top-0 z-40 flex items-center justify-center gap-2 bg-ink px-4 pt-[max(8px,env(safe-area-inset-top))] pb-2 text-center text-sm font-medium text-ink-foreground"
    >
      <WifiOffIcon aria-hidden="true" className="size-4 shrink-0" />
      {MESSAGE_HORS_LIGNE}
    </div>
  )
}
