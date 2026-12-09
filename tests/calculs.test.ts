import { describe, expect, it } from "vitest"
import {
  dernieresCharges,
  historiqueCharges,
  kcalPourProteines,
  prochaineSeance,
  progression,
  progressionCharge,
  resteDuJour,
  seancePrevue,
  seancesDeLaSemaine,
  totauxDuJour,
  typeSuivant,
} from "@/lib/calculs"

describe("totaux du jour", () => {
  it("vaut zéro sans repas", () => {
    expect(totauxDuJour([])).toEqual({ kcal: 0, proteines_g: 0, glucides_g: 0, lipides_g: 0 })
  })

  it("additionne les repas, macros absentes comptées pour zéro", () => {
    const totaux = totauxDuJour([
      { kcal: 520, proteines_g: 42.5, glucides_g: 55, lipides_g: 12 },
      { kcal: 80, proteines_g: 20, glucides_g: null, lipides_g: null },
      { kcal: 40, proteines_g: 10, glucides_g: null, lipides_g: null },
    ])
    expect(totaux).toEqual({ kcal: 640, proteines_g: 72.5, glucides_g: 55, lipides_g: 12 })
  })

  it("n'accumule pas d'erreur d'arrondi sur les décimales", () => {
    const totaux = totauxDuJour([
      { kcal: 100, proteines_g: 0.1, glucides_g: 0.1, lipides_g: 0.1 },
      { kcal: 100, proteines_g: 0.2, glucides_g: 0.2, lipides_g: 0.2 },
    ])
    expect(totaux.proteines_g).toBe(0.3)
    expect(totaux.glucides_g).toBe(0.3)
  })
})

describe("reste du jour et progression", () => {
  const objectifs = { kcal: 2150, proteines_g: 130 }

  it("donne ce qu'il reste à manger", () => {
    expect(resteDuJour({ kcal: 640, proteines_g: 72.5 }, objectifs)).toEqual({
      kcal: 1510,
      proteines_g: 57.5,
    })
  })

  it("ne descend jamais sous zéro quand l'objectif est dépassé", () => {
    expect(resteDuJour({ kcal: 2400, proteines_g: 150 }, objectifs)).toEqual({
      kcal: 0,
      proteines_g: 0,
    })
  })

  it("borne la progression entre 0 et 1", () => {
    expect(progression(65, 130)).toBe(0.5)
    expect(progression(200, 130)).toBe(1)
    expect(progression(-5, 130)).toBe(0)
    expect(progression(50, 0)).toBe(0)
  })

  it("compte 4 kcal par gramme de protéines pour l'ajout rapide", () => {
    expect(kcalPourProteines(10)).toBe(40)
    expect(kcalPourProteines(30)).toBe(120)
  })
})

describe("semaine en cours", () => {
  // Semaine du lundi 7 au dimanche 13 décembre 2026.
  const seances = [
    { date: "2026-12-06", type: "C" as const }, // dimanche précédent
    { date: "2026-12-07", type: "A" as const },
    { date: "2026-12-13", type: "B" as const },
    { date: "2026-12-14", type: "A" as const }, // lundi suivant
  ]

  it("ne garde que les séances du lundi au dimanche", () => {
    expect(seancesDeLaSemaine(seances, "2026-12-09").map((s) => s.date)).toEqual([
      "2026-12-07",
      "2026-12-13",
    ])
  })

  it("donne la même semaine quel que soit le jour de référence", () => {
    expect(seancesDeLaSemaine(seances, "2026-12-07")).toEqual(
      seancesDeLaSemaine(seances, "2026-12-13")
    )
  })

  it("planifie A le lundi, B le mercredi, C le vendredi", () => {
    expect(seancePrevue("2026-12-07")).toBe("A")
    expect(seancePrevue("2026-12-08")).toBeNull()
    expect(seancePrevue("2026-12-09")).toBe("B")
    expect(seancePrevue("2026-12-11")).toBe("C")
    expect(seancePrevue("2026-12-13")).toBeNull()
  })
})

describe("prochaine séance prévue", () => {
  it("commence par A en début de semaine", () => {
    expect(prochaineSeance([], "2026-12-07")).toBe("A")
  })

  it("passe à B une fois A faite, puis à C", () => {
    const a = { date: "2026-12-07", type: "A" as const }
    const b = { date: "2026-12-09", type: "B" as const }
    expect(prochaineSeance([a], "2026-12-08")).toBe("B")
    expect(prochaineSeance([a, b], "2026-12-10")).toBe("C")
  })

  it("rattrape une séance manquée avant de continuer", () => {
    const b = { date: "2026-12-09", type: "B" as const }
    expect(prochaineSeance([b], "2026-12-10")).toBe("A")
  })

  it("repart sur A quand les trois sont faites", () => {
    const faites = [
      { date: "2026-12-07", type: "A" as const },
      { date: "2026-12-09", type: "B" as const },
      { date: "2026-12-11", type: "C" as const },
    ]
    expect(prochaineSeance(faites, "2026-12-12")).toBe("A")
  })

  it("ignore les séances des autres semaines", () => {
    const semaineDerniere = [{ date: "2026-12-04", type: "A" as const }]
    expect(prochaineSeance(semaineDerniere, "2026-12-07")).toBe("A")
  })
})

describe("case de séance et charges", () => {
  it("fait défiler rien, A, B, C, rien", () => {
    expect(typeSuivant(null)).toBe("A")
    expect(typeSuivant("A")).toBe("B")
    expect(typeSuivant("B")).toBe("C")
    expect(typeSuivant("C")).toBeNull()
  })

  it("retient la charge la plus récente de chaque exercice", () => {
    const charges = dernieresCharges([
      { exercice_id: "squat-barre", date: "2026-12-07", charge_kg: 62.5 },
      { exercice_id: "squat-barre", date: "2026-11-30", charge_kg: 60 },
      { exercice_id: "developpe-couche", date: "2026-12-07", charge_kg: 50 },
    ])
    expect(charges).toEqual({ "squat-barre": 62.5, "developpe-couche": 50 })
  })
})

describe("historique des charges", () => {
  const charges = [
    { exercice_id: "squat-barre", date: "2026-12-01", charge_kg: 60 },
    { exercice_id: "developpe-couche", date: "2026-11-10", charge_kg: 50 },
    { exercice_id: "squat-barre", date: "2026-11-03", charge_kg: 50 },
    { exercice_id: "squat-barre", date: "2026-11-17", charge_kg: 55 },
  ]

  it("regroupe par exercice, dans l'ordre des dates", () => {
    const historique = historiqueCharges(charges)
    expect(historique["squat-barre"].map((p) => p.charge_kg)).toEqual([50, 55, 60])
    expect(historique["developpe-couche"]).toEqual([{ date: "2026-11-10", charge_kg: 50 }])
    expect(historique["rowing-barre"]).toBeUndefined()
  })

  it("mesure l'écart entre la première et la dernière charge", () => {
    const { depart, actuelle, ecart } = progressionCharge(
      historiqueCharges(charges)["squat-barre"]
    )!
    expect(depart.date).toBe("2026-11-03")
    expect(actuelle.charge_kg).toBe(60)
    expect(ecart).toBe(10)
  })

  it("n'a pas de progression sans charge notée", () => {
    expect(progressionCharge([])).toBeNull()
  })
})
