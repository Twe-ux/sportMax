"use server"

import { redirect } from "next/navigation"
import { z } from "zod"
import { createClient } from "@/lib/supabase/server"
import type { Resultat } from "@/lib/types"

const schemaEmail = z.email().trim().toLowerCase().max(254)
const schemaCode = z.string().trim().regex(/^\d{6,10}$/)

function estAutorise(email: string): boolean {
  const autorise = process.env.ALLOWED_EMAIL?.trim().toLowerCase()
  return Boolean(autorise) && email === autorise
}

function urlDuSite(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "")
}

/**
 * Envoie le lien de connexion. La réponse est la même que l'adresse soit
 * autorisée ou non : une adresse refusée ne reçoit simplement aucun email.
 */
export async function demanderLien(saisie: string): Promise<Resultat> {
  const email = schemaEmail.safeParse(saisie)
  if (!email.success) {
    return { ok: false, erreur: "Cette adresse email n'est pas valide." }
  }

  if (estAutorise(email.data)) {
    const supabase = await createClient()
    const { error } = await supabase.auth.signInWithOtp({
      email: email.data,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${urlDuSite()}/auth/confirm`,
      },
    })
    if (error) {
      console.error("Envoi du lien de connexion impossible :", error.message)
    }
  }

  return { ok: true }
}

/**
 * Connexion par le code reçu dans le même email que le lien. Utile quand
 * l'app est installée sur l'écran d'accueil : sur iOS, le lien s'ouvre dans
 * Safari, qui ne partage pas sa session avec l'app installée.
 */
export async function verifierCode(saisieEmail: string, saisieCode: string): Promise<Resultat> {
  const refus: Resultat = { ok: false, erreur: "Code invalide ou expiré." }
  const email = schemaEmail.safeParse(saisieEmail)
  const code = schemaCode.safeParse(saisieCode)
  if (!email.success || !code.success || !estAutorise(email.data)) return refus

  const supabase = await createClient()
  const { error } = await supabase.auth.verifyOtp({
    email: email.data,
    token: code.data,
    type: "email",
  })
  if (error) return refus

  await supabase.rpc("initialiser_compte")
  redirect("/")
}

export async function seDeconnecter(): Promise<void> {
  const supabase = await createClient()
  await supabase.auth.signOut({ scope: "local" })
  redirect("/connexion")
}
