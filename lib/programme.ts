// Programme d'entraînement : statique, pas en base.

export type TypeSeance = "A" | "B" | "C";

export const TYPES_SEANCE: readonly TypeSeance[] = ["A", "B", "C"];

export interface Exercice {
  /** Identifiant stable, utilisé comme `exercice_id` dans la table `charges`. */
  id: string;
  nom: string;
  series: string;
  poidsDuCorps?: boolean;
  /** Deux ou trois repères d'exécution, affichés à côté de l'animation. */
  consignes: readonly string[];
}

export const PROGRAMME: Record<TypeSeance, Exercice[]> = {
  A: [
    {
      id: "squat-barre",
      nom: "Squat barre",
      series: "4 × 6–8",
      consignes: [
        "Pieds à la largeur des épaules, dos droit.",
        "Descends jusqu'aux cuisses parallèles au sol.",
        "Remonte en poussant dans les talons.",
      ],
    },
    {
      id: "developpe-couche",
      nom: "Développé couché",
      series: "4 × 6–8",
      consignes: [
        "Omoplates serrées, pieds à plat au sol.",
        "Descends la barre jusqu'au milieu de la poitrine.",
        "Pousse sans décoller les fesses du banc.",
      ],
    },
    {
      id: "rowing-barre",
      nom: "Rowing barre",
      series: "3 × 8–10",
      consignes: [
        "Buste penché, dos plat, genoux un peu fléchis.",
        "Tire la barre vers le nombril, coudes près du corps.",
        "Redescends en contrôlant, sans arrondir le dos.",
      ],
    },
    {
      id: "developpe-militaire-halteres",
      nom: "Développé militaire haltères",
      series: "3 × 8–10",
      consignes: [
        "Debout, abdos gainés, haltères à hauteur d'oreilles.",
        "Pousse à la verticale jusqu'à tendre les bras.",
        "Redescends lentement, sans cambrer le dos.",
      ],
    },
    {
      id: "gainage-planche",
      nom: "Gainage planche",
      series: "3 × 45 s",
      poidsDuCorps: true,
      consignes: [
        "Coudes sous les épaules, corps aligné de la tête aux talons.",
        "Serre les abdos et les fessiers.",
        "Ne laisse pas le bassin descendre.",
      ],
    },
  ],
  B: [
    {
      id: "souleve-de-terre-roumain",
      nom: "Soulevé de terre roumain",
      series: "3 × 8–10",
      consignes: [
        "Jambes presque tendues, dos plat.",
        "Recule les hanches, la barre glisse le long des jambes.",
        "Remonte en contractant les fessiers.",
      ],
    },
    {
      id: "tractions-tirage-vertical",
      nom: "Tractions ou tirage vertical",
      series: "4 × 6–10",
      consignes: [
        "Mains un peu plus larges que les épaules.",
        "Tire les coudes vers le bas jusqu'à passer le menton.",
        "Redescends bras tendus, sans à-coup.",
      ],
    },
    {
      id: "developpe-incline-halteres",
      nom: "Développé incliné haltères",
      series: "3 × 8–10",
      consignes: [
        "Banc incliné à 30 degrés environ, omoplates serrées.",
        "Pousse les haltères au-dessus de la poitrine.",
        "Redescends jusqu'à hauteur des épaules.",
      ],
    },
    {
      id: "fentes-halteres",
      nom: "Fentes haltères",
      series: "3 × 10 par jambe",
      consignes: [
        "Grand pas en avant, buste droit.",
        "Descends jusqu'à frôler le sol du genou arrière.",
        "Pousse dans le talon avant pour remonter.",
      ],
    },
    {
      id: "face-pull-poulie",
      nom: "Face pull poulie",
      series: "3 × 12–15",
      consignes: [
        "Poulie à hauteur du visage, bras tendus.",
        "Tire la corde vers le front, coudes hauts.",
        "Écarte les mains en fin de mouvement, puis reviens.",
      ],
    },
  ],
  C: [
    {
      id: "presse-a-cuisses",
      nom: "Presse à cuisses",
      series: "3 × 10–12",
      consignes: [
        "Pieds à la largeur des épaules sur le plateau.",
        "Descends jusqu'à 90 degrés aux genoux, dos collé au siège.",
        "Pousse sans verrouiller les genoux en haut.",
      ],
    },
    {
      id: "dips-pompes-lestees",
      nom: "Dips ou pompes lestées",
      series: "3 × 8–12",
      consignes: [
        "Bras tendus sur les barres, buste un peu penché.",
        "Descends jusqu'à avoir les bras à l'horizontale.",
        "Remonte sans hausser les épaules.",
      ],
    },
    {
      id: "tirage-horizontal-poulie",
      nom: "Tirage horizontal poulie",
      series: "3 × 10–12",
      consignes: [
        "Assis, dos droit, genoux un peu fléchis.",
        "Tire la poignée vers le nombril, coudes le long du corps.",
        "Reviens bras tendus sans arrondir le dos.",
      ],
    },
    {
      id: "hip-thrust",
      nom: "Hip thrust",
      series: "3 × 8–10",
      consignes: [
        "Haut du dos sur le banc, barre sur les hanches.",
        "Monte le bassin jusqu'à aligner épaules, hanches et genoux.",
        "Serre les fessiers en haut, puis redescends.",
      ],
    },
    {
      id: "elevations-laterales",
      nom: "Élévations latérales",
      series: "3 × 12–15",
      consignes: [
        "Debout, coudes légèrement fléchis.",
        "Monte les bras sur les côtés jusqu'à l'horizontale.",
        "Redescends lentement, sans élan.",
      ],
    },
    {
      id: "releves-de-jambes-suspendu",
      nom: "Relevés de jambes suspendu",
      series: "3 × 10–12",
      poidsDuCorps: true,
      consignes: [
        "Suspendu à la barre, épaules engagées.",
        "Monte les jambes sans te balancer.",
        "Redescends lentement, abdos contractés.",
      ],
    },
  ],
};

/** Planification par défaut, par indice de jour (0 = lundi) : A lundi, B mercredi, C vendredi. */
export const PLANIFICATION: Readonly<Record<number, TypeSeance>> = {
  0: "A",
  2: "B",
  4: "C",
};

export const REPOS = "Repos : 1 min 30 à 2 min entre les séries";

export const REGLE_PROGRESSION =
  "Haut de la fourchette atteint sur toutes les séries\u00a0? Ajoute 2,5 kg la prochaine fois.";

export const IDS_EXERCICES: ReadonlySet<string> = new Set(
  TYPES_SEANCE.flatMap((type) =>
    PROGRAMME[type].map((exercice) => exercice.id),
  ),
);
