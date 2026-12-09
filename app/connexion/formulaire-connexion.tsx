"use client"

import { useState, useTransition } from "react"
import { useSearchParams } from "next/navigation"
import { demanderLien, verifierCode } from "@/app/actions/auth"
import { useHorsLigne } from "@/components/hors-ligne"
import { Button } from "@/components/ui/button"

const CHAMP =
  "min-h-[52px] w-full rounded-full border border-transparent bg-ink-field px-5 text-[17px] text-ink-foreground outline-none placeholder:text-ink-muted/70 focus-visible:border-ink-accent"

export function FormulaireConnexion() {
  const lienExpire = useSearchParams().get("erreur") === "lien"
  const horsLigne = useHorsLigne()
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [envoye, setEnvoye] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [enCours, demarrer] = useTransition()

  function envoyerLien(formData: FormData) {
    const saisie = String(formData.get("email") ?? "")
    setErreur(null)
    demarrer(async () => {
      try {
        const resultat = await demanderLien(saisie)
        if (resultat.ok) setEnvoye(true)
        else setErreur(resultat.erreur)
      } catch {
        setErreur("Réseau indisponible. Réessaie dans un instant.")
      }
    })
  }

  function validerCode() {
    setErreur(null)
    demarrer(async () => {
      try {
        const resultat = await verifierCode(email, code)
        if (resultat && !resultat.ok) setErreur(resultat.erreur)
      } catch {
        setErreur("Réseau indisponible. Réessaie dans un instant.")
      }
    })
  }

  if (envoye) {
    return (
      <div className="flex flex-col gap-3">
        <p role="status" className="rounded-lg border border-ink-track p-3.5 text-[15px]">
          Si cette adresse est autorisée, un email vient de partir. Ouvre le lien sur cet
          appareil, ou saisis ici le code qu&apos;il contient.
        </p>
        <form action={validerCode} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5 text-sm text-ink-muted">
            Code reçu par email
            <input
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={10}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              className={`${CHAMP} chiffre tracking-[0.2em]`}
            />
          </label>
          <Button
            type="submit"
            variant="onInk"
            size="lg"
            disabled={enCours || horsLigne || code.length < 6}
          >
            {enCours ? "Vérification…" : "Valider le code"}
          </Button>
        </form>
        {erreur ? (
          <p role="alert" className="text-sm font-semibold">
            {erreur}
          </p>
        ) : null}
        <button
          type="button"
          className="min-h-11 self-start text-sm text-ink-muted underline underline-offset-4"
          onClick={() => {
            setEnvoye(false)
            setCode("")
            setErreur(null)
          }}
        >
          Utiliser une autre adresse
        </button>
      </div>
    )
  }

  return (
    <form action={envoyerLien} className="flex flex-col gap-3">
      {lienExpire ? (
        <p role="alert" className="rounded-lg border border-ink-track p-3.5 text-[15px]">
          Ce lien n&apos;est plus valable. Demande-en un nouveau.
        </p>
      ) : null}
      <label className="flex flex-col gap-1.5 text-sm text-ink-muted">
        Ton email
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="toi@exemple.fr"
          className={CHAMP}
        />
      </label>
      <Button type="submit" variant="onInk" size="lg" disabled={enCours || horsLigne}>
        {enCours ? "Envoi…" : "Recevoir le lien de connexion"}
      </Button>
      {erreur ? (
        <p role="alert" className="text-sm font-semibold">
          {erreur}
        </p>
      ) : null}
      <p className="text-sm text-ink-muted">
        Pas de mot de passe : tu reçois un lien par email, valable une fois. L&apos;accès est
        réservé à ton adresse.
      </p>
    </form>
  )
}
