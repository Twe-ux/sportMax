import { describe, expect, it } from "vitest"
import {
  besoinsDuPlan,
  ciblesParRecette,
  composerPlan,
  rayonsDesRecettes,
  sansDoublon,
  titresDesPlats,
  titresDuPlan,
} from "@/lib/carte"
import type { Carte, PlatCarte, Recette } from "@/lib/schemas"

const recette = (titre: string, kcal = 400): Recette => ({
  titre,
  kcal,
  proteines_g: 30,
  ingredients: [{ nom: "riz", quantite: "80 g", rayon: "épicerie" }],
  etapes: ["Cuis le riz 10 minutes."],
})

const plat = (titre: string, proteine: PlatCarte["proteine"] = "volaille"): PlatCarte => ({
  ...recette(titre, 750),
  proteine,
})

const PROTEINES = ["volaille", "poisson", "œufs", "bœuf", "légumineuses"] as const
const carte = (nbPlats: number): Carte => ({
  plats: Array.from({ length: nbPlats }, (_, i) => plat(`Plat ${i + 1}`, PROTEINES[i % 5])),
  petits_dejeuners: [recette("Skyr et flocons"), recette("Tartines et œufs"), recette("Porridge")],
  collations: [recette("Œufs durs", 200), recette("Fromage blanc", 200)],
})

const dates = (n: number) => Array.from({ length: n }, (_, i) => `2026-12-${String(10 + i)}`)
const plats = (jours: ReturnType<typeof composerPlan>) => titresDesPlats(jours)

describe("besoins et cibles du plan", () => {
  it("demande deux plats par jour et une rotation de petits-déjeuners", () => {
    expect(besoinsDuPlan(3)).toEqual({ plats: 6, petitsDejeuners: 2, collations: 2 })
    expect(besoinsDuPlan(7)).toEqual({ plats: 14, petitsDejeuners: 3, collations: 3 })
  })

  it("répartit l'objectif du jour entre les quatre repas", () => {
    const cibles = ciblesParRecette({ objectif_kcal: 2150, objectif_proteines_g: 130 })
    expect(cibles.plat).toEqual({ kcal: 750, proteines_g: 46 })
    expect(cibles.petitDejeuner).toEqual({ kcal: 430, proteines_g: 26 })
    expect(cibles.collation).toEqual({ kcal: 220, proteines_g: 13 })
    const total = cibles.petitDejeuner.kcal + cibles.collation.kcal + 2 * cibles.plat.kcal
    expect(Math.abs(total - 2150)).toBeLessThanOrEqual(20)
  })
})

describe("composition du plan", () => {
  it("donne quatorze plats différents sur sept jours", () => {
    const jours = composerPlan(dates(7), carte(14))
    expect(jours).toHaveLength(7)
    expect(plats(jours)).toHaveLength(14)
    for (const jour of jours) {
      expect(jour.repas.map((r) => r.moment)).toEqual([
        "petit_dejeuner",
        "dejeuner",
        "collation",
        "diner",
      ])
    }
  })

  it("ne peut pas produire deux journées identiques, même avec une carte recopiée", () => {
    // Le défaut observé : le modèle renvoie sans cesse les deux mêmes plats.
    const recopiee: Carte = {
      ...carte(0),
      plats: Array.from({ length: 14 }, (_, i) =>
        plat(i % 2 === 0 ? "Poulet, riz et brocoli" : "Saumon et haricots verts")
      ),
    }
    expect(sansDoublon(recopiee.plats)).toHaveLength(2)
    // Avec six plats distincts seulement, aucun jour ne ressemble au suivant.
    const jours = composerPlan(dates(7), carte(6))
    for (let i = 1; i < jours.length; i++) {
      const hier = new Set(jours[i - 1].repas.slice(1).map((r) => r.titre))
      const dejeuner = jours[i].repas[1].titre
      const diner = jours[i].repas[3].titre
      expect(hier.has(dejeuner) && hier.has(diner)).toBe(false)
      expect(dejeuner).not.toBe(diner)
    }
  })

  it("fait tourner petits-déjeuners et collations", () => {
    const jours = composerPlan(dates(5), carte(10))
    expect(jours.map((j) => j.repas[0].titre)).toEqual([
      "Skyr et flocons",
      "Tartines et œufs",
      "Porridge",
      "Skyr et flocons",
      "Tartines et œufs",
    ])
    expect(new Set(jours.map((j) => j.repas[2].titre)).size).toBe(2)
  })

  it("évite deux plats de même protéine le même jour", () => {
    const serie: Carte = {
      ...carte(0),
      plats: [
        plat("Poulet rôti", "volaille"),
        plat("Wok de dinde", "volaille"),
        plat("Saumon au four", "poisson"),
        plat("Cabillaud vapeur", "poisson"),
        plat("Omelette", "œufs"),
        plat("Chili", "bœuf"),
      ],
    }
    const jours = composerPlan(dates(3), serie)
    expect(plats(jours)).toHaveLength(6)
    for (const jour of jours) {
      const [, dejeuner, , diner] = jour.repas
      const proteine = (titre: string) => serie.plats.find((p) => p.titre === titre)?.proteine
      expect(proteine(dejeuner.titre)).not.toBe(proteine(diner.titre))
    }
  })

  it("garde les étapes et retire le rayon des ingrédients enregistrés", () => {
    const [jour] = composerPlan(dates(1), carte(2))
    expect(jour.repas[1].etapes).toEqual(["Cuis le riz 10 minutes."])
    expect(jour.repas[1].ingredients).toEqual([{ nom: "riz", quantite: "80 g" }])
  })

  it("renvoie une liste vide quand la carte est inutilisable", () => {
    expect(composerPlan(dates(3), { ...carte(6), plats: [] })).toEqual([])
    expect(composerPlan(dates(3), { ...carte(6), collations: [] })).toEqual([])
  })
})

describe("titres et rayons", () => {
  it("retire les doublons de titre, au pluriel et aux accents près", () => {
    const titres = sansDoublon([
      plat("Poulet, riz et brocoli"),
      plat("Poulet, riz et brocolis"),
      plat("  "),
      plat("Chili de bœuf"),
    ]).map((p) => p.titre)
    expect(titres).toEqual(["Poulet, riz et brocoli", "Chili de bœuf"])
  })

  it("liste les titres d'un plan sans doublon", () => {
    const jours = composerPlan(dates(3), carte(6))
    expect(titresDuPlan(jours)).toHaveLength(6 + 3 + 2)
    expect(titresDesPlats(jours)).toHaveLength(6)
  })

  it("retient un rayon par ingrédient", () => {
    expect(rayonsDesRecettes([recette("A"), recette("B")])).toEqual([
      { nom: "riz", quantite: null, rayon: "épicerie" },
    ])
  })
})
