import type { Tables } from "@/lib/database.types"
import type { TypeSeance } from "@/lib/programme"

// Les colonnes texte contraintes par un CHECK arrivent en `string` dans les
// types générés ; on les resserre ici, au plus près de la base.

export const MOMENTS = [
  { id: "petit_dejeuner", label: "Petit-déjeuner" },
  { id: "dejeuner", label: "Déjeuner" },
  { id: "collation", label: "Collation" },
  { id: "diner", label: "Dîner" },
] as const

export type Moment = (typeof MOMENTS)[number]["id"]

export const IDS_MOMENTS = MOMENTS.map((moment) => moment.id) as [Moment, ...Moment[]]

export function libelleMoment(moment: Moment): string {
  return MOMENTS.find((m) => m.id === moment)?.label ?? moment
}

export const EMPLACEMENTS = [
  { id: "frigo", label: "Frigo" },
  { id: "placard", label: "Placard" },
  { id: "congelateur", label: "Congélateur" },
] as const

export type Emplacement = (typeof EMPLACEMENTS)[number]["id"]

export const IDS_EMPLACEMENTS = EMPLACEMENTS.map((e) => e.id) as [Emplacement, ...Emplacement[]]

export const RAYONS = ["fruits et légumes", "frais", "épicerie", "surgelés", "autre"] as const

export type Rayon = (typeof RAYONS)[number]

export type SourceRepas = "claude" | "manuel" | "rapide"
export type SourceCourse = "plan" | "manuel" | "rachat"

export type Reglages = Omit<Tables<"reglages">, "user_id" | "created_at">

export const REGLAGES_DEFAUT: Reglages = {
  taille_cm: 178,
  cible_poids_min: 70,
  cible_poids_max: 72,
  cible_taille_min: 80,
  cible_taille_max: 84,
  cible_mg_min: 12,
  cible_mg_max: 14,
  objectif_kcal: 2150,
  objectif_proteines_g: 130,
  seances_par_semaine: 3,
}

export type Mesure = Pick<
  Tables<"mesures">,
  "id" | "date" | "poids_kg" | "tour_taille_cm" | "masse_grasse_pct"
>

export type Seance = { date: string; type: TypeSeance }

export type Repas = Omit<
  Pick<
    Tables<"repas">,
    "id" | "date" | "description" | "kcal" | "proteines_g" | "glucides_g" | "lipides_g"
  >,
  never
> & { moment: Moment; source: SourceRepas }

export type Produit = Pick<Tables<"inventaire">, "id" | "nom" | "quantite" | "en_stock"> & {
  emplacement: Emplacement
}

export type Article = Pick<Tables<"courses">, "id" | "nom" | "quantite" | "achete" | "plan_id"> & {
  rayon: Rayon | null
  source: SourceCourse
}

/** Aliment exclu des recettes ; `jusqu_au` nul = sans limite. */
export type AlimentExclu = Pick<Tables<"aliments_exclus">, "id" | "nom" | "allergie" | "jusqu_au">

// Réponse de /api/repas/idee.
export interface IngredientIdee {
  nom: string
  quantite: string
  en_stock: boolean
  /** Produit de l'inventaire correspondant, quand il est en stock. */
  produit_id: string | null
}

export interface Idee {
  titre: string
  description: string
  kcal: number
  proteines_g: number
  ingredients: IngredientIdee[]
}

export interface ReponseIdees {
  moment: Moment
  idees: Idee[]
}

/** Résultat d'une Server Action : jamais d'exception pour une erreur attendue. */
export type Resultat<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | { ok: false; erreur: string }
