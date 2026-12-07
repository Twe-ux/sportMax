import "server-only"
import { lireSession } from "@/lib/session"

export const SESSION_EXPIREE = {
  ok: false,
  erreur: "Session expirée. Reconnecte-toi pour continuer.",
} as const

export const SAISIE_INVALIDE = { ok: false, erreur: "Saisie invalide." } as const

export const ECHEC = {
  ok: false,
  erreur: "Enregistrement impossible. Réessaie dans un instant.",
} as const

/** Session pour une Server Action : `null` si elle a expiré (pas de redirection). */
export async function sessionAction() {
  return lireSession()
}

/** Journalise l'erreur côté serveur et renvoie un message neutre à l'écran. */
export function echec(contexte: string, erreur: { message: string }) {
  console.error(`${contexte} :`, erreur.message)
  return ECHEC
}
