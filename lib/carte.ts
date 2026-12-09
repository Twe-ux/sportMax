import { normaliserNom } from "@/lib/courses"
import { contientExclu, type Exclusion } from "@/lib/exclusions"
import type { JourPlan, Proteine, Recette, RecetteNumerotee, RepasPlan } from "@/lib/schemas"
import type { Moment, Rayon, Reglages } from "@/lib/types"

// Composition d'un plan de repas.
//
// Laissé libre, le modèle propose le même plat d'un jour à l'autre (poulet,
// riz et brocoli sous des titres à peine différents). Le choix des plats ne
// lui revient donc plus : le serveur tire dans une liste de fiches (protéine,
// accompagnement, préparation) un plat différent pour chaque repas, et le
// modèle écrit seulement la recette de chaque fiche. Le plan suivant reprend
// la liste là où le précédent s'est arrêté.

type Famille = Proteine

export interface FichePlat {
  famille: Famille
  proteine: string
  accompagnement: string | null
  preparation: string
}

const fiche = (
  famille: Famille,
  proteine: string,
  accompagnement: string | null,
  preparation: string
): FichePlat => ({ famille, proteine, accompagnement, preparation })

/**
 * Fiches de plats. L'ordre compte : deux fiches voisines n'ont jamais la même
 * famille de protéine (y compris de la dernière à la première), et les fiches
 * sont lues par paires, déjeuner puis dîner.
 */
export const FICHES_PLATS: readonly FichePlat[] = [
  fiche("volaille", "blanc de poulet", "riz", "poêlée aux légumes"),
  fiche("poisson", "saumon", "pommes de terre", "au four"),
  fiche("œufs", "œufs", "pain complet", "omelette garnie"),
  fiche("bœuf", "bœuf haché 5 %", "pâtes complètes", "sauce tomate maison"),
  fiche("légumineuses", "lentilles vertes", null, "salade tiède"),
  fiche("volaille", "escalope de dinde", "nouilles de blé", "wok"),
  fiche("poisson", "cabillaud ou colin", "quinoa", "papillote ou vapeur"),
  fiche("porc", "filet mignon de porc", "patate douce", "poêlé, avec une purée maison"),
  fiche("fruits de mer", "crevettes", "pâtes complètes", "sautées à l'ail et au citron"),
  fiche("œufs", "œufs", "pommes de terre", "tortilla espagnole ou frittata"),
  fiche("bœuf", "bœuf haché 5 %", "haricots rouges et riz", "chili"),
  fiche("poisson", "thon au naturel", "riz", "bol froid façon poké"),
  fiche("volaille", "poulet", "semoule", "tajine rapide aux légumes"),
  fiche("légumineuses", "pois chiches", "riz", "curry doux"),
  fiche("poisson", "maquereau ou sardines en boîte", "pain complet", "tartines et crudités"),
  fiche("volaille", "blanc de poulet", "galette de blé", "wrap garni"),
  fiche("œufs", "œufs", "riz", "riz sauté aux légumes"),
  fiche("bœuf", "steak ou rumsteck", "pommes de terre", "grillé, avec des légumes verts"),
  fiche("légumineuses", "lentilles corail", "pain complet", "soupe épaisse"),
  fiche("volaille", "blanc de dinde", "patate douce", "au four, sur une plaque"),
  fiche("poisson", "saumon", "pâtes complètes", "sauce légère au citron"),
  fiche("porc", "jambon blanc", "pain de mie complet", "croque-monsieur et salade"),
  fiche("fruits de mer", "moules ou crevettes", "riz", "façon paella rapide"),
  fiche("volaille", "blanc de poulet", "quinoa", "salade composée"),
  fiche("bœuf", "bœuf haché 5 %", "boulgour", "boulettes à la tomate"),
  fiche("œufs", "œufs", "pain complet", "shakshuka (œufs à la tomate)"),
  fiche("légumineuses", "pois chiches", "semoule", "salade façon taboulé"),
  fiche(
    "poisson",
    "cabillaud ou colin",
    "pommes de terre",
    "poêlé, pommes de terre écrasées à la fourchette"
  ),
]

export const FICHES_PETITS_DEJEUNERS: readonly string[] = [
  "skyr ou fromage blanc, flocons d'avoine et fruit frais",
  "œufs brouillés, pain complet et fruit",
  "porridge au lait et fruits rouges",
  "tartines de pain complet, jambon blanc ou blanc de dinde, et laitage",
  "pancakes à la banane et aux œufs, avec du fromage blanc",
  "bol de cottage cheese, muesli sans sucre ajouté et fruit",
]

