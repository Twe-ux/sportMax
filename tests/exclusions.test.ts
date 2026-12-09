import { describe, expect, it } from "vitest"
import {
  FICHES_COLLATIONS,
  FICHES_PETITS_DEJEUNERS,
  FICHES_PLATS,
  canevasDuPlan,
  departSuivant,
  pistesPourIdees,
  suiteDuPlan,
} from "@/lib/carte"
import {
  contientExclu,
  exclusionsActives,
  exclusionsTouchees,
  lignesExclusions,
  textesDeRecette,
} from "@/lib/exclusions"
import { schemaAlimentExclu } from "@/lib/schemas"

const gout = (nom: string) => ({ nom, allergie: false })
const allergie = (nom: string) => ({ nom, allergie: true })

describe("aliments exclus : durée", () => {
  it("garde les exclusions sans limite et celles dont le dernier jour n'est pas passé", () => {
    const exclusions = [
      { nom: "arachides", jusqu_au: null },
      { nom: "poisson", jusqu_au: "2026-12-09" },
      { nom: "œufs", jusqu_au: "2026-12-08" },
    ]
    expect(exclusionsActives(exclusions, "2026-12-09").map((e) => e.nom)).toEqual([
      "arachides",
      "poisson",
    ])
  })
})

describe("aliments exclus : rapprochement", () => {
  it("reconnaît l'aliment quel que soit l'accord ou la casse", () => {
    expect(contientExclu(["Crevettes décortiquées"], [gout("crevette")])).toBe(true)
    expect(contientExclu(["poivron rouge"], [gout("Poivrons")])).toBe(true)
    expect(contientExclu(["poivre"], [gout("poivron")])).toBe(false)
  })

  it("étend une famille à ses aliments", () => {
    expect(contientExclu(["pavé de saumon"], [gout("poisson")])).toBe(true)
    expect(contientExclu(["thon au naturel"], [gout("les poissons")])).toBe(true)
    expect(contientExclu(["crevettes"], [allergie("fruits de mer")])).toBe(true)
    expect(contientExclu(["moules"], [allergie("crustacés")])).toBe(false)
    expect(contientExclu(["jambon blanc"], [gout("porc")])).toBe(true)
    expect(contientExclu(["blanc de poulet"], [gout("viande")])).toBe(true)
    expect(contientExclu(["blanc de poulet"], [gout("viande rouge")])).toBe(false)
    expect(contientExclu(["pâtes complètes"], [allergie("gluten")])).toBe(true)
    expect(contientExclu(["fromage blanc"], [allergie("intolérance au lactose")])).toBe(true)
    expect(contientExclu(["amandes"], [allergie("allergie aux fruits à coque")])).toBe(true)
    expect(contientExclu(["houmous"], [allergie("sésame")])).toBe(true)
  })

  it("ne confond pas un aliment avec un nom composé qui le contient", () => {
    expect(contientExclu(["pommes de terre"], [gout("pomme")])).toBe(false)
    expect(contientExclu(["pomme"], [gout("pomme")])).toBe(true)
    expect(contientExclu(["lait de coco"], [allergie("lactose")])).toBe(false)
    expect(contientExclu(["noix de coco râpée"], [allergie("fruits à coque")])).toBe(false)
    expect(contientExclu(["patate douce"], [gout("pomme de terre")])).toBe(false)
  })

  it("accepte un produit vendu « sans » l'aliment", () => {
    expect(contientExclu(["pain sans gluten"], [allergie("gluten")])).toBe(false)
    expect(contientExclu(["lait sans lactose"], [allergie("lactose")])).toBe(false)
    expect(contientExclu(["pain complet"], [allergie("gluten")])).toBe(true)
  })

  it("n'étend « lait » et « noix » à leur famille que pour une allergie", () => {
    expect(contientExclu(["yaourt nature"], [gout("lait")])).toBe(false)
    expect(contientExclu(["yaourt nature"], [allergie("lait")])).toBe(true)
    expect(contientExclu(["amandes effilées"], [gout("noix")])).toBe(false)
    expect(contientExclu(["amandes effilées"], [allergie("noix")])).toBe(true)
  })

  it("contrôle le titre et chaque ingrédient d'une recette", () => {
    const recette = {
      titre: "Wok de dinde",
      ingredients: [{ nom: "escalope de dinde" }, { nom: "sauce soja" }, { nom: "brocoli" }],
    }
    const exclusions = [allergie("soja"), gout("coriandre"), gout("brocolis")]
    expect(exclusionsTouchees(textesDeRecette(recette), exclusions).map((e) => e.nom)).toEqual([
      "soja",
      "brocolis",
    ])
  })

  it("ignore une saisie vide et présente les exclusions pour les consignes", () => {
    expect(contientExclu(["riz"], [gout("  ")])).toBe(false)
    expect(lignesExclusions([allergie("arachides"), gout("poisson")])).toEqual([
      "arachides (allergie)",
      "poisson",
    ])
  })
})

