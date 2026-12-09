import { normaliserNom } from "@/lib/courses"

// Aliments exclus des recettes : allergies et aliments que l'on ne mange pas.
// Fonctions pures, utilisées par le serveur (choix des plats, contrôle des
// recettes reçues) et par l'écran (signaler un repas déjà au plan).
//
// Le rapprochement se fait sur les mots : « poisson » écarte aussi le saumon
// ou le thon grâce aux familles ci-dessous. C'est une aide, pas une garantie :
// une trace ou un ingrédient caché dans un produit transformé reste possible.

export interface Exclusion {
  nom: string
  allergie: boolean
}

/** Exclusions encore en vigueur : sans limite, ou dont le dernier jour n'est pas passé. */
export function exclusionsActives<E extends { jusqu_au: string | null }>(
  exclusions: readonly E[],
  aujourdhui: string
): E[] {
  return exclusions.filter((e) => e.jusqu_au === null || e.jusqu_au >= aujourdhui)
}

const VOLAILLE = ["volaille", "poulet", "dinde", "canard", "pintade"]
const BOEUF = ["bœuf", "steak", "rumsteck", "bifteck", "entrecôte", "bavette"]
const CHARCUTERIE = ["jambon", "lardon", "bacon", "saucisse", "saucisson", "chorizo", "rillettes"]
const PORC = ["porc", ...CHARCUTERIE, "filet mignon", "croque-monsieur"]
const CRUSTACES = ["crevette", "gambas", "langoustine", "crabe", "homard", "langouste", "écrevisse"]
const MOLLUSQUES = [
  "moule",
  "huître",
  "saint-jacques",
  "calamar",
  "encornet",
  "poulpe",
  "seiche",
  "bulot",
  "palourde",
]
const SOJA = ["soja", "tofu", "tempeh", "edamame", "miso"]

interface Famille {
  /** Noms saisis qui désignent toute la famille. */
  noms: string[]
  /** Noms qui ne désignent toute la famille que pour une allergie (« lait », « noix »). */
  siAllergie?: string[]
  /** Aliments de la famille. */
  termes: string[]
}

const FAMILLES: Famille[] = [
  {
    noms: ["poisson"],
    termes: [
      "saumon",
      "cabillaud",
      "colin",
      "thon",
      "maquereau",
      "sardine",
      "truite",
      "lieu",
      "merlu",
      "merlan",
      "dorade",
      "bar",
      "sole",
      "hareng",
      "anchois",
      "haddock",
      "églefin",
      "lotte",
      "rouget",
      "surimi",
      "tarama",
    ],
  },
  { noms: ["crustacé"], termes: CRUSTACES },
  { noms: ["mollusque", "coquillage"], termes: MOLLUSQUES },
  { noms: ["fruit de mer"], termes: [...CRUSTACES, ...MOLLUSQUES, "paella"] },
  {
    noms: ["viande"],
    termes: [...VOLAILLE, ...BOEUF, ...PORC, "veau", "agneau", "mouton", "lapin", "merguez"],
  },
  { noms: ["volaille"], termes: VOLAILLE },
  { noms: ["viande rouge"], termes: [...BOEUF, "agneau", "mouton"] },
  { noms: ["bœuf"], termes: BOEUF },
  { noms: ["porc", "cochon"], termes: PORC },
  { noms: ["charcuterie"], termes: CHARCUTERIE },
  {
    noms: ["œuf"],
    termes: ["omelette", "tortilla", "frittata", "shakshuka", "pancake", "mayonnaise"],
  },
  {
    noms: ["lactose", "produit laitier", "laitage", "lait de vache", "protéine de lait"],
    siAllergie: ["lait"],
    termes: [
      "lait",
      "laitage",
      "fromage",
      "yaourt",
      "skyr",
      "cottage cheese",
      "crème",
      "beurre",
      "mozzarella",
      "feta",
      "parmesan",
      "emmental",
      "comté",
      "gruyère",
      "chèvre",
      "ricotta",
      "mascarpone",
      "petit-suisse",
      "kéfir",
      "croque-monsieur",
    ],
  },
  {
    noms: ["gluten", "blé", "froment"],
    termes: [
      "blé",
      "pain",
      "pâtes",
      "semoule",
      "boulgour",
      "nouille",
      "galette",
      "farine",
      "couscous",
      "wrap",
      "croque-monsieur",
      "tartine",
      "taboulé",
      "pancake",
      "muesli",
      "avoine",
      "porridge",
      "biscotte",
      "seigle",
      "orge",
      "épeautre",
      "chapelure",
      "pizza",
      "crêpe",
      "brioche",
      "biscuit",
      "céréale",
      "spaghetti",
      "tagliatelle",
      "penne",
      "coquillette",
      "lasagne",
      "ravioli",
      "gnocchi",
      "quiche",
      "sauce soja",
    ],
  },
  {
    noms: ["fruit à coque", "oléagineux"],
    siAllergie: ["noix"],
    termes: ["amande", "noix", "noisette", "cajou", "pistache", "pécan", "macadamia", "pralin"],
  },
  { noms: ["arachide", "cacahuète"], termes: ["arachide", "cacahuète", "satay"] },
  {
    noms: ["légumineuse", "légume sec"],
    termes: [
      "lentille",
      "pois chiche",
      "haricot rouge",
      "haricot blanc",
      "haricot noir",
      "flageolet",
      "fève",
      "pois cassé",
      "houmous",
      "falafel",
      "chili",
      ...SOJA,
    ],
  },
  { noms: ["soja"], termes: [...SOJA, "sauce soja"] },
  { noms: ["pois chiche"], termes: ["houmous", "falafel"] },
  { noms: ["sésame"], termes: ["tahin", "tahini", "houmous", "gomasio"] },
  {
    noms: ["fruit rouge"],
    termes: ["fraise", "framboise", "myrtille", "cassis", "groseille", "mûre", "cerise"],
  },
  { noms: ["agrume"], termes: ["citron", "orange", "pamplemousse", "clémentine", "mandarine"] },
  { noms: ["alcool"], termes: ["vin", "bière", "rhum", "cognac"] },
].map((famille) => ({
  noms: famille.noms.map(normaliserNom),
  siAllergie: famille.siAllergie?.map(normaliserNom),
  termes: famille.termes.map(normaliserNom),
}))

