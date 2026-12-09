"use server"

import { revalidatePath } from "next/cache"
import { SAISIE_INVALIDE, SESSION_EXPIREE, echec, sessionAction } from "@/lib/action"
import { normaliserNom } from "@/lib/courses"
import { aujourdhuiParis } from "@/lib/dates"
import { estTableAbsente } from "@/lib/donnees"
import { schemaAlimentExclu, schemaId } from "@/lib/schemas"
import type { Resultat } from "@/lib/types"

const MAXIMUM = 40

const MIGRATION_MANQUANTE = {
  ok: false,
  erreur:
    "La table des aliments exclus n'existe pas encore dans Supabase. Lance la migration « aliments_exclus » (voir le README), puis réessaie.",
} as const

function rafraichir() {
  revalidatePath("/repas")
  revalidatePath("/repas/courses")
}

export interface SaisieAlimentExclu {
  nom: string
  allergie: boolean
  /** Dernier jour de l'exclusion ; `null` = sans limite. */
  jusqu_au: string | null
}

/**
 * Ajoute un aliment exclu des recettes. Un aliment déjà présent est remplacé
 * (son type ou sa durée change) ; les exclusions arrivées à leur terme sont
 * retirées au passage.
 */
export async function ajouterAlimentExclu(saisie: SaisieAlimentExclu): Promise<Resultat> {
  const aliment = schemaAlimentExclu.safeParse(saisie)
  if (!aliment.success) {
    return { ok: false, erreur: aliment.error.issues[0]?.message ?? SAISIE_INVALIDE.erreur }
  }
  const aujourdhui = aujourdhuiParis()
  if (aliment.data.jusqu_au !== null && aliment.data.jusqu_au < aujourdhui) {
    return { ok: false, erreur: "La date de fin est déjà passée." }
  }
  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE
  const { supabase, userId } = session

  const { data: existants, error } = await supabase
    .from("aliments_exclus")
    .select("id, nom, jusqu_au")
    .limit(200)
  if (error) {
    return estTableAbsente(error)
      ? MIGRATION_MANQUANTE
      : echec("Lecture des aliments exclus", error)
  }

  const cle = normaliserNom(aliment.data.nom)
  const aRetirer = existants.filter(
    (e) => normaliserNom(e.nom) === cle || (e.jusqu_au !== null && e.jusqu_au < aujourdhui)
  )
  if (existants.length - aRetirer.length >= MAXIMUM) {
    return { ok: false, erreur: `${MAXIMUM} aliments exclus au plus. Retires-en un d'abord.` }
  }
  if (aRetirer.length > 0) {
    const retrait = await supabase
      .from("aliments_exclus")
      .delete()
      .in(
        "id",
        aRetirer.map((e) => e.id)
      )
    if (retrait.error) return echec("Remplacement d'un aliment exclu", retrait.error)
  }

  const insertion = await supabase
    .from("aliments_exclus")
    .insert({ ...aliment.data, user_id: userId })
  if (insertion.error) return echec("Ajout d'un aliment exclu", insertion.error)

  rafraichir()
  return { ok: true }
}

export async function retirerAlimentExclu(id: string): Promise<Resultat> {
  const identifiant = schemaId.safeParse(id)
  if (!identifiant.success) return SAISIE_INVALIDE
  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE

  const { error } = await session.supabase
    .from("aliments_exclus")
    .delete()
    .eq("id", identifiant.data)
  if (error) return echec("Retrait d'un aliment exclu", error)

  rafraichir()
  return { ok: true }
}
