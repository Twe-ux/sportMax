import "server-only"
import type { SupabaseClient } from "@supabase/supabase-js"
import type { z } from "zod"
import { ErreurClaude } from "@/lib/claude"
import type { Database } from "@/lib/database.types"
import { aujourdhuiParis } from "@/lib/dates"
import { lireSession } from "@/lib/session"

export const PLAFOND_APPELS_PAR_JOUR = 60

export type TypeAppel = "estimation" | "idee" | "inventaire" | "plan"

type Client = SupabaseClient<Database>

function json(statut: number, corps: unknown): Response {
  return Response.json(corps, {
    status: statut,
    headers: { "Cache-Control": "no-store" },
  })
}

/** Une requête venue d'un autre site est refusée, même avec les cookies. */
function memeOrigine(requete: Request): boolean {
  const origine = requete.headers.get("origin")
  if (!origine) return true
  const hote = requete.headers.get("x-forwarded-host") ?? requete.headers.get("host")
  try {
    return new URL(origine).host === hote
  } catch {
    return false
  }
}

/** Compte l'appel dans `appels_claude` ; refuse au-delà du plafond du jour. */
async function compterAppel(supabase: Client, userId: string, type: TypeAppel) {
  const date = aujourdhuiParis()
  const { count, error } = await supabase
    .from("appels_claude")
    .select("id", { count: "exact", head: true })
    .eq("date", date)
  if (error) throw new Error(error.message)
  if ((count ?? 0) >= PLAFOND_APPELS_PAR_JOUR) {
    throw new ErreurClaude(
      429,
      `Limite de ${PLAFOND_APPELS_PAR_JOUR} demandes à Claude atteinte pour aujourd'hui. La saisie à la main reste possible.`
    )
  }
  const insertion = await supabase.from("appels_claude").insert({ user_id: userId, date, type })
  if (insertion.error) throw new Error(insertion.error.message)
}

interface Contexte<E> {
  donnees: E
  supabase: Client
  userId: string
}

/**
 * Enveloppe commune aux routes Claude : session (401), entrée validée (400),
 * plafond quotidien (429), puis erreurs traduites en JSON `{ erreur }`.
 */
export function routeClaude<E extends z.ZodType, R>(options: {
  type: TypeAppel
  entree: E
  traiter: (contexte: Contexte<z.infer<E>>) => Promise<R>
}) {
  return async function POST(requete: Request): Promise<Response> {
    if (!memeOrigine(requete)) return json(403, { erreur: "Origine refusée." })

    const session = await lireSession()
    if (!session) return json(401, { erreur: "Session expirée. Reconnecte-toi." })

    let corps: unknown
    try {
      corps = await requete.json()
    } catch {
      return json(400, { erreur: "Demande illisible." })
    }
    const donnees = options.entree.safeParse(corps)
    if (!donnees.success) return json(400, { erreur: "Demande invalide." })

    try {
      await compterAppel(session.supabase, session.userId, options.type)
      const resultat = await options.traiter({
        donnees: donnees.data,
        supabase: session.supabase,
        userId: session.userId,
      })
      return json(200, resultat)
    } catch (erreur) {
      if (erreur instanceof ErreurClaude) return json(erreur.statut, { erreur: erreur.message })
      console.error("Route Claude :", erreur)
      return json(500, { erreur: "Erreur inattendue. Réessaie dans un instant." })
    }
  }
}
