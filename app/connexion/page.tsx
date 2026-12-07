import { Suspense } from "react"
import { AideInstallation } from "./aide-installation"
import { FormulaireConnexion } from "./formulaire-connexion"

export default function PageConnexion() {
  return (
    <div className="min-h-dvh bg-ink text-ink-foreground">
      <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-between gap-10 px-6 pt-[max(96px,calc(env(safe-area-inset-top)+48px))] pb-[max(32px,env(safe-area-inset-bottom))] leading-[1.4]">
        <div className="flex flex-col gap-7">
          <header className="flex flex-col gap-3.5">
            <svg
              aria-hidden="true"
              width="56"
              height="56"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--ink-accent)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12" />
            </svg>
            <h1 className="font-condensed text-[52px] leading-[0.95] font-bold uppercase">
              Suivi forme
            </h1>
            <p className="text-[17px] text-ink-muted">
              Poids, tour de taille, séances et protéines, au même endroit.
            </p>
          </header>
          <Suspense>
            <FormulaireConnexion />
          </Suspense>
        </div>
        <AideInstallation />
      </div>
    </div>
  )
}
