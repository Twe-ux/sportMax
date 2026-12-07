"use client"

import { useSyncExternalStore } from "react"

function abonner(rappel: () => void) {
  window.addEventListener("online", rappel)
  window.addEventListener("offline", rappel)
  return () => {
    window.removeEventListener("online", rappel)
    window.removeEventListener("offline", rappel)
  }
}

/** Vrai quand le navigateur n'a plus de réseau. Toujours faux au rendu serveur. */
export function useHorsLigne(): boolean {
  return useSyncExternalStore(
    abonner,
    () => !navigator.onLine,
    () => false
  )
}
