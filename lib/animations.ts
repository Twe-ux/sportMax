// Animations des exercices : un bonhomme en traits, défini par deux poses
// (départ et arrivée du mouvement). Entre les deux, les membres gardent leur
// longueur : coudes et genoux sont recalculés à chaque image.
//
// Repère : boîte de 120 × 120, y vers le bas, sol à y = 110. De profil, le
// bonhomme regarde vers la droite.

export type Pt = readonly [number, number]

export const SOL = 110
const BUSTE = 28
const COU = 11
const BRAS: readonly [number, number] = [14, 14]
const JAMBES: readonly [number, number] = [24, 24]
const DEMI_EPAULES = 12
const DEMI_HANCHES = 5

type Ancre = "main" | "pied" | "hanche" | "epaule"

/** Matériel qui suit une articulation. */
export type Materiel =
  /** Disque de barre vu de côté (cercle). */
  | { type: "disque"; sur: Ancre; r: number; decalage?: Pt }
  /** Haltère vu de côté ou de face (pastille pleine). */
  | { type: "poids"; sur: Ancre; r: number }
  /** Trait rigide accroché à l'articulation (haltère de face, plateau de presse). */
  | { type: "trait"; sur: Ancre; de: Pt; a: Pt }
  /** Câble tendu entre un point fixe et l'articulation. */
  | { type: "cable"; sur: Ancre; depuis: Pt }

interface PoseProfil {
  hanche: Pt
  /** Inclinaison du buste en degrés : 0 = vertical, positif = penché vers l'avant. */
  buste: number
  main: Pt
  pied: Pt
  /** Seconde jambe, quand les deux ne se superposent pas (fentes). */
  pied2?: Pt
}

interface PoseFace {
  hanche: Pt
  /** Main et pied droits ; le côté gauche est leur miroir. */
  main: Pt
  pied: Pt
}

interface Commun {
  /** Sens de pliure du coude et du genou (choisi à l'œil pour chaque exercice). */
  coude: 1 | -1
  genou: 1 | -1
  /** La main (ou le pied) décrit un arc autour de l'épaule (ou de la hanche). */
  mainEnArc?: boolean
  piedEnArc?: boolean
  bras?: readonly [number, number]
  jambes?: readonly [number, number]
  /** Éléments fixes : banc, barre, poteau… Chaque entrée est une ligne brisée. */
  decor?: readonly (readonly Pt[])[]
  materiel?: readonly Materiel[]
  /** Faux quand le mouvement ne touche pas le sol (tractions, relevés de jambes). */
  sol?: boolean
}

export type Animation =
  | (Commun & {
      vue: "profil"
      a: PoseProfil
      b: PoseProfil
      genou2?: 1 | -1
      /** Du talon vers les orteils. */
      pointe?: Pt
    })
  | (Commun & { vue: "face"; a: PoseFace; b: PoseFace })

// ------------------------------------------------------------- géométrie

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const entre = (a: Pt, b: Pt, t: number): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
const plus = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]]
const moins = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]]
const norme = (v: Pt) => Math.hypot(v[0], v[1])
const miroir = (p: Pt, axe: number): Pt => [2 * axe - p[0], p[1]]

/** Direction du buste pour une inclinaison donnée (0° = vers le haut). */
function direction(degres: number): Pt {
  const r = (degres * Math.PI) / 180
  return [Math.sin(r), -Math.cos(r)]
}

/** Interpole un vecteur en angle et en longueur : la main décrit un arc. */
function enArc(a: Pt, b: Pt, t: number): Pt {
  const angleA = Math.atan2(a[1], a[0])
  let ecart = Math.atan2(b[1], b[0]) - angleA
  if (ecart > Math.PI) ecart -= 2 * Math.PI
  if (ecart < -Math.PI) ecart += 2 * Math.PI
  const angle = angleA + ecart * t
  const longueur = lerp(norme(a), norme(b), t)
  return [Math.cos(angle) * longueur, Math.sin(angle) * longueur]
}

/**
 * Membre à deux segments de longueurs fixes, de `origine` vers `cible` :
 * renvoie l'articulation du milieu (coude, genou) et l'extrémité réellement
 * atteinte (la cible, ou le point le plus proche si elle est hors de portée).
 */
export function membre(
  origine: Pt,
  cible: Pt,
  [l1, l2]: readonly [number, number],
  sens: 1 | -1
): { milieu: Pt; bout: Pt } {
  const v = moins(cible, origine)
  const brute = norme(v) || 0.001
  const u: Pt = [v[0] / brute, v[1] / brute]
  const d = Math.min(Math.max(brute, Math.abs(l1 - l2) + 0.001), l1 + l2)
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a))
  const milieu: Pt = [
    origine[0] + u[0] * a - u[1] * h * sens,
    origine[1] + u[1] * a + u[0] * h * sens,
  ]
  return { milieu, bout: [origine[0] + u[0] * d, origine[1] + u[1] * d] }
}

