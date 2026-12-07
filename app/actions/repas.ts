"use server"

import { revalidatePath } from "next/cache"
import { SAISIE_INVALIDE, SESSION_EXPIREE, echec, sessionAction } from "@/lib/action"
import { kcalPourProteines } from "@/lib/calculs"
import { aujourdhuiParis } from "@/lib/dates"
import { schemaAjoutRapide, schemaId, schemaRepas } from "@/lib/schemas"
import type { Moment, Resultat } from "@/lib/types"

function rafraichir() {
  revalidatePath("/")
  revalidatePath("/repas")
}

export interface SaisieRepas {
  /** Présent : modification d'un repas existant. Absent : nouveau repas du jour. */
  id?: string
  moment: Moment
  description: string
  kcal: number
  proteines_g: number
  glucides_g: number | null
  lipides_g: number | null
  source: "claude" | "manuel"
}

export async function enregistrerRepas(saisie: SaisieRepas): Promise<Resultat> {
  const donnees = schemaRepas.safeParse(saisie)
  if (!donnees.success) return SAISIE_INVALIDE
  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE

  const { id, source, ...repas } = donnees.data
  const valeurs = { ...repas, kcal: Math.round(repas.kcal) }

  const { error } = id
    ? // La date et la source d'origine ne changent pas à la modification.
      await session.supabase.from("repas").update(valeurs).eq("id", id)
    : await session.supabase
        .from("repas")
        .insert({ ...valeurs, source, user_id: session.userId, date: aujourdhuiParis() })
  if (error) return echec("Enregistrement du repas", error)

  rafraichir()
  return { ok: true }
}

export async function supprimerRepas(id: string): Promise<Resultat> {
  const identifiant = schemaId.safeParse(id)
  if (!identifiant.success) return SAISIE_INVALIDE
  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE

  const { error } = await session.supabase.from("repas").delete().eq("id", identifiant.data)
  if (error) return echec("Suppression du repas", error)

  rafraichir()
  return { ok: true }
}

/** Boutons +10 g, +20 g, +30 g de l'accueil. */
export async function ajoutRapideProteines(grammes: number): Promise<Resultat> {
  const quantite = schemaAjoutRapide.safeParse(grammes)
  if (!quantite.success) return SAISIE_INVALIDE
  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE

  const { error } = await session.supabase.from("repas").insert({
    user_id: session.userId,
    date: aujourdhuiParis(),
    moment: "collation",
    description: "Ajout rapide",
    kcal: kcalPourProteines(quantite.data),
    proteines_g: quantite.data,
    source: "rapide",
  })
  if (error) return echec("Ajout rapide de protéines", error)

  rafraichir()
  return { ok: true }
}