describe("aliments exclus : choix des plats", () => {
  const descriptions = (nbJours: number, depart: number, exclusions: ReturnType<typeof gout>[]) =>
    canevasDuPlan(nbJours, depart, exclusions).map((ligne) => ligne.description)

  it("ne change rien sans exclusion", () => {
    expect(canevasDuPlan(7, 4, [])).toEqual(canevasDuPlan(7, 4))
    expect(suiteDuPlan(7, 4)).toBe(18)
    expect(departSuivant({ depart: 4, suite: 18, nbJours: 7 })).toBe(18)
    expect(departSuivant({ depart: 4, nbJours: 7 })).toBe(18)
  })

  it("ne tire aucun plat de la famille exclue et garde 14 plats différents", () => {
    for (const depart of [0, 6, 22]) {
      const exclusions = [gout("poisson"), allergie("fruits de mer")]
      const canevas = canevasDuPlan(7, depart, exclusions)
      const plats = canevas.filter((ligne) => ligne.categorie === "plat")
      expect(plats).toHaveLength(14)
      expect(new Set(plats.map((p) => p.description)).size).toBe(14)
      expect(plats.some((p) => p.famille === "poisson" || p.famille === "fruits de mer")).toBe(
        false
      )
      for (const ligne of canevas)
        expect(contientExclu([ligne.description], exclusions)).toBe(false)
    }
  })

  it("avance le plan suivant au-delà des fiches sautées", () => {
    const exclusions = [gout("poisson")]
    const lues = suiteDuPlan(3, 0, exclusions)
    // Six plats à partir de la première fiche : saumon (2e) et cabillaud (7e) sont sautés.
    expect(lues).toBe(8)
    const suivants = canevasDuPlan(3, lues, exclusions).filter((l) => l.categorie === "plat")
    const premiers = canevasDuPlan(3, 0, exclusions).filter((l) => l.categorie === "plat")
    expect(suivants.some((s) => premiers.some((p) => p.description === s.description))).toBe(false)
  })

  it("garde le plat et change de féculent quand seul l'accompagnement est exclu", () => {
    const plats = descriptions(3, 0, [gout("riz")])
    expect(plats[0]).toBe("blanc de poulet, avec un féculent au choix, poêlée aux légumes")
    expect(plats.some((d) => /\briz\b/.test(d))).toBe(false)
  })

  it("écarte les plats dont la préparation contient l'aliment (gluten)", () => {
    const plats = canevasDuPlan(7, 0, [allergie("gluten")])
      .filter((ligne) => ligne.categorie === "plat")
      .map((ligne) => ligne.description)
    expect(plats).toHaveLength(14)
    expect(plats.join(" ")).not.toMatch(/wrap|croque|tartine|taboulé|pâtes|pain|semoule/)
  })

  it("sert moins de plats différents quand il en reste trop peu", () => {
    const exclusions = [gout("viande"), gout("poisson"), gout("fruits de mer")]
    const plats = canevasDuPlan(7, 0, exclusions).filter((l) => l.categorie === "plat")
    const permises = FICHES_PLATS.filter(
      (f) => f.famille === "œufs" || f.famille === "légumineuses"
    )
    expect(plats).toHaveLength(permises.length)
    expect(new Set(plats.map((p) => p.description)).size).toBe(permises.length)
  })

  it("laisse le choix au modèle quand tout est exclu", () => {
    const tout = [
      gout("viande"),
      gout("poisson"),
      gout("fruits de mer"),
      gout("œufs"),
      gout("légumineuses"),
      allergie("lactose"),
      allergie("gluten"),
      gout("fruit"),
      gout("jambon"),
    ]
    const canevas = canevasDuPlan(5, 0, tout)
    expect(canevas.filter((l) => l.categorie === "plat")).toHaveLength(2)
    expect(canevas.filter((l) => l.categorie === "petit_dejeuner").length).toBeGreaterThan(0)
    expect(canevas.filter((l) => l.categorie === "collation").length).toBeGreaterThan(0)
    expect(canevas.every((l) => l.description.startsWith("au choix"))).toBe(true)
    expect(canevas.map((l) => l.numero)).toEqual(canevas.map((_, i) => i + 1))
  })

  it("filtre aussi les petits-déjeuners, les collations et les pistes d'idées", () => {
    const sansOeuf = [allergie("œufs")]
    const canevas = canevasDuPlan(7, 0, sansOeuf)
    for (const ligne of canevas) {
      expect(ligne.description).not.toMatch(/(^|[^b])œuf|pancake|omelette/)
    }
    for (const tirage of [0, 0.4, 0.9]) {
      const hasard = () => tirage
      for (const moment of ["petit_dejeuner", "dejeuner", "collation", "diner"] as const) {
        const pistes = pistesPourIdees(moment, { hasard, exclusions: sansOeuf })
        expect(pistes.length).toBeGreaterThan(0)
        expect(contientExclu(pistes, sansOeuf)).toBe(false)
      }
    }
    expect(FICHES_PETITS_DEJEUNERS.some((f) => contientExclu([f], sansOeuf))).toBe(true)
    expect(FICHES_COLLATIONS.some((f) => contientExclu([f], sansOeuf))).toBe(true)
  })
})

describe("aliments exclus : saisie", () => {
  it("nettoie le nom et refuse une saisie vide", () => {
    const valide = schemaAlimentExclu.parse({
      nom: "  <arachides>\n  grillées ",
      allergie: true,
      jusqu_au: null,
    })
    expect(valide.nom).toBe("arachides grillées")
    expect(
      schemaAlimentExclu.safeParse({ nom: " <> ", allergie: false, jusqu_au: null }).success
    ).toBe(false)
    expect(
      schemaAlimentExclu.safeParse({ nom: "poisson", allergie: false, jusqu_au: "15/01/2027" })
        .success
    ).toBe(false)
    expect(
      schemaAlimentExclu.safeParse({ nom: "poisson", allergie: false, jusqu_au: "2027-01-15" })
        .success
    ).toBe(true)
  })
})
