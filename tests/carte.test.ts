import { describe, expect, it } from "vitest"
import {
  FICHES_COLLATIONS,
  FICHES_PETITS_DEJEUNERS,
  FICHES_PLATS,
  canevasDuPlan,
  ciblesParRecette,
  composerPlan,
  departSuivant,
  lignesManquantes,
  pistesPourIdees,
  planRepetitif,
  rattacher,
  rayonsDesRecettes,
  sansDoublon,
  titresDesPlats,
  titresDuPlan,
  type LigneCanevas,
} from "@/lib/carte"
import type { RecetteNumerotee } from "@/lib/schemas"

/** Le modèle écrit une recette par ligne, titrée d'après la ligne. */
const ecrire = (lignes: readonly LigneCanevas[]): RecetteNumerotee[] =>
  lignes.map((ligne) => ({
    numero: ligne.numero,
    titre: `Recette : ${ligne.description}`,
    kcal: ligne.categorie === "plat" ? 750 : 300,
    proteines_g: 30,
    ingredients: [{ nom: "riz", quantite: "80 g", rayon: "épicerie" }],
    etapes: ["Cuis le riz 10 minutes."],
  }))

const dates = (n: number) => Array.from({ length: n }, (_, i) => `2026-12-${String(10 + i)}`)
const plats = (canevas: readonly LigneCanevas[]) => canevas.filter((l) => l.categorie === "plat")

describe("fiches de plats", () => {
  it("se lisent par paires et n'ont jamais deux voisines de même famille", () => {
    expect(FICHES_PLATS.length % 2).toBe(0)
    FICHES_PLATS.forEach((fiche, i) => {
      const suivante = FICHES_PLATS[(i + 1) % FICHES_PLATS.length]
      expect(fiche.famille, `fiches ${i + 1} et suivante`).not.toBe(suivante.famille)
    })
  })

  it("décrivent toutes un plat différent", () => {
    const descriptions = FICHES_PLATS.map(
      (f) => `${f.proteine}|${f.accompagnement}|${f.preparation}`
    )
    expect(new Set(descriptions).size).toBe(FICHES_PLATS.length)
    expect(new Set(FICHES_PETITS_DEJEUNERS).size).toBe(FICHES_PETITS_DEJEUNERS.length)
    expect(new Set(FICHES_COLLATIONS).size).toBe(FICHES_COLLATIONS.length)
  })

  it("couvrent deux plans de sept jours sans reprendre un plat", () => {
    expect(FICHES_PLATS.length).toBeGreaterThanOrEqual(28)
  })
})

describe("canevas du plan", () => {
  it("impose quatorze plats différents sur sept jours, quel que soit le départ", () => {
    for (let depart = 0; depart < FICHES_PLATS.length; depart += 2) {
      const canevas = canevasDuPlan(7, depart)
      const descriptions = plats(canevas).map((l) => l.description)
      expect(descriptions).toHaveLength(14)
      expect(new Set(descriptions).size, `départ ${depart}`).toBe(14)
      for (let jour = 0; jour < 7; jour++) {
        expect(plats(canevas)[2 * jour].famille).not.toBe(plats(canevas)[2 * jour + 1].famille)
      }
    }
  })

  it("numérote les recettes et fait tourner petits-déjeuners et collations", () => {
    const canevas = canevasDuPlan(7, 0)
    expect(canevas.map((l) => l.numero)).toEqual(Array.from({ length: 22 }, (_, i) => i + 1))
    expect(canevas.filter((l) => l.categorie === "petit_dejeuner")).toHaveLength(4)
    expect(canevas.filter((l) => l.categorie === "collation")).toHaveLength(4)
    expect(canevasDuPlan(3, 0)).toHaveLength(6 + 2 + 2)
    expect(canevasDuPlan(5, 0)).toHaveLength(10 + 3 + 3)
  })

  it("donne au plan suivant des plats que le précédent n'avait pas", () => {
    const premier = canevasDuPlan(7, 6)
    const suite = departSuivant({ depart: 6, nbJours: 7 })
    expect(suite).toBe(20)
    const second = canevasDuPlan(7, suite)
    const deja = new Set(plats(premier).map((l) => l.description))
    expect(plats(second).some((l) => deja.has(l.description))).toBe(false)
  })

  it("tire un départ pair au hasard quand il n'y a pas de plan précédent", () => {
    expect(departSuivant(null, () => 0)).toBe(0)
    expect(departSuivant(null, () => 0.99)).toBe(FICHES_PLATS.length - 2)
    expect(departSuivant({ nbJours: 7 }, () => 0.5) % 2).toBe(0)
  })
})

