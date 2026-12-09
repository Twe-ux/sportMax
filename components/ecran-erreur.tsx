import type { ReactNode } from "react"

/**
 * Référence d'une erreur venue du serveur : elle permet de retrouver la ligne
 * correspondante dans les logs. Le message d'origine, lui, n'atteint jamais le
 * navigateur en production.
 */
export function referenceErreur(erreur: unknown): string | null {
  if (erreur instanceof Error && "digest" in erreur && typeof erreur.digest === "string") {
    return erreur.digest
  }
  return null
}

/** Écran plein, fond encre : erreur inattendue ou page introuvable. */
export function EcranErreur({
  titre,
  children,
  actions,
  reference,
}: {
  titre: string
  children: ReactNode
  actions: ReactNode
  reference?: string | null
}) {
  return (
    <div className="min-h-dvh bg-ink text-ink-foreground">
      <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center gap-6 px-7 pt-[max(40px,env(safe-area-inset-top))] pb-[max(32px,env(safe-area-inset-bottom))]">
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
          <h1 className="chiffre text-[44px] font-bold uppercase">{titre}</h1>
          <div className="flex flex-col gap-2.5 text-[17px] text-ink-muted">{children}</div>
        </div>
        <div className="flex flex-col gap-2.5">{actions}</div>
        {reference ? (
          <p className="text-[13px] text-ink-muted">Référence de l&apos;erreur : {reference}</p>
        ) : null}
      </main>
    </div>
  )
}
