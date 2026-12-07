"use client"

import { useEffect } from "react"

// Le service worker ne tourne qu'en production : en développement, il
// servirait des ressources périmées.
export function EnregistrementServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return
    if (!("serviceWorker" in navigator)) return
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => {
        // Sans service worker, l'app fonctionne ; seule la page hors ligne manque.
      })
  }, [])

  return null
}
