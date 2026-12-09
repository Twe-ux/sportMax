import { revalidatePath } from "next/cache"
import { pistesPourIdees, rayonsDesRecettes, titresDuPlan } from "@/lib/carte"
import { demanderAClaude, ErreurClaude } from "@/lib/claude"
import { aujourdhuiParis } from "@/lib/dates"
import {
  lireAlimentsExclus,
  lireCourses,
  lireInventaire,
  lirePlanActif,
  lireReglages,
} from "@/lib/donnees"
import { contientExclu, lignesExclusions, textesDeRecette } from "@/lib/exclusions"
import { ingredientsDuPlan, nettoyerRepas, remplacerCoursesDuPlan } from "@/lib/plan"
import { SYSTEME_REMPLACEMENT, messageRemplacement } from "@/lib/prompts"
import { routeClaude } from "@/lib/route-claude"
import { entreeRemplacement, sortieRemplacement } from "@/lib/schemas"

/** « Proposer autre chose » : remplace un repas du plan et ajuste la liste de courses. */
export const POST = routeClaude({
  type: "plan",
  entree: entreeRemplacement,
  async traiter({ donnees, supabase, userId }): Promise<{ ok: true }> {
    const [plan, reglages, inventaire, courses, exclusions] = await Promise.all([
      lirePlanActif(supabase),
      lireReglages(supabase),
      lireInventaire(supabase),
      lireCourses(supabase),
      lireAlimentsExclus(supabase, aujourdhuiParis()),
    ])
    const jour = plan?.contenu.jours.find((j) => j.date === donnees.date)
    const aRemplacer = jour?.repas.find((r) => r.moment === donnees.moment)
    if (!plan || !jour || !aRemplacer) {
      throw new ErreurClaude(404, "Ce repas ne fait plus partie du plan.")
    }
    const enStock = inventaire.filter((produit) => produit.en_stock)

    const sortie = await demanderAClaude({
      schema: sortieRemplacement,
      systeme: SYSTEME_REMPLACEMENT,
      message: messageRemplacement({
        moment: donnees.moment,
        aRemplacer,
        autresRepasDuJour: jour.repas.filter((r) => r !== aRemplacer),
        ingredientsDuPlan: ingredientsDuPlan(plan.contenu.jours),
        titresDuPlan: titresDuPlan(plan.contenu.jours),
        pistes: pistesPourIdees(donnees.moment, { exclusions }),
        reglages,
        inventaire: enStock.filter((produit) => !contientExclu([produit.nom], exclusions)),
        exclusions: lignesExclusions(exclusions),
      }),
      maxTokens: 6_000,
    })
    if (contientExclu(textesDeRecette(sortie.repas), exclusions)) {
      throw new ErreurClaude(
        502,
        "La recette proposée contenait un aliment que tu as exclu. Elle a été écartée : réessaie."
      )
    }

    const { titre, kcal, proteines_g, etapes } = sortie.repas
    const nouveau = nettoyerRepas({
      moment: donnees.moment,
      titre,
      description: "",
      kcal,
      proteines_g,
      ingredients: sortie.repas.ingredients.map(({ nom, quantite }) => ({
        nom,
        quantite,
      })),
      etapes,
    })
    const jours = plan.contenu.jours.map((j) =>
      j.date === donnees.date
        ? { ...j, repas: j.repas.map((r) => (r === aRemplacer ? nouveau : r)) }
        : j
    )

    const { error } = await supabase
      .from("plans_repas")
      .update({ contenu: { ...plan.contenu, jours } })
      .eq("id", plan.id)
    if (error) throw new Error(error.message)

    await remplacerCoursesDuPlan({
      supabase,
      userId,
      planId: plan.id,
      jours,
      enStock,
      // Rayons déjà connus pour le reste du plan, plus ceux du nouveau repas.
      suggestions: [
        ...courses.filter((a) => a.source === "plan"),
        ...rayonsDesRecettes([sortie.repas]),
      ],
    })

    revalidatePath("/repas/courses")
    return { ok: true }
  },
})
