import { revalidatePath } from "next/cache"
import {
  canevasDuPlan,
  ciblesParRecette,
  composerPlan,
  departSuivant,
  lignesManquantes,
  rattacher,
  rayonsDesRecettes,
  suiteDuPlan,
  type LigneCanevas,
} from "@/lib/carte"
import { demanderAClaude, ErreurClaude } from "@/lib/claude"
import { ajouterJours, aujourdhuiParis } from "@/lib/dates"
import { lireAlimentsExclus, lireInventaire, lirePlanActif, lireReglages } from "@/lib/donnees"
import { contientExclu, lignesExclusions, textesDeRecette } from "@/lib/exclusions"
import { nettoyerJour, remplacerCoursesDuPlan } from "@/lib/plan"
import { SYSTEME_PLAN, messagePlan } from "@/lib/prompts"
import { routeClaude } from "@/lib/route-claude"
import { entreePlan, sortieRecettes, type RecetteNumerotee } from "@/lib/schemas"

// Le plan demande plus de temps que les autres routes : 60 s au plus.
export const maxDuration = 60
const DELAI_MS = 55_000
/** En dessous, redemander les recettes manquantes n'aurait pas le temps d'aboutir. */
const DELAI_COMPLEMENT_MS = 12_000
/** Recettes par demande : plusieurs petites demandes en parallèle vont plus vite qu'une grande. */
const RECETTES_PAR_DEMANDE = 6

function parPaquets<T>(liste: readonly T[], taille: number): T[][] {
  const paquets: T[][] = []
  for (let i = 0; i < liste.length; i += taille) paquets.push(liste.slice(i, i + taille))
  return paquets
}

/**
 * « Préparer mes courses » : plan de repas sur 3, 5 ou 7 jours à partir de
 * demain, puis liste de courses recalculée par le serveur.
 *
 * Le serveur choisit les plats (`lib/carte.ts`) : un plat différent pour chaque
 * déjeuner et chaque dîner. Claude n'écrit que la recette de chacun. Deux
 * journées ne peuvent donc pas être la copie l'une de l'autre.
 *
 * Aliments exclus (allergies, aliments non consommés) : les plats qui en
 * contiennent ne sont pas tirés, Claude reçoit la liste, et une recette qui en
 * utiliserait un malgré tout est écartée puis redemandée.
 */
export const POST = routeClaude({
  type: "plan",
  entree: entreePlan,
  async traiter({ donnees, supabase, userId }): Promise<{ ok: true }> {
    const aujourdhui = aujourdhuiParis()
    const dates = Array.from({ length: donnees.nb_jours }, (_, i) =>
      ajouterJours(aujourdhui, i + 1)
    )
    const [reglages, inventaire, precedent, exclusions] = await Promise.all([
      lireReglages(supabase),
      lireInventaire(supabase),
      lirePlanActif(supabase),
      lireAlimentsExclus(supabase, aujourdhui),
    ])
    const enStock = inventaire.filter((produit) => produit.en_stock)
    // Un produit exclu resté dans les placards n'est pas proposé à Claude.
    const utilisables = enStock.filter((produit) => !contientExclu([produit.nom], exclusions))
    const cibles = ciblesParRecette(reglages)
    const depart = departSuivant(
      precedent
        ? {
            depart: precedent.contenu.depart,
            suite: precedent.contenu.suite,
            nbJours: precedent.nb_jours,
          }
        : null
    )
    const canevas = canevasDuPlan(donnees.nb_jours, depart, exclusions)
    const suite = suiteDuPlan(donnees.nb_jours, depart, exclusions)

    const debut = Date.now()
    const reste = () => DELAI_MS - (Date.now() - debut)
    /** Demande les recettes de ces lignes ; une demande en échec ne bloque pas les autres. */
    const ecrire = async (lignes: readonly LigneCanevas[]): Promise<RecetteNumerotee[]> => {
      const reponses = await Promise.allSettled(
        parPaquets(lignes, RECETTES_PAR_DEMANDE).map(async (paquet) => {
          const sortie = await demanderAClaude({
            schema: sortieRecettes,
            systeme: SYSTEME_PLAN,
            message: messagePlan({
              lignes: paquet,
              cibles,
              inventaire: utilisables,
              exclusions: lignesExclusions(exclusions),
            }),
            delaiMs: Math.max(reste(), 1_000),
            maxTokens: 8_000,
          })
          // Une recette qui contient un aliment exclu est écartée : elle sera redemandée.
          return rattacher(paquet, sortie.recettes).filter(
            (recette) => !contientExclu(textesDeRecette(recette), exclusions)
          )
        })
      )
      const erreurs = reponses.filter((r) => r.status === "rejected").map((r) => r.reason)
      const inattendue = erreurs.find((erreur) => !(erreur instanceof ErreurClaude))
      if (inattendue) throw inattendue
      const recettes = reponses.flatMap((r) => (r.status === "fulfilled" ? r.value : []))
      // Aucune réponse du tout : l'erreur de Claude est plus parlante qu'un plan incomplet.
      if (recettes.length === 0 && erreurs.length > 0) throw erreurs[0]
      return recettes
    }

    let recettes = await ecrire(canevas)
    const manquantes = lignesManquantes(canevas, recettes)
    if (manquantes.length > 0 && reste() >= DELAI_COMPLEMENT_MS) {
      try {
        recettes = [...recettes, ...(await ecrire(manquantes))]
      } catch (erreur) {
        if (!(erreur instanceof ErreurClaude)) throw erreur
      }
    }

    const jours = composerPlan(dates, canevas, recettes).map(nettoyerJour)
    if (jours.length === 0) {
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
        contenu: { jours, depart, suite },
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
      suggestions: rayonsDesRecettes(recettes),
    })

    revalidatePath("/repas/courses")
    revalidatePath("/repas/placards")
    return { ok: true }
  },
})
