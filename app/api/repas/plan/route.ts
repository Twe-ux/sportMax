import { revalidatePath } from "next/cache"
import { demanderAClaude, ErreurClaude } from "@/lib/claude"
import { ajouterJours, aujourdhuiParis } from "@/lib/dates"
import { lireInventaire, lireReglages } from "@/lib/donnees"
import { nettoyerJour, remplacerCoursesDuPlan } from "@/lib/plan"
import { SYSTEME_PLAN, messagePlan } from "@/lib/prompts"
import { routeClaude } from "@/lib/route-claude"
import { entreePlan, sortiePlan } from "@/lib/schemas"
import { platsRepetes, VARIETE_MINIMALE, varieteDesPlats } from "@/lib/variete"

// Le plan demande plus de temps que les autres routes : 60 s au plus.
export const maxDuration = 60
const DELAI_MS = 57_000
/** En dessous, une seconde demande n'aurait pas le temps d'aboutir. */
const DELAI_SECONDE_DEMANDE_MS = 20_000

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

    const debut = Date.now()
    const demander = async (platsARenouveler: readonly string[], delaiMs: number) => {
      const sortie = await demanderAClaude({
        schema: sortiePlan,
        systeme: SYSTEME_PLAN,
        message: messagePlan({ dates, reglages, inventaire: enStock, platsARenouveler }),
        delaiMs,
        maxTokens: 24_000,
      })
      // Les dates viennent du serveur, pas du modèle : jour 1 = demain.
      const jours = dates.map((date, i) => nettoyerJour(date, sortie.jours[i]?.repas ?? []))
      return { jours, courses: sortie.courses, variete: varieteDesPlats(jours) }
    }

    let proposition = await demander([], DELAI_MS)
    // Un plan qui recopie la même journée ne sert à rien : s'il reste assez de
    // temps, on en redemande un en nommant les plats répétés, et on garde le
    // plus varié des deux.
    const reste = DELAI_MS - (Date.now() - debut)
    if (proposition.variete < VARIETE_MINIMALE && reste >= DELAI_SECONDE_DEMANDE_MS) {
      try {
        const seconde = await demander(platsRepetes(proposition.jours), reste)
        const complete = seconde.jours.every((jour) => jour.repas.length > 0)
        if (complete && seconde.variete > proposition.variete) proposition = seconde
      } catch (erreur) {
        if (!(erreur instanceof ErreurClaude)) throw erreur
        // La première proposition reste utilisable.
      }
    }

    const { jours } = proposition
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
      suggestions: proposition.courses,
    })

    revalidatePath("/repas/courses")
    revalidatePath("/repas/placards")
    return { ok: true }
  },
})