// Noms composés qui contiennent un aliment sans en être : exclure « pomme »
// n'écarte pas la pomme de terre, ni « lait » le lait de coco.
const FAUX_AMIS: Record<string, string[]> = Object.fromEntries(
  Object.entries({
    pomme: ["pomme de terre"],
    lait: ["lait de coco", "lait d'amande", "lait de soja", "lait d'avoine", "lait de riz"],
    crème: ["crème de coco", "crème de soja"],
    beurre: ["beurre de cacahuète", "beurre d'amande", "beurre de cacao"],
    noix: ["noix de coco", "noix de muscade", "noix de saint-jacques"],
    patate: ["patate douce"],
  }).map(([terme, composes]) => [normaliserNom(terme), composes.map(normaliserNom)])
)

// Mots d'introduction d'une saisie : « allergie aux fruits à coque » → « fruit à coque ».
const MOTS_VIDES = new Set(
  ["le", "la", "les", "l", "un", "une", "du", "de", "des", "d", "au", "aux", "a", "tout", "tous"]
    .concat(["toute", "toutes", "sans", "pas", "allergie", "allergique", "intolerance"])
    .map(normaliserNom)
)

/** Le texte (déjà normalisé) contient-il ce terme, en mots entiers et hors faux amis ? */
function contient(texte: string, terme: string): boolean {
  let reste = ` ${texte} `
  for (const compose of FAUX_AMIS[terme] ?? []) reste = reste.replaceAll(` ${compose} `, "  ")
  return reste.includes(` ${terme} `)
}

/** Nom normalisé, sans ses mots d'introduction. */
function coeur(nom: string): string {
  const mots = normaliserNom(nom).split(" ")
  while (mots.length > 1 && MOTS_VIDES.has(mots[0])) mots.shift()
  return mots.join(" ")
}

/** Tous les mots qui trahissent l'aliment exclu : son nom, et sa famille s'il en désigne une. */
function termesDe(exclusion: Exclusion): string[] {
  const nom = coeur(exclusion.nom)
  if (nom === "") return []
  const designees = FAMILLES.flatMap((famille) => {
    const noms = exclusion.allergie
      ? [...famille.noms, ...(famille.siAllergie ?? [])]
      : famille.noms
    const reconnu = noms.find((n) => contient(nom, n))
    return reconnu ? [{ reconnu, termes: famille.termes }] : []
  })
  // « Viande rouge » désigne sa propre famille, pas toute la viande : le nom le plus précis l'emporte.
  const precises = designees.filter(
    ({ reconnu }) => !designees.some((d) => d.reconnu !== reconnu && contient(d.reconnu, reconnu))
  )
  return [...new Set([nom, ...precises.flatMap((d) => d.termes)])]
}

function concerne(exclusion: Exclusion, texte: string): boolean {
  const normalise = normaliserNom(texte)
  if (normalise === "") return false
  // « Pain sans gluten », « lait sans lactose » : le produit convient.
  if (contient(normalise, `${normaliserNom("sans")} ${coeur(exclusion.nom)}`)) return false
  return termesDe(exclusion).some((terme) => contient(normalise, terme))
}

/**
 * Exclusions touchées par au moins un de ces textes (titre, ingrédients,
 * description d'un plat). Chaque texte est examiné séparément.
 */
export function exclusionsTouchees<E extends Exclusion>(
  textes: readonly string[],
  exclusions: readonly E[]
): E[] {
  return exclusions.filter((exclusion) => textes.some((texte) => concerne(exclusion, texte)))
}

/** Vrai si l'un de ces textes mentionne un aliment exclu. */
export function contientExclu(
  textes: readonly string[],
  exclusions: readonly Exclusion[]
): boolean {
  return exclusions.some((exclusion) => textes.some((texte) => concerne(exclusion, texte)))
}

/** Textes à contrôler pour une recette : son titre et le nom de chaque ingrédient. */
export function textesDeRecette(recette: {
  titre: string
  ingredients: readonly { nom: string }[]
}): string[] {
  return [recette.titre, ...recette.ingredients.map((ingredient) => ingredient.nom)]
}

/** « arachides (allergie) », « poisson » : une ligne par exclusion, pour les consignes. */
export function lignesExclusions(exclusions: readonly Exclusion[]): string[] {
  return exclusions.map((e) => (e.allergie ? `${e.nom} (allergie)` : e.nom))
}