export const FICHES_COLLATIONS: readonly string[] = [
  "œufs durs et fruit",
  "fromage blanc et oléagineux (amandes, noix)",
  "tartine de pain complet au cottage cheese et crudités",
  "skyr et fruits rouges",
  "houmous, bâtonnets de légumes et pain complet",
  "roulés de jambon blanc ou de blanc de dinde, et fruit",
]

export type Categorie = "plat" | "petit_dejeuner" | "collation"

/** Une recette à écrire : son numéro, sa catégorie et ce que le serveur impose. */
export interface LigneCanevas {
  numero: number
  categorie: Categorie
  description: string
  famille?: Famille
}

function prendre<T>(liste: readonly T[], depart: number, combien: number): T[] {
  return Array.from({ length: combien }, (_, i) => liste[(depart + i) % liste.length])
}

const decrire = ({ proteine, accompagnement, preparation }: FichePlat): string =>
  [proteine, accompagnement && `avec ${accompagnement}`, preparation].filter(Boolean).join(", ")

/** Ce que le modèle reçoit quand les aliments exclus ne laissent aucune fiche. */
const AU_CHOIX = "au choix, riche en protéines, sans aucun aliment exclu"
const FECULENT_AU_CHOIX = "un féculent au choix"

/**
 * La fiche telle qu'elle peut être servie avec ces aliments exclus : `null`
 * si sa protéine ou sa préparation en contient un ; avec un autre féculent si
 * seul l'accompagnement est touché.
 */
function adapter(fiche: FichePlat, exclusions: readonly Exclusion[]): FichePlat | null {
  if (exclusions.length === 0) return fiche
  if (contientExclu([fiche.famille, fiche.proteine, fiche.preparation], exclusions)) return null
  if (fiche.accompagnement && contientExclu([fiche.accompagnement], exclusions)) {
    return { ...fiche, accompagnement: FECULENT_AU_CHOIX }
  }
  return fiche
}

/**
 * Fiches de plats servies à partir de `depart`, sans celles qui contiennent un
 * aliment exclu : au plus `combien`, chacune une seule fois. `lues` compte les
 * fiches parcourues, écartées comprises.
 */
function tirerPlats(
  combien: number,
  depart: number,
  exclusions: readonly Exclusion[]
): { fiches: FichePlat[]; lues: number } {
  const fiches: FichePlat[] = []
  let lues = 0
  while (fiches.length < combien && lues < FICHES_PLATS.length) {
    const fiche = adapter(FICHES_PLATS[(depart + lues) % FICHES_PLATS.length], exclusions)
    if (fiche) fiches.push(fiche)
    lues++
  }
  return { fiches, lues }
}

/**
 * Les recettes d'un plan de `nbJours` jours : deux plats par jour, tous
 * différents, puis des petits-déjeuners et des collations qui tournent.
 * `depart` est la position de la première fiche de plat. Les fiches qui
 * contiennent un aliment exclu sont sautées : s'il en reste trop peu, le plan
 * compte moins de plats différents et `composerPlan` les fait revenir.
 */
export function canevasDuPlan(
  nbJours: number,
  depart: number,
  exclusions: readonly Exclusion[] = []
): LigneCanevas[] {
  const rotation = nbJours >= 7 ? 4 : nbJours >= 5 ? 3 : 2
  const tour = Math.floor(depart / 2)
  const plats: Omit<LigneCanevas, "numero">[] = tirerPlats(
    nbJours * 2,
    depart,
    exclusions
  ).fiches.map((fiche) => ({
    categorie: "plat",
    famille: fiche.famille,
    description: decrire(fiche),
  }))
  // Il faut au moins deux plats pour composer une journée.
  while (plats.length < 2) plats.push({ categorie: "plat", description: AU_CHOIX })
  const autres = (categorie: Categorie, fiches: readonly string[]) => {
    const permises = fiches.filter((fiche) => !contientExclu([fiche], exclusions))
    const descriptions =
      permises.length > 0
        ? prendre(permises, tour, Math.min(rotation, permises.length))
        : [AU_CHOIX, AU_CHOIX]
    return descriptions.map((description) => ({ categorie, description }))
  }
  return [
    ...plats,
    ...autres("petit_dejeuner", FICHES_PETITS_DEJEUNERS),
    ...autres("collation", FICHES_COLLATIONS),
  ].map((ligne, i) => ({ numero: i + 1, ...ligne }))
}

/**
 * Position de départ du plan qui suivra celui-ci : juste après la dernière
 * fiche parcourue, fiches écartées comprises.
 */
