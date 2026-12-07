import type { Emplacement, Rayon } from "@/lib/types"

// Rapprochement entre les ingrédients d'un repas et les produits de
// l'inventaire, puis déduction de la liste de courses. Fonctions pures.

/** « Blancs de Poulet » → « blanc de poulet » : minuscules, sans accents, au singulier. */
export function normaliserNom(nom: string): string {
  return nom
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/œ/g, "oe")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .map((mot) => (mot.length > 3 && /[sx]$/.test(mot) ? mot.slice(0, -1) : mot))
    .join(" ")
}

// Noms composés dont le premier mot seul désigne un autre produit :
// « pomme » ne couvre pas « pomme de terre ».
const COMPOSES = [
  "pomme de terre",
  "patate douce",
  "lait de coco",
  "creme de coco",
  "lait d amande",
  "lait de soja",
  "lait d avoine",
  "beurre de cacahuete",
  "puree d amande",
  "fromage blanc",
  "petit poi",
  "pois chiche",
  "haricot vert",
  "haricot rouge",
  "haricot blanc",
  "chou fleur",
  "pain de mie",
  "sauce soja",
  "sauce tomate",
  "concentre de tomate",
  "huile d olive",
  "vinaigre balsamique",
].map(normaliserNom)

function contientMots(long: string, court: string): boolean {
  return ` ${long} `.includes(` ${court} `)
}

/** Deux noms désignent-ils le même produit ? Égalité, ou l'un précise l'autre. */
export function memeProduit(a: string, b: string): boolean {
  const na = normaliserNom(a)
  const nb = normaliserNom(b)
  if (na === "" || nb === "") return false
  if (na === nb) return true
  if (!contientMots(na, nb) && !contientMots(nb, na)) return false
  return COMPOSES.every((compose) => contientMots(na, compose) === contientMots(nb, compose))
}

export function trouverProduit<P extends { nom: string }>(
  nom: string,
  produits: readonly P[]
): P | undefined {
  const cible = normaliserNom(nom)
  return (
    produits.find((produit) => normaliserNom(produit.nom) === cible) ??
    produits.find((produit) => memeProduit(produit.nom, nom))
  )
}

const UNITES: Record<string, { base: string; facteur: number }> = {
  g: { base: "g", facteur: 1 },
  kg: { base: "g", facteur: 1000 },
  ml: { base: "ml", facteur: 1 },
  cl: { base: "ml", facteur: 10 },
  l: { base: "ml", facteur: 1000 },
}

function lireQuantite(texte: string): { valeur: number; unite: string } | null {
  const trouve = /^(\d+(?:[.,]\d+)?)\s*([a-zA-Zàâéèêîôûç.]*)$/.exec(texte.trim())
  if (!trouve) return null
  const valeur = Number(trouve[1].replace(",", "."))
  if (!Number.isFinite(valeur)) return null
  return { valeur, unite: trouve[2].toLowerCase().replace(/\.$/, "") }
}

function ecrire(valeur: number): string {
  return String(Math.round(valeur * 100) / 100).replace(".", ",")
}

/** « 150 g » + « 200 g » → « 350 g » ; des unités différentes restent côte à côte. */
export function cumulerQuantites(quantites: readonly string[]): string {
  const sommes = new Map<string, number>()
  const libres: string[] = []
  for (const texte of quantites) {
    const propre = texte.trim()
    if (propre === "") continue
    const lue = lireQuantite(propre)
    if (!lue) {
      if (!libres.includes(propre)) libres.push(propre)
      continue
    }
    const unite = UNITES[lue.unite]
    const cle = unite ? unite.base : lue.unite
    sommes.set(cle, (sommes.get(cle) ?? 0) + lue.valeur * (unite?.facteur ?? 1))
  }
  const parties: string[] = []
  for (const [unite, valeur] of sommes) {
    if (unite === "g" && valeur >= 1000) parties.push(`${ecrire(valeur / 1000)} kg`)
    else if (unite === "ml" && valeur >= 1000) parties.push(`${ecrire(valeur / 1000)} l`)
    else parties.push(unite === "" ? ecrire(valeur) : `${ecrire(valeur)} ${unite}`)
  }
  return [...parties, ...libres].join(" + ")
}

export interface IngredientPlan {
  nom: string
  quantite: string
}

export interface ArticleDeduit {
  nom: string
  quantite: string | null
  rayon: Rayon
}

// Toujours à la maison : inutile de les mettre sur la liste.
const IGNORES = new Set(["eau", "sel", "poivre", "sel et poivre"])

/**
 * Liste de courses d'un plan : les ingrédients absents de l'inventaire,
 * regroupés, quantités cumulées. Le serveur ne se fie pas à la liste du
 * modèle ; il ne lui emprunte que le rayon et la quantité totale proposés.
 */
export function deduireCourses(
  ingredients: readonly IngredientPlan[],
  enStock: readonly { nom: string }[],
  suggestions: readonly { nom: string; quantite: string | null; rayon: Rayon | null }[] = []
): ArticleDeduit[] {
  const groupes: { nom: string; quantites: string[] }[] = []
  for (const ingredient of ingredients) {
    const nom = ingredient.nom.trim()
    if (nom === "" || IGNORES.has(normaliserNom(nom))) continue
    if (trouverProduit(nom, enStock)) continue
    const groupe = groupes.find((g) => normaliserNom(g.nom) === normaliserNom(nom))
    if (groupe) groupe.quantites.push(ingredient.quantite)
    else groupes.push({ nom, quantites: [ingredient.quantite] })
  }
  return groupes.map((groupe) => {
    const suggestion = trouverProduit(groupe.nom, suggestions)
    const cumul = cumulerQuantites(groupe.quantites)
    return {
      nom: groupe.nom,
      quantite: (groupe.quantites.length > 1 ? cumul : cumul || suggestion?.quantite) || null,
      rayon: suggestion?.rayon ?? "autre",
    }
  })
}

/** Où ranger un achat, d'après son rayon. */
export function emplacementPourRayon(rayon: Rayon | null): Emplacement {
  switch (rayon) {
    case "frais":
    case "fruits et légumes":
      return "frigo"
    case "surgelés":
      return "congelateur"
    default:
      return "placard"
  }
}