describe("composition du plan", () => {
  it("sert quatorze plats différents et aucune journée identique", () => {
    const canevas = canevasDuPlan(7, 0)
    const jours = composerPlan(dates(7), canevas, ecrire(canevas))
    expect(jours).toHaveLength(7)
    expect(titresDesPlats(jours)).toHaveLength(14)
    expect(planRepetitif(jours)).toBe(false)
    const journees = jours.map((jour) => jour.repas.map((r) => r.titre).join("|"))
    expect(new Set(journees).size).toBe(7)
    expect(jours[0].repas.map((r) => r.moment)).toEqual([
      "petit_dejeuner",
      "dejeuner",
      "collation",
      "diner",
    ])
  })

  it("refuse de composer un plan si le modèle rend partout le même plat", () => {
    const canevas = canevasDuPlan(7, 0)
    const recopiees = ecrire(canevas).map((recette) =>
      canevas[recette.numero - 1].categorie === "plat"
        ? { ...recette, titre: "Poulet, riz et brocoli" }
        : recette
    )
    expect(composerPlan(dates(7), canevas, recopiees)).toEqual([])
  })

  it("espace au mieux les plats quand il en manque", () => {
    const canevas = canevasDuPlan(7, 0)
    const recues = ecrire(canevas).filter((r) => r.numero > 8 || r.numero <= 6)
    expect(lignesManquantes(canevas, recues).map((l) => l.numero)).toEqual([7, 8])
    const jours = composerPlan(dates(7), canevas, recues)
    expect(titresDesPlats(jours)).toHaveLength(12)
    for (const jour of jours) expect(jour.repas[1].titre).not.toBe(jour.repas[3].titre)
    // Le plat repris revient six jours plus tard, pas le lendemain.
    expect(jours[6].repas[1].titre).toBe(jours[0].repas[1].titre)
  })

  it("rattache les recettes aux lignes, même si les numéros sont mal reportés", () => {
    const lignes = canevasDuPlan(7, 0).slice(6, 12)
    const bonnes = ecrire(lignes)
    expect(rattacher(lignes, bonnes)).toEqual(bonnes)
    // Numérotées de 1 à 6 au lieu de 7 à 12 : prises dans l'ordre.
    const decalees = bonnes.map((recette, i) => ({ ...recette, numero: i + 1 }))
    expect(rattacher(lignes, decalees).map((r) => r.numero)).toEqual([7, 8, 9, 10, 11, 12])
    // Un numéro en double et une recette en moins : seules les valides restent.
    const abimees = [bonnes[0], bonnes[0], bonnes[2]]
    expect(rattacher(lignes, abimees).map((r) => r.numero)).toEqual([7, 9])
  })

  it("garde les étapes et retire le rayon des ingrédients enregistrés", () => {
    const canevas = canevasDuPlan(3, 0)
    const [jour] = composerPlan(dates(3), canevas, ecrire(canevas))
    expect(jour.repas[1].etapes).toEqual(["Cuis le riz 10 minutes."])
    expect(jour.repas[1].ingredients).toEqual([{ nom: "riz", quantite: "80 g" }])
  })

  it("renvoie une liste vide sans petit-déjeuner ou sans collation", () => {
    const canevas = canevasDuPlan(3, 0)
    const sansCollation = ecrire(canevas).filter(
      (r) => canevas[r.numero - 1].categorie !== "collation"
    )
    expect(composerPlan(dates(3), canevas, sansCollation)).toEqual([])
  })
})

describe("cibles, titres et pistes", () => {
  it("répartit l'objectif du jour entre les quatre repas", () => {
    const cibles = ciblesParRecette({ objectif_kcal: 2150, objectif_proteines_g: 130 })
    expect(cibles.plat).toEqual({ kcal: 750, proteines_g: 46 })
    expect(cibles.petit_dejeuner).toEqual({ kcal: 430, proteines_g: 26 })
    expect(cibles.collation).toEqual({ kcal: 220, proteines_g: 13 })
    const total = cibles.petit_dejeuner.kcal + cibles.collation.kcal + 2 * cibles.plat.kcal
    expect(Math.abs(total - 2150)).toBeLessThanOrEqual(20)
  })

  it("retire les doublons de titre, au pluriel et aux accents près", () => {
    const titres = sansDoublon([
      { titre: "Poulet, riz et brocoli" },
      { titre: "Poulet, riz et brocolis" },
      { titre: "  " },
      { titre: "Chili de bœuf" },
    ]).map((p) => p.titre)
    expect(titres).toEqual(["Poulet, riz et brocoli", "Chili de bœuf"])
  })

  it("repère un ancien plan qui répète ses plats", () => {
    const jour = (date: string) => ({
      date,
      repas: [
        {
          moment: "dejeuner" as const,
          titre: "Poulet, riz et brocoli",
          description: "",
          kcal: 700,
          proteines_g: 50,
          ingredients: [],
        },
        {
          moment: "diner" as const,
          titre: "Saumon et haricots verts",
          description: "",
          kcal: 700,
          proteines_g: 45,
          ingredients: [],
        },
      ],
    })
    const jours = dates(7).map(jour)
    expect(planRepetitif(jours)).toBe(true)
    expect(titresDuPlan(jours)).toEqual(["Poulet, riz et brocoli", "Saumon et haricots verts"])
  })

  it("retient un rayon par ingrédient", () => {
    const canevas = canevasDuPlan(3, 0)
    expect(rayonsDesRecettes(ecrire(canevas))).toEqual([
      { nom: "riz", quantite: null, rayon: "épicerie" },
    ])
  })

  it("tire trois pistes de familles différentes pour les idées de repas", () => {
    for (const tirage of [0, 0.3, 0.77, 0.99]) {
      const pistes = pistesPourIdees("dejeuner", { hasard: () => tirage })
      expect(new Set(pistes).size).toBe(3)
    }
    expect(pistesPourIdees("collation", { hasard: () => 0 })).toEqual(FICHES_COLLATIONS.slice(0, 3))
    expect(pistesPourIdees("dejeuner", { hasard: () => 0 })).not.toEqual(
      pistesPourIdees("dejeuner", { hasard: () => 0.5 })
    )
  })
})
