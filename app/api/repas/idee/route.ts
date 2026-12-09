import { resteDuJour, totauxDuJour } from "@/lib/calculs"
import { pistesPourIdees } from "@/lib/carte"
import { demanderAClaude, ErreurClaude } from "@/lib/claude"
import { trouverProduit } from "@/lib/courses"
import { aujourdhuiParis, heureParis } from "@/lib/dates"
import { lireAlimentsExclus, lireInventaire, lireReglages, lireRepasDuJour } from "@/lib/donnees"
import { contientExclu, lignesExclusions, textesDeRecette } from "@/lib/exclusions"
import { SYSTEME_IDEES, messageIdees, momentSelonHeure } from "@/lib/prompts"
import { routeClaude } from "@/lib/route-claude"
import { entreeIdee, sortieIdee } from "@/lib/schemas"
import type { ReponseIdees } from "@/lib/types"

/**
 * Trois idées de repas. Le serveur calcule lui-même le reste du jour et lit
 * l'inventaire ; il revérifie aussi ce qui est réellement en stock.
 */
export const POST = routeClaude({
  type: "idee",
  entree: entreeIdee,
  async traiter({ donnees, supabase }): Promise<ReponseIdees> {
    const aujourdhui = aujourdhuiParis()
    const [repas, reglages, inventaire, exclusions] = await Promise.all([
      lireRepasDuJour(supabase, aujourdhui),
      lireReglages(supabase),
      lireInventaire(supabase),
      lireAlimentsExclus(supabase, aujourdhui),
    ])
    const enStock = inventaire.filter((produit) => produit.en_stock)
    const totaux = totauxDuJour(
      repas.map((r) => ({
        kcal: r.kcal,
        proteines_g: Number(r.proteines_g),
        glucides_g: null,
        lipides_g: null,
      }))
    )
    const reste = resteDuJour(totaux, {
      kcal: reglages.objectif_kcal,
      proteines_g: reglages.objectif_proteines_g,
    })
    const moment = donnees.moment ?? momentSelonHeure(heureParis())

    const sortie = await demanderAClaude({
      schema: sortieIdee,
      systeme: SYSTEME_IDEES,
      message: messageIdees({
        moment,
        reste,
        reglages,
        inventaire: enStock.filter((produit) => !contientExclu([produit.nom], exclusions)),
        pistes: pistesPourIdees(moment, { exclusions }),
        exclusions: lignesExclusions(exclusions),
      }),
      maxTokens: 6_000,
    })

    // Une idée qui contient un aliment exclu n'est pas montrée.
    const permises = sortie.idees.filter(
      (idee) => !contientExclu([...textesDeRecette(idee), idee.description], exclusions)
    )
    if (permises.length === 0 && sortie.idees.length > 0) {
      throw new ErreurClaude(
        502,
        "Les idées proposées contenaient un aliment que tu as exclu. Elles ont été écartées : réessaie."
      )
    }
    const idees = permises.slice(0, 3).map((idee) => ({
      titre: idee.titre.trim().slice(0, 120),
      description: idee.description.trim().slice(0, 600),
      kcal: Math.max(0, Math.round(idee.kcal)),
      proteines_g: Math.max(0, Math.round(idee.proteines_g)),
      ingredients: idee.ingredients.slice(0, 20).map((ingredient) => {
        const produit = trouverProduit(ingredient.nom, enStock)
        return {
          nom: ingredient.nom.trim().slice(0, 80),
          quantite: ingredient.quantite.trim().slice(0, 40),
          en_stock: Boolean(produit),
          produit_id: produit?.id ?? null,
        }
      }),
    }))
    if (idees.length === 0) {
      throw new ErreurClaude(502, "Claude n'a proposé aucune idée. Réessaie.")
    }
    return { moment, idees }
  },
})