export function suiteDuPlan(
  nbJours: number,
  depart: number,
  exclusions: readonly Exclusion[] = []
): number {
  return (depart + tirerPlats(nbJours * 2, depart, exclusions).lues) % FICHES_PLATS.length
}

/** Position de départ du prochain plan : à la suite du précédent, sinon au hasard. */
export function departSuivant(
  precedent: { depart?: number; suite?: number; nbJours: number } | null,
  hasard: () => number = Math.random
): number {
  if (precedent?.suite !== undefined) return precedent.suite % FICHES_PLATS.length
  const paires = FICHES_PLATS.length / 2
  if (precedent?.depart === undefined) return Math.floor(hasard() * paires) * 2
  return (precedent.depart + precedent.nbJours * 2) % FICHES_PLATS.length
}

// Part de l'objectif du jour portée par chaque repas : 20 + 35 + 10 + 35 = 100 %.
const PARTS: Record<Categorie, number> = { petit_dejeuner: 0.2, plat: 0.35, collation: 0.1 }

/** Calories et protéines visées par recette, pour que chaque journée tombe sur l'objectif. */
export function ciblesParRecette(
  reglages: Pick<Reglages, "objectif_kcal" | "objectif_proteines_g">
): Record<Categorie, { kcal: number; proteines_g: number }> {
  const cible = (part: number) => ({
    kcal: Math.round((reglages.objectif_kcal * part) / 10) * 10,
    proteines_g: Math.ceil(reglages.objectif_proteines_g * part),
  })
  return {
    plat: cible(PARTS.plat),
    petit_dejeuner: cible(PARTS.petit_dejeuner),
    collation: cible(PARTS.collation),
  }
}

/** Retire les recettes sans titre et celles qui portent le titre d'une précédente. */
export function sansDoublon<R extends { titre: string }>(recettes: readonly R[]): R[] {
  const vus = new Set<string>()
  return recettes.filter((recette) => {
    const cle = normaliserNom(recette.titre)
    if (cle === "" || vus.has(cle)) return false
    vus.add(cle)
    return true
  })
}

/**
 * Rattache les recettes reçues aux lignes demandées. Si le modèle a mal
 * reporté les numéros mais rendu autant de recettes que de lignes, elles sont
 * prises dans l'ordre ; sinon seules celles qui portent un numéro demandé,
 * une fois chacun, sont gardées.
 */
export function rattacher(
  lignes: readonly LigneCanevas[],
  recettes: readonly RecetteNumerotee[]
): RecetteNumerotee[] {
  const attendus = new Set(lignes.map((ligne) => ligne.numero))
  const vus = new Set<number>()
  const valides = recettes.filter((recette) => {
    if (!attendus.has(recette.numero) || vus.has(recette.numero)) return false
    vus.add(recette.numero)
    return true
  })
  if (valides.length === recettes.length || recettes.length !== lignes.length) return valides
  return recettes.map((recette, i) => ({ ...recette, numero: lignes[i].numero }))
}

/** Numéros du canevas restés sans recette. */
export function lignesManquantes(
  canevas: readonly LigneCanevas[],
  recettes: readonly RecetteNumerotee[]
): LigneCanevas[] {
  const recus = new Set(recettes.map((recette) => recette.numero))
  return canevas.filter((ligne) => !recus.has(ligne.numero))
}

function enRepas(moment: Moment, recette: Recette): RepasPlan {
  return {
    moment,
    titre: recette.titre,
    description: "",
    kcal: recette.kcal,
    proteines_g: recette.proteines_g,
    ingredients: recette.ingredients.map(({ nom, quantite }) => ({ nom, quantite })),
    etapes: recette.etapes,
  }
}

/**
 * Ordre des plats sur le plan : cases 2i et 2i + 1 pour le déjeuner et le
 * dîner du jour i. Les plats sont suivis dans l'ordre ; s'il en manque, la
 * liste reprend au début (les répétitions sont alors les plus espacées
 * possible). Deux plats de même famille ne tombent pas le même jour quand un
 * échange avec un jour suivant l'évite.
 */
function ordonnerPlats<P extends { famille?: Famille }>(plats: readonly P[], nbJours: number): P[] {
  const cases = Array.from({ length: nbJours * 2 }, (_, i) => plats[i % plats.length])
  for (let jour = 0; jour < nbJours; jour++) {
    const midi = cases[2 * jour]
    const soir = cases[2 * jour + 1]
    if (midi.famille !== soir.famille) continue
    for (let autre = 2 * jour + 2; autre < cases.length; autre++) {
      const candidat = cases[autre]
      const voisin = cases[autre % 2 === 0 ? autre + 1 : autre - 1]
      if (candidat.famille !== midi.famille && voisin.famille !== soir.famille) {
        cases[2 * jour + 1] = candidat
        cases[autre] = soir
        break
      }
    }
  }
  return cases
}

