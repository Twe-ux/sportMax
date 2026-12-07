import type { Metadata } from "next"
import { MESSAGE_HORS_LIGNE } from "@/lib/messages"
import { RetourReseau } from "./retour-reseau"

export const metadata: Metadata = { title: "Hors ligne" }

// Page statique, sans aucune donnée : c'est la seule page que le service
// worker garde en cache, pour que l'app s'ouvre même sans réseau.
export default function Page() {
  return (
    <main className="flex min-h-dvh flex-1 flex-col justify-center gap-6 bg-ink px-7 pt-[max(40px,env(safe-area-inset-top))] pb-[max(32px,env(safe-area-inset-bottom))] text-ink-foreground">
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-11 text-ink-accent"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <path d="M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12" />
      </svg>
      <div className="flex flex-col gap-2.5">
        <h1 className="chiffre text-[44px] font-bold uppercase">Hors ligne</h1>
        <p className="text-[17px] text-ink-muted">{MESSAGE_HORS_LIGNE}.</p>
        <p className="text-[15px] text-ink-muted">
          Tes mesures, tes séances et tes repas sont en sécurité. L&apos;app se rouvrira toute
          seule dès que la connexion sera rétablie.
        </p>
      </div>
      <RetourReseau />
    </main>
  )
}
