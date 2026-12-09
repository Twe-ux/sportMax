import "server-only"
import { cache } from "react"
import { io } from "next/cache"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

/**
 * Client Supabase, identifiant et adresse de l'utilisateur pour la requête en cours.
 * Le jeton est vérifié (getClaims), jamais lu tel quel depuis le cookie.
 * Renvoie `null` sans session valide.
 */
export const lireSession = cache(async () => {
  // La session et « aujourd'hui » dépendent de l'heure : jamais dans un prérendu
  // (ni à la construction, ni pour un préchargement de lien).
  await io()
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (!userId) return null
  const email = typeof data.claims.email === "string" ? data.claims.email : null
  return { supabase, userId, email }
})

/** Pour les pages : redirige vers /connexion sans session. */
export async function exigerSession() {
  const session = await lireSession()
  if (!session) redirect("/connexion")
  return session
}
