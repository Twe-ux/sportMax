"use server"

import { revalidatePath } from "next/cache"
import { SAISIE_INVALIDE, SESSION_EXPIREE, echec, sessionAction } from "@/lib/action"
import { schemaObjectifs, type Objectifs } from "@/lib/schemas"
import type { Resultat } from "@/lib/types"

/** Enregistre les cibles et objectifs du profil. Tous les écrans les relisent. */
export async function enregistrerObjectifs(saisie: Objectifs): Promise<Resultat> {
  const objectifs = schemaObjectifs.safeParse(saisie)
  if (!objectifs.success) {
    return { ok: false, erreur: objectifs.error.issues[0]?.message ?? SAISIE_INVALIDE.erreur }
  }
  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE

  const { poids, taille, mg, ...reste } = objectifs.data
  const { error } = await session.supabase.from("reglages").upsert(
    {
      user_id: session.userId,
      cible_poids_min: poids.min,
      cible_poids_max: poids.max,
      cible_taille_min: taille.min,
      cible_taille_max: taille.max,
      cible_mg_min: mg.min,
      cible_mg_max: mg.max,
      ...reste,
    },
    { onConflict: "user_id" }
  )
  if (error) return echec("Enregistrement des objectifs", error)

  revalidatePath("/", "layout")
  return { ok: true }
}
