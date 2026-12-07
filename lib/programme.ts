// Programme d'entraînement : statique, pas en base.

export type TypeSeance = "A" | "B" | "C"

export const TYPES_SEANCE: readonly TypeSeance[] = ["A", "B", "C"]

export interface Exercice {
  /** Identifiant stable, utilisé comme `exercice_id` dans la table `charges`. */
  id: string
  nom: string
  series: string
  poidsDuCorps?: boolean
}

export const PROGRAMME: Record<TypeSeance, Exercice[]> = {
  A: [
    { id: "squat-barre", nom: "Squat barre", series: "4 × 6–8" },
    { id: "developpe-couche", nom: "Développé couché", series: "4 × 6–8" },
    { id: "rowing-barre", nom: "Rowing barre", series: "3 × 8–10" },
    {
      id: "developpe-militaire-halteres",
      nom: "Développé militaire haltères",
      series: "3 × 8–10",
    },
    {
      id: "gainage-planche",
      nom: "Gainage planche",
      series: "3 × 45 s",
      poidsDuCorps: true,
    },
  ],
  B: [
    {
      id: "souleve-de-terre-roumain",
      nom: "Soulevé de terre roumain",
      series: "3 × 8–10",
    },
    {
      id: "tractions-tirage-vertical",
      nom: "Tractions ou tirage vertical",
      series: "4 × 6–10",
    },
    {
      id: "developpe-incline-halteres",
      nom: "Développé incliné haltères",
      series: "3 × 8–10",
    },
    { id: "fentes-halteres", nom: "Fentes haltères", series: "3 × 10 par jambe" },
    { id: "face-pull-poulie", nom: "Face pull poulie", series: "3 × 12–15" },
  ],
  C: [
    { id: "presse-a-cuisses", nom: "Presse à cuisses", series: "3 × 10–12" },
    {
      id: "dips-pompes-lestees",
      nom: "Dips ou pompes lestées",
      series: "3 × 8–12",
    },
    {
      id: "tirage-horizontal-poulie",
      nom: "Tirage horizontal poulie",
      series: "3 × 10–12",
    },
    { id: "hip-thrust", nom: "Hip thrust", series: "3 × 8–10" },
    { id: "elevations-laterales", nom: "Élévations latérales", series: "3 × 12–15" },
    {
      id: "releves-de-jambes-suspendu",
      nom: "Relevés de jambes suspendu",
      series: "3 × 10–12",
      poidsDuCorps: true,
    },
  ],
}

/** Planification par défaut, par indice de jour (0 = lundi) : A lundi, B mercredi, C vendredi. */
export const PLANIFICATION: Readonly<Record<number, TypeSeance>> = {
  0: "A",
  2: "B",
  4: "C",
}

export const REPOS = "Repos : 1 min 30 à 2 min entre les séries"

export const REGLE_PROGRESSION =
  "Haut de la fourchette atteint sur toutes les séries\u00a0? Ajoute 2,5 kg la prochaine fois."

export const IDS_EXERCICES: ReadonlySet<string> = new Set(
  TYPES_SEANCE.flatMap((type) => PROGRAMME[type].map((exercice) => exercice.id))
)
