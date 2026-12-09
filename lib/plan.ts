import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { deduireCourses, normaliserNom, trouverProduit } from "@/lib/courses";
import type { Database } from "@/lib/database.types";
import type { JourPlan, RepasPlan } from "@/lib/schemas";
import type { Rayon } from "@/lib/types";

type Client = SupabaseClient<Database>;

/** Repas renvoyé par le modèle, ramené à des valeurs sûres pour l'affichage et la base. */
export function nettoyerRepas(repas: RepasPlan): RepasPlan {
  return {
    moment: repas.moment,
    titre: repas.titre.trim().slice(0, 120),
    description: repas.description.trim().slice(0, 400),
    kcal: Math.max(0, Math.round(repas.kcal)),
    proteines_g: Math.max(0, Math.round(repas.proteines_g)),
    ingredients: repas.ingredients
      .map((ingredient) => ({
        nom: ingredient.nom.trim().slice(0, 80),
        quantite: ingredient.quantite.trim().slice(0, 40),
      }))
      .filter((ingredient) => ingredient.nom !== "")
      .slice(0, 20),
    etapes: (repas.etapes ?? [])
      .map((etape) => etape.trim().slice(0, 240))
      .filter((etape) => etape !== "")
      .slice(0, 6),
  };
}

/** Journée d'un plan, chaque repas ramené à des valeurs sûres. */
export function nettoyerJour(jour: JourPlan): JourPlan {
  return { date: jour.date, repas: jour.repas.map(nettoyerRepas) };
}

interface Suggestion {
  nom: string;
  quantite: string | null;
  rayon: Rayon | null;
}

/**
 * Recalcule la liste de courses du plan : les ingrédients absents de
 * l'inventaire, moins ce qui est déjà sur la liste (acheté ou ajouté à la
 * main). Les anciens articles du plan non achetés sont remplacés.
 */
export async function remplacerCoursesDuPlan(options: {
  supabase: Client;
  userId: string;
  planId: string;
  jours: readonly JourPlan[];
  enStock: readonly { nom: string }[];
  suggestions: readonly Suggestion[];
}): Promise<void> {
  const { supabase, userId, planId, jours, enStock, suggestions } = options;

  const retrait = await supabase
    .from("courses")
    .delete()
    .eq("source", "plan")
    .eq("achete", false);
  if (retrait.error) throw new Error(retrait.error.message);

  const { data: restants, error } = await supabase
    .from("courses")
    .select("nom");
  if (error) throw new Error(error.message);

  const ingredients = jours.flatMap((jour) =>
    jour.repas.flatMap((repas) => repas.ingredients),
  );
  const articles = deduireCourses(ingredients, enStock, suggestions).filter(
    (article) => !trouverProduit(article.nom, restants),
  );
  if (articles.length === 0) return;

  const insertion = await supabase.from("courses").insert(
    articles.map((article) => ({
      user_id: userId,
      plan_id: planId,
      source: "plan",
      nom: article.nom.slice(0, 80),
      quantite: article.quantite?.slice(0, 40) ?? null,
      rayon: article.rayon,
    })),
  );
  if (insertion.error) throw new Error(insertion.error.message);
}

/** Les noms d'ingrédients du plan, sans doublon, pour guider un remplacement. */
export function ingredientsDuPlan(jours: readonly JourPlan[]): string[] {
  const vus = new Map<string, string>();
  for (const jour of jours) {
    for (const repas of jour.repas) {
      for (const ingredient of repas.ingredients) {
        const cle = normaliserNom(ingredient.nom);
        if (!vus.has(cle)) vus.set(cle, ingredient.nom);
      }
    }
  }
  return [...vus.values()];
}
