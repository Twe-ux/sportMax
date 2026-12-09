"use client"

import { useSyncExternalStore } from "react"

const REQUETE = "(prefers-reduced-motion: reduce)"

function abonner(rappel: () => void) {
  const media = window.matchMedia(REQUETE)
  media.addEventListener("change", rappel)
  return () => media.removeEventListener("change", rappel)
}

/** Vrai quand la personne a demandé moins d'animations dans ses réglages. */
export function useMouvementReduit(): boolean {
  return useSyncExternalStore(
    abonner,
    () => window.matchMedia(REQUETE).matches,
    () => false
  )
}
