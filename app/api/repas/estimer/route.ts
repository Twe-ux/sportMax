import { demanderAClaude } from "@/lib/claude"
import { SYSTEME_ESTIMATION, messageEstimation } from "@/lib/prompts"
import { routeClaude } from "@/lib/route-claude"
import { entreeEstimation, sortieEstimation, type Estimation } from "@/lib/schemas"

const borner = (valeur: number, max: number) => Math.min(max, Math.max(0, valeur))

/** Estime un repas décrit en une phrase. Rien n'est enregistré ici. */
export const POST = routeClaude({
  type: "estimation",
  entree: entreeEstimation,
  async traiter({ donnees }): Promise<Estimation> {
    const estimation = await demanderAClaude({
      schema: sortieEstimation,
      systeme: SYSTEME_ESTIMATION,
      message: messageEstimation(donnees.description),
    })
    return {
      kcal: Math.round(borner(estimation.kcal, 10000)),
      proteines_g: Math.round(borner(estimation.proteines_g, 1000)),
      glucides_g: Math.round(borner(estimation.glucides_g, 2000)),
      lipides_g: Math.round(borner(estimation.lipides_g, 1000)),
      hypotheses: estimation.hypotheses
        .map((hypothese) => hypothese.trim().slice(0, 200))
        .filter(Boolean)
        .slice(0, 8),
    }
  },
})
