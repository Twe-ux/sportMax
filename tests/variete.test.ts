import { describe, expect, it } from "vitest"
import { platsRepetes, titresDuPlan, VARIETE_MINIMALE, varieteDesPlats } from "@/lib/variete"

const jour = (dejeuner: string, diner: string, petitDejeuner = "Skyr et flocons d'avoine") => ({
  repas: [
    { moment: "petit_dejeuner", titre: petitDejeuner },
    { moment: "dejeuner", titre: dejeuner },
    { moment: "collation", titre: "Œufs durs et pomme" },
    { moment: "diner", titre: diner },
  ],
})

describe("variété d'un plan de repas", () => {
  it("refuse sept journées identiques", () => {
    const jours = Array.from({ length: 7 }, () => jour("Poulet, riz et brocoli", "Saumon et haricots"))
    expect(varieteDesPlats(jours)).toBeCloseTo(2 / 14)
    expect(varieteDesPlats(jours)).toBeLessThan(VARIETE_MINIMALE)
    expect(platsRepetes(jours)).toEqual(["Poulet, riz et brocoli", "Saumon et haricots"])
  })

  it("accepte des déjeuners et dîners tous différents, même si le petit-déjeuner revient", () => {
    const jours = [
      jour("Poulet, riz et brocoli", "Saumon et haricots verts"),
      jour("Omelette aux champignons", "Chili de bœuf"),
      jour("Salade de lentilles et thon", "Dinde, patate douce et épinards"),
    ]
    expect(varieteDesPlats(jours)).toBe(1)
    expect(platsRepetes(jours)).toEqual([])
  })

  it("ignore la casse, les accents et le pluriel pour repérer une répétition", () => {
    const jours = [
      jour("Poulet, riz et brocolis", "Saumon"),
      jour("poulet, riz et brocoli", "Chili"),
    ]
    expect(platsRepetes(jours)).toEqual(["Poulet, riz et brocolis"])
    expect(varieteDesPlats(jours)).toBe(0.75)
  })

  it("tolère un plat repris une fois sur une semaine", () => {
    const jours = [
      jour("A", "B"),
      jour("C", "D"),
      jour("E", "F"),
      jour("G", "H"),
      jour("I", "J"),
      jour("K", "L"),
      jour("A", "M"),
    ]
    expect(varieteDesPlats(jours)).toBeGreaterThanOrEqual(VARIETE_MINIMALE)
  })

  it("considère un plan vide comme varié et liste les titres sans doublon", () => {
    expect(varieteDesPlats([])).toBe(1)
    expect(titresDuPlan([jour("A", "B"), jour("a", "C")])).toEqual([
      "Skyr et flocons d'avoine",
      "A",
      "Œufs durs et pomme",
      "B",
      "C",
    ])
  })
})
