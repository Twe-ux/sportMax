// Appels aux routes /api depuis le navigateur. La clé Claude reste côté serveur.

export type ReponseClaude<T> = { ok: true; data: T } | { ok: false; erreur: string }

/**
 * `delaiMs` laisse un peu de marge au-delà du délai serveur (20 s, ou 60 s
 * pour le plan) : en temps normal c'est le serveur qui répond l'erreur.
 */
export async function appelerClaude<T>(
  chemin: string,
  corps: unknown,
  delaiMs = 25_000
): Promise<ReponseClaude<T>> {
  try {
    const reponse = await fetch(chemin, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corps),
      signal: AbortSignal.timeout(delaiMs),
    })
    const contenu: unknown = await reponse.json().catch(() => null)
    if (!reponse.ok) {
      const erreur =
        contenu && typeof contenu === "object" && "erreur" in contenu
          ? String(contenu.erreur)
          : "Claude est indisponible pour le moment."
      return { ok: false, erreur }
    }
    return { ok: true, data: contenu as T }
  } catch (erreur) {
    const delaiDepasse = erreur instanceof Error && erreur.name === "TimeoutError"
    return {
      ok: false,
      erreur: delaiDepasse
        ? "Claude met trop de temps à répondre."
        : "Connexion impossible. Vérifie le réseau.",
    }
  }
}
