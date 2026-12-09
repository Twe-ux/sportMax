import { z } from "zod"
import { estDateISO } from "@/lib/dates"
import { IDS_EXERCICES, TYPES_SEANCE } from "@/lib/programme"
import { IDS_EMPLACEMENTS, IDS_MOMENTS, RAYONS } from "@/lib/types"

// ---------------------------------------------------------------- saisies

const dateISO = z.string().refine(estDateISO, "Date invalide")
const texteCourt = (max: number) => z.string().trim().min(1).max(max)
const quantite = z
  .string()
  .trim()
  .max(40)
  .nullable()
  .transform((valeur) => (valeur ? valeur : null))

export const schemaMesure = z
  .object({
    date: dateISO,
    poids_kg: z.number().gt(0).lt(500).nullable(),
    tour_taille_cm: z.number().gt(0).lt(300).nullable(),
    masse_grasse_pct: z.number().gt(0).lt(100).nullable(),
  })
  .refine(
    (m) => m.poids_kg !== null || m.tour_taille_cm !== null || m.masse_grasse_pct !== null,
    "Renseigne au moins une valeur."
  )

const plage = (max: number, nom: string) => {
  const borne = z
    .number(`${nom} : un nombre est attendu.`)
    .gt(0, `${nom} : la valeur doit être positive.`)
    .lt(max, `${nom} : moins de ${max}.`)
  return z
    .object({ min: borne, max: borne })
    .refine((p) => p.min <= p.max, `${nom} : le minimum dépasse le maximum.`)
}

const entier = (nom: string, min: number, max: number, unite = "") =>
  z
    .number(`${nom} : un nombre est attendu.`)
    .int(`${nom} : un nombre entier est attendu.`)
    .min(min, `${nom} : ${`${min} ${unite}`.trim()} au moins.`)
    .max(max, `${nom} : ${`${max} ${unite}`.trim()} au plus.`)

/** Objectifs modifiables depuis le profil (table `reglages`). */
export const schemaObjectifs = z.object({
  poids: plage(500, "Poids cible"),
  taille: plage(300, "Tour de taille cible"),
  mg: plage(100, "Masse grasse cible"),
  objectif_kcal: entier("Calories", 800, 6000, "kcal"),
  objectif_proteines_g: entier("Protéines", 20, 400, "g"),
  seances_par_semaine: entier("Séances par semaine", 1, 7),
})
export type Objectifs = z.infer<typeof schemaObjectifs>

export const schemaTypeSeance = z
  .enum(TYPES_SEANCE as [string, ...string[]])
  .transform((type) => type as (typeof TYPES_SEANCE)[number])

export const schemaCaseSeance = z.object({
  date: dateISO,
  type: schemaTypeSeance.nullable(),
})

export const schemaSeanceTerminee = z.object({
  type: schemaTypeSeance,
  charges: z
    .array(
      z.object({
        exercice_id: z.string().refine((id) => IDS_EXERCICES.has(id), "Exercice inconnu"),
        charge_kg: z.number().min(0).lt(1000),
      })
    )
    .max(20),
})

export const schemaRepas = z.object({
  id: z.uuid().optional(),
  moment: z.enum(IDS_MOMENTS),
  description: texteCourt(500),
  kcal: z.number().min(0).max(10000),
  proteines_g: z.number().min(0).max(1000),
  glucides_g: z.number().min(0).max(2000).nullable(),
  lipides_g: z.number().min(0).max(1000).nullable(),
  source: z.enum(["claude", "manuel"]),
})

export const schemaAjoutRapide = z.union([z.literal(10), z.literal(20), z.literal(30)])

export const schemaProduit = z.object({
  nom: texteCourt(80),
  quantite,
  emplacement: z.enum(IDS_EMPLACEMENTS),
})

export const schemaProduits = z.array(schemaProduit).min(1).max(60)

export const schemaArticle = z.object({
  nom: texteCourt(80),
  quantite,
  rayon: z.enum(RAYONS).nullable(),
})

export const schemaArticles = z.array(schemaArticle).min(1).max(60)

