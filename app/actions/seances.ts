"use server"

import { revalidatePath } from "next/cache"
import { SAISIE_INVALIDE, SESSION_EXPIREE, echec, sessionAction } from "@/lib/action"
import { aujourdhuiParis, semaineDe } from "@/lib/dates"
import { PROGRAMME, type TypeSeance } from "@/lib/programme"
import { schemaCaseSeance, schemaSeanceTerminee } from "@/lib/schemas"
import type { Resultat } from "@/lib/types"

function rafraichir() {
  revalidatePath("/")
  revalidatePath("/seances")
}

/**
 * Case de la semaine sur l'accueil : note la séance d'un jour (A, B ou C) ou
 * l'efface (`null`). Limité à la semaine en cours, jusqu'à aujourd'hui.
 */
export async function definirSeance(saisie: {
  date: string
  type: TypeSeance | null
}): Promise<Resultat> {
  const donnees = schemaCaseSeance.safeParse(saisie)
  if (!donnees.success) return SAISIE_INVALIDE
  const { date, type } = donnees.data

  const aujourdhui = aujourdhuiParis()
  if (date > aujourdhui || !semaineDe(aujourdhui).includes(date)) {
    return { ok: false, erreur: "Seuls les jours passés de la semaine en cours se modifient ici." }
  }

  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE

  const { error } =
    type === null
      ? await session.supabase.from("seances").delete().eq("date", date)
      : await session.supabase
          .from("seances")
          .upsert({ user_id: session.userId, date, type }, { onConflict: "user_id,date" })
  if (error) return echec("Enregistrement de la séance", error)

  rafraichir()
  return { ok: true }
}

/**
 * « Terminer la séance X » : enregistre la séance du jour et les charges
 * modifiées. Les charges gardent une ligne par jour, pour l'historique.
 */
export async function terminerSeance(saisie: {
  type: TypeSeance
  charges: { exercice_id: string; charge_kg: number }[]
}): Promise<Resultat> {
  const donnees = schemaSeanceTerminee.safeParse(saisie)
  if (!donnees.success) return SAISIE_INVALIDE
  const { type, charges } = donnees.data

  const exercices = new Set(
    PROGRAMME[type].filter((e) => !e.poidsDuCorps).map((e) => e.id)
  )
  if (charges.some((charge) => !exercices.has(charge.exercice_id))) return SAISIE_INVALIDE

  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE
  const { supabase, userId } = session
  const date = aujourdhuiParis()

  if (charges.length > 0) {
    const { error } = await supabase.from("charges").upsert(
      charges.map((charge) => ({ user_id: userId, date, ...charge })),
      { onConflict: "user_id,exercice_id,date" }
    )
    if (error) return echec("Enregistrement des charges", error)
  }

  const { error } = await supabase
    .from("seances")
    .upsert({ user_id: userId, date, type }, { onConflict: "user_id,date" })
  if (error) return echec("Enregistrement de la séance", error)

  rafraichir()
  return { ok: true }
}
