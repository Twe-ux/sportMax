import "server-only"
import type { SupabaseClient } from "@supabase/supabase-js"
import type { Database } from "@/lib/database.types"
import { semaineDe, type DateISO } from "@/lib/dates"
import { exclusionsActives } from "@/lib/exclusions"
import { contenuPlan, type ContenuPlan } from "@/lib/schemas"
import {
  REGLAGES_DEFAUT,
  type AlimentExclu,
  type Article,
  type Mesure,
  type Produit,
  type Reglages,
  type Repas,
  type Seance,
} from "@/lib/types"

// Lectures côté serveur. La RLS limite déjà chaque requête à l'utilisateur
// connecté : aucun filtre sur user_id n'est nécessaire ici.

type Client = SupabaseClient<Database>

function verifier<T>(resultat: { data: T | null; error: { message: string } | null }): T {
  if (resultat.error || resultat.data === null) {
    throw new Error(resultat.error?.message ?? "Lecture impossible")
  }
  return resultat.data
}

export async function lireReglages(supabase: Client): Promise<Reglages> {
  const { data, error } = await supabase
    .from("reglages")
    .select(
      "taille_cm, cible_poids_min, cible_poids_max, cible_taille_min, cible_taille_max, cible_mg_min, cible_mg_max, objectif_kcal, objectif_proteines_g, seances_par_semaine"
    )
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data ?? REGLAGES_DEFAUT
}

/** Mesures de la plus ancienne à la plus récente. */
export async function lireMesures(supabase: Client): Promise<Mesure[]> {
  return verifier(
    await supabase
      .from("mesures")
      .select("id, date, poids_kg, tour_taille_cm, masse_grasse_pct")
      .order("date", { ascending: true })
      .limit(3000)
  )
}

export async function lireSeancesSemaine(supabase: Client, jour: DateISO): Promise<Seance[]> {
  const semaine = semaineDe(jour)
  const lignes = verifier(
    await supabase
      .from("seances")
      .select("date, type")
      .gte("date", semaine[0])
      .lte("date", semaine[6])
      .order("date", { ascending: true })
  )
  return lignes as Seance[]
}

export async function lireCharges(supabase: Client) {
  return verifier(
    await supabase
      .from("charges")
      .select("exercice_id, date, charge_kg")
      .order("date", { ascending: true })
      .limit(5000)
  )
}

export async function lireRepasDuJour(supabase: Client, jour: DateISO): Promise<Repas[]> {
  const lignes = verifier(
    await supabase
      .from("repas")
      .select("id, date, moment, description, kcal, proteines_g, glucides_g, lipides_g, source")
      .eq("date", jour)
      .order("created_at", { ascending: true })
  )
  return lignes as Repas[]
}

export async function lireInventaire(supabase: Client): Promise<Produit[]> {
  const lignes = verifier(
    await supabase
      .from("inventaire")
      .select("id, nom, quantite, emplacement, en_stock")
      .order("nom", { ascending: true })
      .limit(1000)
  )
  return lignes as Produit[]
}

export async function lireCourses(supabase: Client): Promise<Article[]> {
  const lignes = verifier(
    await supabase
      .from("courses")
      .select("id, nom, quantite, rayon, achete, plan_id, source")
      .order("created_at", { ascending: true })
      .limit(1000)
  )
  return lignes as Article[]
}

export interface PlanActif {
  id: string
  date_debut: DateISO
  nb_jours: number
  contenu: ContenuPlan
}

export async function lirePlanActif(supabase: Client): Promise<PlanActif | null> {
  const { data, error } = await supabase
    .from("plans_repas")
    .select("id, date_debut, nb_jours, contenu")
    .eq("actif", true)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null
  const contenu = contenuPlan.safeParse(data.contenu)
  if (!contenu.success) return null
  return {
    id: data.id,
    date_debut: data.date_debut,
    nb_jours: data.nb_jours,
    contenu: contenu.data,
  }
}

// Codes renvoyés tant que la migration `aliments_exclus` n'a pas été appliquée.
const TABLE_ABSENTE = new Set(["42P01", "PGRST205"])

export function estTableAbsente(erreur: { code?: string }): boolean {
  return erreur.code !== undefined && TABLE_ABSENTE.has(erreur.code)
}

/**
 * Aliments exclus encore en vigueur. Sans la table (migration pas encore
 * appliquée), l'application continue comme s'il n'y en avait aucun.
 */
export async function lireAlimentsExclus(
  supabase: Client,
  aujourdhui: DateISO
): Promise<AlimentExclu[]> {
  const { data, error } = await supabase
    .from("aliments_exclus")
    .select("id, nom, allergie, jusqu_au")
    .order("created_at", { ascending: true })
    .limit(200)
  if (error) {
    if (estTableAbsente(error)) return []
    throw new Error(error.message)
  }
  return exclusionsActives(data, aujourdhui)
}
