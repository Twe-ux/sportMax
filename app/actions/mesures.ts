"use server"

import { revalidatePath } from "next/cache"
import { SAISIE_INVALIDE, SESSION_EXPIREE, echec, sessionAction } from "@/lib/action"
import { schemaId, schemaMesure } from "@/lib/schemas"
import type { Resultat } from "@/lib/types"

function rafraichir() {
  revalidatePath("/")
  revalidatePath("/mesures")
}

export interface SaisieMesure {
  date: string
  poids_kg: number | null
  tour_taille_cm: number | null
  masse_grasse_pct: number | null
}

/**
 * Enregistre une mesure. Une seule ligne par jour : une seconde saisie le même
 * jour complète ou corrige la première, sans effacer les valeurs non ressaisies.
 */
export async function enregistrerMesure(saisie: SaisieMesure): Promise<Resultat> {
  const mesure = schemaMesure.safeParse(saisie)
  if (!mesure.success) {
    return { ok: false, erreur: mesure.error.issues[0]?.message ?? SAISIE_INVALIDE.erreur }
  }
  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE

  const { date, poids_kg, tour_taille_cm, masse_grasse_pct } = mesure.data
  const { error } = await session.supabase.from("mesures").upsert(
    {
      user_id: session.userId,
      date,
      ...(poids_kg !== null ? { poids_kg } : {}),
      ...(tour_taille_cm !== null ? { tour_taille_cm } : {}),
      ...(masse_grasse_pct !== null ? { masse_grasse_pct } : {}),
    },
    { onConflict: "user_id,date" }
  )
  if (error) return echec("Enregistrement de la mesure", error)

  rafraichir()
  return { ok: true }
}

export async function supprimerMesure(id: string): Promise<Resultat> {
  const identifiant = schemaId.safeParse(id)
  if (!identifiant.success) return SAISIE_INVALIDE
  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE

  const { error } = await session.supabase.from("mesures").delete().eq("id", identifiant.data)
  if (error) return echec("Suppression de la mesure", error)

  rafraichir()
  return { ok: true }
}
