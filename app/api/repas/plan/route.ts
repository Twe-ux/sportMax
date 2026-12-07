import { revalidatePath } from "next/cache"
import { demanderAClaude, ErreurClaude } from "@/lib/claude"
import { ajouterJours, aujourdhuiParis } from "@/lib/dates"
import { lireInventaire, lireReglages } from "@/lib/donnees"
import { nettoyerJour, remplacerCoursesDuPlan } from "@/lib/plan"
import { SYSTEME_PLAN, messagePlan } from "@/lib/prompts"
import { routeClaude } from "@/lib/route-claude"
import { entreePlan, sortiePlan } from "@/lib/schemas"

// Le plan demande plus de temps que les autres routes : 60 s au plus.
export const maxDuration = 60

/**
 * « Préparer mes courses » : plan de repas sur 3, 5 ou 7 jours à partir de
 * demain, puis liste de courses recalculée par le serveur.
 */
export const POST = routeClaude({
  type: "plan",
  entree: entreePlan,
  async traiter({ donnees, supabase, userId }): Promise<{ ok: true }> {
    const aujourdhui = aujourdhuiParis()
    const dates = Array.from({ length: donnees.nb_jours }, (_, i) =>
      ajouterJours(aujourdhui, i + 1)
    )
    const [reglages, inventaire] = await Promise.all([
      lireReglages(supabase),
      lireInventaire(supabase),
    ])
    const enStock = inventaire.filter((produit) => produit.en_stock)

    const sortie = await demanderAClaude({
      schema: sortiePlan,
      systeme: SYSTEME_PLAN,
      message: messagePlan({ dates, reglages, inventaire: enStock }),
      delaiMs: 57_000,
      maxTokens: 24_000,
    })

    // Les dates viennent du serveur, pas du modèle : jour 1 = demain.
    const jours = dates.map((date, i) => nettoyerJour(date, sortie.jours[i]?.repas ?? []))
    if (jours.some((jour) => jour.repas.length === 0)) {
      throw new ErreurClaude(502, "Le plan reçu est incomplet. Réessaie.")
    }

    const archivage = await supabase.from("plans_repas").update({ actif: false }).eq("actif", true)
    if (archivage.error) throw new Error(archivage.error.message)

    const { data: plan, error } = await supabase
      .from("plans_repas")
      .insert({
        user_id: userId,
        date_debut: dates[0],
        nb_jours: donnees.nb_jours,
        contenu: { jours },
        actif: true,
      })
      .select("id")
      .single()
    if (error) throw new Error(error.message)

    await remplacerCoursesDuPlan({
      supabase,
      userId,
      planId: plan.id,
      jours,
      enStock,
      suggestions: sortie.courses,
    })

    revalidatePath("/repas/courses")
    revalidatePath("/repas/placards")
    return { ok: true }
  },
})
