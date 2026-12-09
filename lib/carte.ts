import { normaliserNom } from "@/lib/courses";
import type {
  Carte,
  JourPlan,
  PlatCarte,
  Recette,
  RepasPlan,
} from "@/lib/schemas";
import type { Moment, Rayon, Reglages } from "@/lib/types";

// Composition d'un plan de repas à partir d'une carte de recettes.
//
// Demander au modèle des journées entières l'amène à recopier la même journée
// d'un bout à l'autre du plan. On lui demande donc une carte (des plats, des
// petits-déjeuners, des collations, tous différents) et c'est le serveur qui
// répartit les recettes sur les jours : deux plats différents par jour, jamais
// le même plat deux fois dans le plan tant que la carte en compte assez.

/** Nombre de recettes à demander pour un plan de `nbJours` jours. */
export function besoinsDuPlan(nbJours: number) {
  const rotation = nbJours >= 5 ? 3 : 2;
  return {
    plats: nbJours * 2,
    petitsDejeuners: rotation,
    collations: rotation,
  };
}

// Part de l'objectif du jour portée par chaque repas : 20 + 35 + 10 + 35 = 100 %.
const PARTS = { petitDejeuner: 0.2, plat: 0.35, collation: 0.1 } as const;

/** Calories et protéines visées par recette, pour que chaque journée tombe sur l'objectif. */
export function ciblesParRecette(
  reglages: Pick<Reglages, "objectif_kcal" | "objectif_proteines_g">,
) {
  const cible = (part: number) => ({
    kcal: Math.round((reglages.objectif_kcal * part) / 10) * 10,
    proteines_g: Math.ceil(reglages.objectif_proteines_g * part),
  });
  return {
    petitDejeuner: cible(PARTS.petitDejeuner),
    plat: cible(PARTS.plat),
    collation: cible(PARTS.collation),
  };
}

/** Retire les recettes sans titre et celles qui portent le titre d'une précédente. */
export function sansDoublon<R extends { titre: string }>(
  recettes: readonly R[],
): R[] {
  const vus = new Set<string>();
  return recettes.filter((recette) => {
    const cle = normaliserNom(recette.titre);
    if (cle === "" || vus.has(cle)) return false;
    vus.add(cle);
    return true;
  });
}

function enRepas(moment: Moment, recette: Recette): RepasPlan {
  return {
    moment,
    titre: recette.titre,
    description: "",
    kcal: recette.kcal,
    proteines_g: recette.proteines_g,
    ingredients: recette.ingredients.map(({ nom, quantite }) => ({
      nom,
      quantite,
    })),
    etapes: recette.etapes,
  };
}

/**
 * Ordre des plats sur le plan : cases 2i et 2i + 1 pour le déjeuner et le
 * dîner du jour i. La carte est suivie dans l'ordre ; si elle est trop courte,
 * elle reprend au début (les répétitions sont alors les plus espacées
 * possible). Deux plats de même protéine ne tombent pas le même jour quand un
 * échange avec un jour suivant l'évite.
 */
function ordonnerPlats(
  plats: readonly PlatCarte[],
  nbJours: number,
): PlatCarte[] {
  const cases = Array.from(
    { length: nbJours * 2 },
    (_, i) => plats[i % plats.length],
  );
  for (let jour = 0; jour < nbJours; jour++) {
    const midi = cases[2 * jour];
    const soir = cases[2 * jour + 1];
    if (midi.proteine !== soir.proteine) continue;
    for (let autre = 2 * jour + 2; autre < cases.length; autre++) {
      const candidat = cases[autre];
      const voisin = cases[autre % 2 === 0 ? autre + 1 : autre - 1];
      if (
        candidat.proteine !== midi.proteine &&
        voisin.proteine !== soir.proteine
      ) {
        cases[2 * jour + 1] = candidat;
        cases[autre] = soir;
        break;
      }
    }
  }
  return cases;
}

/**
 * Répartit la carte sur les dates du plan. Renvoie une liste vide si la carte
 * ne permet pas de composer une journée (aucun plat, petit-déjeuner ou collation).
 */
export function composerPlan(
  dates: readonly string[],
  carte: Carte,
): JourPlan[] {
  const plats = sansDoublon(carte.plats);
  const petitsDejeuners = sansDoublon(carte.petits_dejeuners);
  const collations = sansDoublon(carte.collations);
  if (
    plats.length === 0 ||
    petitsDejeuners.length === 0 ||
    collations.length === 0
  )
    return [];

  const cases = ordonnerPlats(plats, dates.length);
  return dates.map((date, jour) => ({
    date,
    repas: [
      enRepas("petit_dejeuner", petitsDejeuners[jour % petitsDejeuners.length]),
      enRepas("dejeuner", cases[2 * jour]),
      enRepas("collation", collations[jour % collations.length]),
      enRepas("diner", cases[2 * jour + 1]),
    ],
  }));
}

/** Rayon proposé pour chaque ingrédient d'une ou plusieurs recettes. */
export function rayonsDesRecettes(
  recettes: readonly Recette[],
): { nom: string; quantite: null; rayon: Rayon }[] {
  const vus = new Map<string, { nom: string; quantite: null; rayon: Rayon }>();
  for (const recette of recettes) {
    for (const { nom, rayon } of recette.ingredients) {
      const cle = normaliserNom(nom);
      if (cle !== "" && !vus.has(cle))
        vus.set(cle, { nom, quantite: null, rayon });
    }
  }
  return [...vus.values()];
}

/** Titres des déjeuners et dîners d'un plan, sans doublon. */
export function titresDesPlats(jours: readonly JourPlan[]): string[] {
  return sansDoublon(
    jours.flatMap((jour) =>
      jour.repas.filter(
        (repas) => repas.moment === "dejeuner" || repas.moment === "diner",
      ),
    ),
  ).map((repas) => repas.titre.trim());
}

/** Tous les titres d'un plan, sans doublon, pour ne pas en reproposer un. */
export function titresDuPlan(jours: readonly JourPlan[]): string[] {
  return sansDoublon(jours.flatMap((jour) => jour.repas)).map((repas) =>
    repas.titre.trim(),
  );
}