/** Aliment exclu des recettes. Les chevrons sont retirés : le nom est cité dans les consignes. */
export const schemaAlimentExclu = z.object({
  nom: z
    .string()
    .transform((nom) =>
      nom
        .replace(/[<>\n\r]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
    )
    .pipe(z.string().min(1, "Indique un aliment.").max(60, "60 caractères au plus.")),
  allergie: z.boolean(),
  jusqu_au: dateISO.nullable(),
})

export const schemaId = z.uuid()
export const schemaIds = z.array(z.uuid()).min(1).max(100)

// ---------------------------------------------------------------- Claude

// Entrées des routes /api.
export const entreeEstimation = z.object({ description: texteCourt(500) })
export const entreeIdee = z.object({ moment: z.enum(IDS_MOMENTS).optional() })
export const entreeInventaire = z.object({ texte: texteCourt(1000) })
export const entreePlan = z.object({
  nb_jours: z.union([z.literal(3), z.literal(5), z.literal(7)]),
})
export const entreeRemplacement = z.object({
  date: dateISO,
  moment: z.enum(IDS_MOMENTS),
})

// Sorties : schémas donnés au modèle (sortie structurée), puis revalidés ici.
export const sortieEstimation = z.object({
  kcal: z.number(),
  proteines_g: z.number(),
  glucides_g: z.number(),
  lipides_g: z.number(),
  hypotheses: z.array(z.string()),
})

const ingredientIdee = z.object({
  nom: z.string(),
  quantite: z.string(),
  en_stock: z.boolean(),
})

export const ideeRepas = z.object({
  titre: z.string(),
  description: z.string(),
  kcal: z.number(),
  proteines_g: z.number(),
  ingredients: z.array(ingredientIdee),
})

export const sortieIdee = z.object({ idees: z.array(ideeRepas) })

export const sortieInventaire = z.object({
  produits: z.array(
    z.object({
      nom: z.string(),
      quantite: z.string().nullable(),
      emplacement: z.enum(IDS_EMPLACEMENTS),
    })
  ),
})

const ingredientPlan = z.object({ nom: z.string(), quantite: z.string() })

/** Repas tel qu'il est enregistré dans un plan. */
export const repasPlan = z.object({
  moment: z.enum(IDS_MOMENTS),
  titre: z.string(),
  /** Résumé en une phrase (plans d'avant les étapes de préparation). */
  description: z.string(),
  kcal: z.number(),
  proteines_g: z.number(),
  ingredients: z.array(ingredientPlan),
  /** Étapes de préparation, dans l'ordre. */
  etapes: z.array(z.string()).optional(),
})

export const jourPlan = z.object({
  date: z.string(),
  repas: z.array(repasPlan),
})

// Recettes demandées au modèle. Le plan n'est pas demandé jour par jour : le
// modèle fournit une carte de recettes toutes différentes, et le serveur
// compose les journées (`lib/carte.ts`).
const recette = z.object({
  titre: z.string(),
  kcal: z.number(),
  proteines_g: z.number(),
  ingredients: z.array(z.object({ nom: z.string(), quantite: z.string(), rayon: z.enum(RAYONS) })),
  etapes: z.array(z.string()),
})

export const PROTEINES = [
  "volaille",
  "poisson",
  "fruits de mer",
  "œufs",
  "bœuf",
  "porc",
  "légumineuses",
  "tofu",
  "produits laitiers",
] as const

export type Proteine = (typeof PROTEINES)[number]

/** Recettes écrites par le modèle : chacune répond à une ligne numérotée du canevas. */
const recetteNumerotee = recette.extend({ numero: z.number() })
export const sortieRecettes = z.object({ recettes: z.array(recetteNumerotee) })

export const sortieRemplacement = z.object({ repas: recette })

/** Contenu enregistré dans `plans_repas.contenu`. */
export const contenuPlan = z.object({
  jours: z.array(jourPlan),
  /** Position de départ dans les fiches de plats, pour que le plan suivant en prenne d'autres. */
  depart: z.number().optional(),
  /** Position de départ du plan suivant : après la dernière fiche parcourue par celui-ci. */
  suite: z.number().optional(),
})

export type Estimation = z.infer<typeof sortieEstimation>
export type IdeeRepas = z.infer<typeof ideeRepas>
export type ProduitPropose = z.infer<typeof sortieInventaire>["produits"][number]
export type RepasPlan = z.infer<typeof repasPlan>
export type JourPlan = z.infer<typeof jourPlan>
export type Recette = z.infer<typeof recette>
export type RecetteNumerotee = z.infer<typeof recetteNumerotee>
export type ContenuPlan = z.infer<typeof contenuPlan>