// ------------------------------------------------------------------ images

export interface Image {
  /** Lignes brisées du corps. Leur nombre est constant d'une image à l'autre. */
  corps: Pt[][]
  tete: Pt
  materiel: (
    | { type: "disque" | "poids"; centre: Pt; r: number }
    | { type: "trait" | "cable"; points: [Pt, Pt] }
  )[]
}

function placerMateriel(
  materiel: readonly Materiel[] | undefined,
  ancres: Record<Ancre, Pt[]>
): Image["materiel"] {
  return (materiel ?? []).flatMap((m) =>
    ancres[m.sur].map((p, cote): Image["materiel"][number] => {
      // Côté gauche d'une vue de face : les décalages sont inversés.
      const sym = (v: Pt): Pt => (cote === 1 ? [-v[0], v[1]] : v)
      switch (m.type) {
        case "disque":
          return { type: "disque", centre: plus(p, sym(m.decalage ?? [0, 0])), r: m.r }
        case "poids":
          return { type: "poids", centre: p, r: m.r }
        case "trait":
          return { type: "trait", points: [plus(p, sym(m.de)), plus(p, sym(m.a))] }
        case "cable":
          return { type: "cable", points: [m.depuis, p] }
      }
    })
  )
}

/** Le bonhomme à l'instant t : 0 = pose de départ, 1 = pose d'arrivée. */
export function image(animation: Animation, t: number): Image {
  const bras = animation.bras ?? BRAS
  const jambes = animation.jambes ?? JAMBES

  if (animation.vue === "profil") {
    const { a, b } = animation
    const hanche = entre(a.hanche, b.hanche, t)
    const epauleDe = (pose: PoseProfil): Pt => {
      const d = direction(pose.buste)
      return [pose.hanche[0] + d[0] * BUSTE, pose.hanche[1] + d[1] * BUSTE]
    }
    const d = direction(lerp(a.buste, b.buste, t))
    const epaule: Pt = [hanche[0] + d[0] * BUSTE, hanche[1] + d[1] * BUSTE]
    const tete: Pt = [epaule[0] + d[0] * COU, epaule[1] + d[1] * COU]

    const cibleMain = animation.mainEnArc
      ? plus(epaule, enArc(moins(a.main, epauleDe(a)), moins(b.main, epauleDe(b)), t))
      : entre(a.main, b.main, t)
    const cible = (pa: Pt, pb: Pt) =>
      animation.piedEnArc
        ? plus(hanche, enArc(moins(pa, a.hanche), moins(pb, b.hanche), t))
        : entre(pa, pb, t)

    const leBras = membre(epaule, cibleMain, bras, animation.coude)
    const jambe = membre(hanche, cible(a.pied, b.pied), jambes, animation.genou)
    const pointe = animation.pointe ?? [8, 0]
    const corps: Pt[][] = [
      [hanche, epaule],
      [epaule, leBras.milieu, leBras.bout],
      [hanche, jambe.milieu, jambe.bout, plus(jambe.bout, pointe)],
    ]
    const pieds = [jambe.bout]
    if (a.pied2 && b.pied2) {
      const seconde = membre(
        hanche,
        cible(a.pied2, b.pied2),
        jambes,
        animation.genou2 ?? animation.genou
      )
      corps.push([hanche, seconde.milieu, seconde.bout, plus(seconde.bout, pointe)])
      pieds.push(seconde.bout)
    }
    return {
      corps,
      tete,
      materiel: placerMateriel(animation.materiel, {
        main: [leBras.bout],
        pied: [pieds[0]],
        hanche: [hanche],
        epaule: [epaule],
      }),
    }
  }

  const { a, b } = animation
  const hanche = entre(a.hanche, b.hanche, t)
  const axe = hanche[0]
  const centre: Pt = [axe, hanche[1] - BUSTE]
  const tete: Pt = [axe, centre[1] - COU]
  const epaule: Pt = [axe + DEMI_EPAULES, centre[1]]
  const epauleDe = (pose: PoseFace): Pt => [
    pose.hanche[0] + DEMI_EPAULES,
    pose.hanche[1] - BUSTE,
  ]
  const hancheDroite: Pt = [axe + DEMI_HANCHES, hanche[1]]
  const cibleMain = animation.mainEnArc
    ? plus(epaule, enArc(moins(a.main, epauleDe(a)), moins(b.main, epauleDe(b)), t))
    : entre(a.main, b.main, t)
  const brasDroit = membre(epaule, cibleMain, bras, animation.coude)
  const jambeDroite = membre(hancheDroite, entre(a.pied, b.pied, t), jambes, animation.genou)
  const g = (p: Pt) => miroir(p, axe)
  return {
    corps: [
      [g(epaule), epaule],
      [hanche, centre],
      [g(hancheDroite), hancheDroite],
      [epaule, brasDroit.milieu, brasDroit.bout],
      [g(epaule), g(brasDroit.milieu), g(brasDroit.bout)],
      [hancheDroite, jambeDroite.milieu, jambeDroite.bout],
      [g(hancheDroite), g(jambeDroite.milieu), g(jambeDroite.bout)],
    ],
    tete,
    materiel: placerMateriel(animation.materiel, {
      main: [brasDroit.bout, g(brasDroit.bout)],
      pied: [jambeDroite.bout, g(jambeDroite.bout)],
      hanche: [hanche],
      epaule: [epaule, g(epaule)],
    }),
  }
}

