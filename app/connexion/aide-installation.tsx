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

// Masqué quand l'app tourne déjà en mode installé.
export function AideInstallation() {
  const installee = useSyncExternalStore(abonner, estInstallee, () => false)
  if (installee) return null

  return (
    <section className="flex flex-col gap-1 rounded-lg border border-ink-track p-3.5">
      <span className="font-semibold">Installer sur l&apos;iPhone</span>
      <span className="text-sm text-ink-muted">
        Dans Safari : Partager, puis « Sur l&apos;écran d&apos;accueil ». L&apos;app s&apos;ouvre
        ensuite en plein écran.
      </span>
    </section>
  )
}
