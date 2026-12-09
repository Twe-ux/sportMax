"use client"

import { useSyncExternalStore } from "react"

const REQUETE = "(display-mode: standalone)"

function abonner(rappel: () => void) {
  const media = window.matchMedia(REQUETE)
  media.addEventListener("change", rappel)
  return () => media.removeEventListener("change", rappel)
}

function estInstallee(): boolean {
  const iosAutonome =
    "standalone" in navigator && (navigator as { standalone?: boolean }).standalone === true
  return window.matchMedia(REQUETE).matches || iosAutonome
}

/** Vrai quand l'app tourne en mode installé. `initial` vaut pour le rendu serveur. */
export function useInstallee(initial = false): boolean {
  return useSyncExternalStore(abonner, estInstallee, () => initial)
}
