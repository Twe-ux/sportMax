"use client"

import { useInstallee } from "@/components/installation"

// Masqué quand l'app tourne déjà en mode installé.
export function AideInstallation() {
  const installee = useInstallee()
  if (installee) return null

  return (
    <section className="flex flex-col gap-1 rounded-2xl bg-ink-field p-4">
      <span className="font-semibold">Installer sur l&apos;iPhone</span>
      <span className="text-sm text-ink-muted">
        Dans Safari : Partager, puis « Sur l&apos;écran d&apos;accueil ». L&apos;app s&apos;ouvre
        ensuite en plein écran.
      </span>
    </section>
  )
}