/**
 * Les images d'un aller-retour complet (départ, arrivée, départ), avec un
 * ralenti aux deux extrémités du mouvement.
 */
export function boucle(animation: Animation, pas = 12): Image[] {
  const aller = Array.from({ length: pas + 1 }, (_, i) =>
    image(animation, (1 - Math.cos((Math.PI * i) / pas)) / 2)
  )
  return [...aller, ...aller.slice(0, -1).reverse()]
}

// ---------------------------------------------------------------- exercices

const DISQUE: Materiel = { type: "disque", sur: "main", r: 7 }
const HALTERE: Materiel = { type: "poids", sur: "main", r: 4.5 }

export const ANIMATIONS: Record<string, Animation> = {
  // --- Séance A
  "squat-barre": {
    vue: "profil",
    a: { hanche: [60, 62], buste: 0, main: [56, 33], pied: [60, SOL] },
    b: { hanche: [48, 89], buste: 34, main: [61, 64], pied: [60, SOL] },
    coude: 1,
    genou: -1,
    mainEnArc: true,
    materiel: [DISQUE],
  },
  "developpe-couche": {
    vue: "profil",
    a: { hanche: [74, 74], buste: -90, main: [46, 46], pied: [94, SOL] },
    b: { hanche: [74, 74], buste: -90, main: [48, 66], pied: [94, SOL] },
    coude: -1,
    genou: -1,
    decor: [
      [
        [28, 80],
        [84, 80],
      ],
      [
        [38, 80],
        [38, SOL],
      ],
      [
        [76, 80],
        [76, SOL],
      ],
    ],
    materiel: [DISQUE],
  },
  "rowing-barre": {
    vue: "profil",
    a: { hanche: [48, 72], buste: 60, main: [72, 86], pied: [58, SOL] },
    b: { hanche: [48, 72], buste: 60, main: [63, 73], pied: [58, SOL] },
    coude: 1,
    genou: -1,
    materiel: [DISQUE],
  },
  "developpe-militaire-halteres": {
    vue: "face",
    a: { hanche: [60, 62], main: [79, 28], pied: [68, SOL] },
    b: { hanche: [60, 62], main: [70, 8], pied: [68, SOL] },
    coude: 1,
    genou: 1,
    materiel: [{ type: "trait", sur: "main", de: [-6, 0], a: [6, 0] }],
  },
  "gainage-planche": {
    vue: "profil",
    a: { hanche: [60, 95], buste: -80.5, main: [46, 105], pied: [107, 104] },
    b: { hanche: [60, 93], buste: -84.5, main: [46, 105], pied: [107, 104] },
    coude: -1,
    genou: -1,
    pointe: [0, 5],
  },

  // --- Séance B
  "souleve-de-terre-roumain": {
    vue: "profil",
    a: { hanche: [60, 62], buste: 0, main: [61, 62], pied: [60, SOL] },
    b: { hanche: [50, 67], buste: 65, main: [75.5, 83], pied: [60, SOL] },
    coude: 1,
    genou: -1,
    mainEnArc: true,
    materiel: [DISQUE],
  },
  "tractions-tirage-vertical": {
    vue: "face",
    a: { hanche: [60, 71], main: [78, 16], pied: [65, 111] },
    b: { hanche: [60, 51], main: [78, 16], pied: [65, 91] },
    coude: 1,
    genou: 1,
    jambes: [20, 20],
    sol: false,
    decor: [
      [
        [24, 16],
        [96, 16],
      ],
    ],
  },
  "developpe-incline-halteres": {
    vue: "profil",
    a: { hanche: [78, 86], buste: -38, main: [58, 36.5], pied: [100, SOL] },
    b: { hanche: [78, 86], buste: -38, main: [64, 58], pied: [100, SOL] },
    coude: -1,
    genou: -1,
    decor: [
      [
        [49.5, 57.5],
        [74, 90],
        [92, 90],
      ],
      [
        [62, 90],
        [62, SOL],
      ],
      [
        [88, 90],
        [88, SOL],
      ],
    ],
    materiel: [HALTERE],
  },
  "fentes-halteres": {
    vue: "profil",
    a: { hanche: [60, 66.5], buste: 4, main: [62, 66], pied: [80, SOL], pied2: [42, SOL] },
    b: { hanche: [60, 85], buste: 4, main: [62, 84.5], pied: [80, SOL], pied2: [42, SOL] },
    coude: 1,
    genou: -1,
    genou2: -1,
    mainEnArc: true,
    materiel: [HALTERE],
  },
  "face-pull-poulie": {
    vue: "profil",
    a: { hanche: [50, 62], buste: -4, main: [75, 38], pied: [50, SOL] },
    b: { hanche: [50, 62], buste: -4, main: [57, 31], pied: [50, SOL] },
    coude: 1,
    genou: -1,
    decor: [
      [
        [102, 22],
        [102, SOL],
      ],
    ],
    materiel: [{ type: "cable", sur: "main", depuis: [102, 40] }],
  },

  // --- Séance C
  "presse-a-cuisses": {
    vue: "profil",
    a: { hanche: [50, 90], buste: -33, main: [51, 83], pied: [84, 58] },
    b: { hanche: [50, 90], buste: -33, main: [51, 83], pied: [68, 72] },
    coude: 1,
    genou: -1,
    pointe: [-5, -5],
    decor: [
      [
        [27, 62],
        [45, 96],
        [60, 96],
      ],
    ],
    materiel: [{ type: "trait", sur: "pied", de: [-8, -8], a: [8, 8] }],
  },
  "dips-pompes-lestees": {
    vue: "profil",
    a: { hanche: [57, 66], buste: 10, main: [62, 66], pied: [40, 96] },
    b: { hanche: [52, 84], buste: 16, main: [62, 66], pied: [35, 106] },
    coude: 1,
    genou: -1,
    pointe: [-6, 3],
    decor: [
      [
        [50, 68.5],
        [76, 68.5],
      ],
      [
        [54, 68.5],
        [54, SOL],
      ],
      [
        [72, 68.5],
        [72, SOL],
      ],
    ],
  },
  "tirage-horizontal-poulie": {
    vue: "profil",
    a: { hanche: [48, 86], buste: 12, main: [79, 70], pied: [90, 92] },
    b: { hanche: [48, 86], buste: -8, main: [58, 72], pied: [90, 92] },
    coude: 1,
    genou: -1,
    pointe: [0, -7],
    decor: [
      [
        [28, 92],
        [64, 92],
      ],
      [
        [34, 92],
        [34, SOL],
      ],
      [
        [58, 92],
        [58, SOL],
      ],
      [
        [94, 80],
        [94, 100],
      ],
      [
        [108, 40],
        [108, SOL],
      ],
    ],
    materiel: [{ type: "cable", sur: "main", depuis: [108, 71] }],
  },
  "hip-thrust": {
    vue: "profil",
    a: { hanche: [62, 86], buste: -50.7, main: [62, 81], pied: [88, SOL] },
    b: { hanche: [68, 69], buste: -88, main: [68, 64], pied: [88, SOL] },
    coude: -1,
    genou: -1,
    decor: [
      [
        [20, SOL],
        [20, 73],
        [38, 73],
        [38, SOL],
      ],
    ],
    materiel: [{ type: "disque", sur: "hanche", r: 7, decalage: [0, -4] }],
  },
  "elevations-laterales": {
    vue: "face",
    a: { hanche: [60, 62], main: [77, 61], pied: [68, SOL] },
    b: { hanche: [60, 62], main: [99, 37], pied: [68, SOL] },
    coude: 1,
    genou: 1,
    mainEnArc: true,
    materiel: [{ type: "poids", sur: "main", r: 4 }],
  },
  "releves-de-jambes-suspendu": {
    vue: "profil",
    a: { hanche: [60, 67], buste: 0, main: [60, 12], pied: [60, 114] },
    b: { hanche: [58, 67], buste: 4, main: [60, 12], pied: [104, 62] },
    coude: 1,
    genou: -1,
    piedEnArc: true,
    pointe: [6, 2],
    sol: false,
    decor: [
      [
        [46, 9],
        [74, 9],
      ],
    ],
  },
}