/**
 * Répartit les recettes reçues sur les dates du plan, d'après le canevas.
 * Renvoie une liste vide s'il manque de quoi composer une journée (moins de
 * deux plats, aucun petit-déjeuner ou aucune collation).
 */
export function composerPlan(
  dates: readonly string[],
  canevas: readonly LigneCanevas[],
  recettes: readonly RecetteNumerotee[]
): JourPlan[] {
  const recues = (categorie: Categorie) =>
    sansDoublon(
      canevas
        .filter((ligne) => ligne.categorie === categorie)
        .flatMap((ligne) => {
          const recette = recettes.find((r) => r.numero === ligne.numero)
          return recette ? [{ ...recette, famille: ligne.famille }] : []
        })
    )
  const plats = recues("plat")
  const petitsDejeuners = recues("petit_dejeuner")
  const collations = recues("collation")
  if (plats.length < 2 || petitsDejeuners.length === 0 || collations.length === 0) return []

  const cases = ordonnerPlats(plats, dates.length)
  return dates.map((date, jour) => ({
    date,
    repas: [
      enRepas("petit_dejeuner", petitsDejeuners[jour % petitsDejeuners.length]),
      enRepas("dejeuner", cases[2 * jour]),
      enRepas("collation", collations[jour % collations.length]),
      enRepas("diner", cases[2 * jour + 1]),
    ],
  }))
}

/** Rayon proposé pour chaque ingrédient d'une ou plusieurs recettes. */
export function rayonsDesRecettes(
  recettes: readonly Recette[]
): { nom: string; quantite: null; rayon: Rayon }[] {
  const vus = new Map<string, { nom: string; quantite: null; rayon: Rayon }>()
  for (const recette of recettes) {
    for (const { nom, rayon } of recette.ingredients) {
      const cle = normaliserNom(nom)
      if (cle !== "" && !vus.has(cle)) vus.set(cle, { nom, quantite: null, rayon })
    }
  }
  return [...vus.values()]
}

const estUnPlat = (repas: RepasPlan) => repas.moment === "dejeuner" || repas.moment === "diner"

/** Titres des déjeuners et dîners d'un plan, sans doublon. */
export function titresDesPlats(jours: readonly JourPlan[]): string[] {
  return sansDoublon(jours.flatMap((jour) => jour.repas.filter(estUnPlat))).map((repas) =>
    repas.titre.trim()
  )
}

/** Vrai quand un plan sert le même plat à plusieurs déjeuners ou dîners. */
export function planRepetitif(jours: readonly JourPlan[]): boolean {
  const plats = jours.flatMap((jour) => jour.repas.filter(estUnPlat))
  return plats.length > 2 && titresDesPlats(jours).length < plats.length
}

/** Tous les titres d'un plan, sans doublon, pour ne pas en reproposer un. */
export function titresDuPlan(jours: readonly JourPlan[]): string[] {
  return sansDoublon(jours.flatMap((jour) => jour.repas)).map((repas) => repas.titre.trim())
}

/**
 * Trois fiches tirées au hasard, de familles différentes, pour varier les
 * idées de repas. Les fiches qui contiennent un aliment exclu sont écartées.
 */
export function pistesPourIdees(
  moment: Moment,
  options: { hasard?: () => number; exclusions?: readonly Exclusion[] } = {}
): string[] {
  const { hasard = Math.random, exclusions = [] } = options
  if (moment === "petit_dejeuner" || moment === "collation") {
    const fiches = (moment === "collation" ? FICHES_COLLATIONS : FICHES_PETITS_DEJEUNERS).filter(
      (fiche) => !contientExclu([fiche], exclusions)
    )
    if (fiches.length === 0) return [AU_CHOIX]
    return prendre(fiches, Math.floor(hasard() * fiches.length), Math.min(3, fiches.length))
  }
  const fiches = FICHES_PLATS.flatMap((fiche) => adapter(fiche, exclusions) ?? [])
  if (fiches.length === 0) return [AU_CHOIX]
  const depart = Math.floor(hasard() * fiches.length)
  const pistes: FichePlat[] = []
  for (let i = 0; pistes.length < 3 && i < fiches.length; i++) {
    const candidate = fiches[(depart + i) % fiches.length]
    if (!pistes.some((p) => p.famille === candidate.famille)) pistes.push(candidate)
  }
  return pistes.map(decrire)
}
