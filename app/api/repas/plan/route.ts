import { revalidatePath } from "next/cache";
import {
  besoinsDuPlan,
  ciblesParRecette,
  composerPlan,
  rayonsDesRecettes,
  sansDoublon,
  titresDesPlats,
} from "@/lib/carte";
import { demanderAClaude, ErreurClaude } from "@/lib/claude";
import { ajouterJours, aujourdhuiParis } from "@/lib/dates";
import { lireInventaire, lirePlanActif, lireReglages } from "@/lib/donnees";
import { nettoyerJour, remplacerCoursesDuPlan } from "@/lib/plan";
import { SYSTEME_PLAN, messagePlan } from "@/lib/prompts";
import { routeClaude } from "@/lib/route-claude";
import { entreePlan, sortieCarte } from "@/lib/schemas";

// Le plan demande plus de temps que les autres routes : 60 s au plus.
export const maxDuration = 60;
const DELAI_MS = 57_000;
/** En dessous, une demande de complément n'aurait pas le temps d'aboutir. */
const DELAI_COMPLEMENT_MS = 15_000;

/**
 * « Préparer mes courses » : plan de repas sur 3, 5 ou 7 jours à partir de
 * demain, puis liste de courses recalculée par le serveur.
 *
 * Claude fournit une carte de recettes toutes différentes ; le serveur les
 * répartit sur les jours (`lib/carte.ts`). Deux journées ne peuvent donc pas
 * être la copie l'une de l'autre.
 */
export const POST = routeClaude({
  type: "plan",
  entree: entreePlan,
  async traiter({ donnees, supabase, userId }): Promise<{ ok: true }> {
    const aujourdhui = aujourdhuiParis();
    const dates = Array.from({ length: donnees.nb_jours }, (_, i) =>
      ajouterJours(aujourdhui, i + 1),
    );
    const [reglages, inventaire, precedent] = await Promise.all([
      lireReglages(supabase),
      lireInventaire(supabase),
      lirePlanActif(supabase),
    ]);
    const enStock = inventaire.filter((produit) => produit.en_stock);
    const besoins = besoinsDuPlan(donnees.nb_jours);
    const commun = {
      nbJours: donnees.nb_jours,
      cibles: ciblesParRecette(reglages),
      inventaire: enStock,
      platsRecents: precedent ? titresDesPlats(precedent.contenu.jours) : [],
    };

    const debut = Date.now();
    const carte = await demanderAClaude({
      schema: sortieCarte,
      systeme: SYSTEME_PLAN,
      message: messagePlan({ ...commun, besoins }),
      delaiMs: DELAI_MS,
      maxTokens: 24_000,
    });

    // Carte trop courte (plats en double ou manquants) : on demande les plats
    // qui manquent, s'il reste du temps. Sinon le plan se fait avec la carte reçue.
    let plats = sansDoublon(carte.plats);
    const reste = DELAI_MS - (Date.now() - debut);
    if (
      plats.length > 0 &&
      plats.length < besoins.plats &&
      reste >= DELAI_COMPLEMENT_MS
    ) {
      try {
        const complement = await demanderAClaude({
          schema: sortieCarte,
          systeme: SYSTEME_PLAN,
          message: messagePlan({
            ...commun,
            besoins: { ...besoins, plats: besoins.plats - plats.length },
            platsRetenus: plats.map((plat) => plat.titre),
          }),
          delaiMs: reste,
          maxTokens: 12_000,
        });
        plats = sansDoublon([...plats, ...complement.plats]);
      } catch (erreur) {
        if (!(erreur instanceof ErreurClaude)) throw erreur;
      }
    }

    const recettes = { ...carte, plats };
    const jours = composerPlan(dates, recettes).map(nettoyerJour);
    if (jours.length === 0) {
      throw new ErreurClaude(502, "Le plan reçu est incomplet. Réessaie.");
    }

    const archivage = await supabase
      .from("plans_repas")
      .update({ actif: false })
      .eq("actif", true);
    if (archivage.error) throw new Error(archivage.error.message);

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
      .single();
    if (error) throw new Error(error.message);

    await remplacerCoursesDuPlan({
      supabase,
      userId,
      planId: plan.id,
      jours,
      enStock,
      suggestions: rayonsDesRecettes([
        ...recettes.plats,
        ...recettes.petits_dejeuners,
        ...recettes.collations,
      ]),
    });

    revalidatePath("/repas/courses");
    revalidatePath("/repas/placards");
    return { ok: true };
  },
});
