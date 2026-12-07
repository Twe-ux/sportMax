import { describe, expect, it } from "vitest"
import { dansLaCible, derniereValeur, echelle, reperesDates, serie } from "@/lib/mesures"
import type { Mesure } from "@/lib/types"

const mesures: Mesure[] = [
  { id: "1", date: "2026-11-23", poids_kg: 74.2, tour_taille_cm: null, masse_grasse_pct: null },
  { id: "2", date: "2026-11-30", poids_kg: 73.8, tour_taille_cm: 87, masse_grasse_pct: null },
  { id: "3", date: "2026-12-07", poids_kg: null, tour_taille_cm: 86.5, masse_grasse_pct: null },
]

describe("séries de mesures", () => {
  it("écarte les jours sans valeur pour la mesure demandée", () => {
    expect(serie(mesures, "poids_kg").map((p) => p.valeur)).toEqual([74.2, 73.8])
    expect(serie(mesures, "masse_grasse_pct")).toEqual([])
  })

  it("donne la dernière valeur connue, même si la dernière ligne ne la contient pas", () => {
    expect(derniereValeur(mesures, "poids_kg")?.valeur).toBe(73.8)
    expect(derniereValeur(mesures, "tour_taille_cm")?.date).toBe("2026-12-07")
    expect(derniereValeur(mesures, "masse_grasse_pct")).toBeNull()
  })

  it("sait si une valeur est dans la cible, bornes comprises", () => {
    expect(dansLaCible(72, { min: 70, max: 72 })).toBe(true)
    expect(dansLaCible(73.4, { min: 70, max: 72 })).toBe(false)
  })
})

describe("axes de la courbe", () => {
  it("encadre les valeurs et la zone cible avec des graduations rondes", () => {
    const { bas, haut, graduations } = echelle([73.4, 74.2], { min: 70, max: 72 })
    expect(bas).toBeLessThan(70)
    expect(haut).toBeGreaterThan(74.2)
    expect(graduations).toEqual([69, 70, 71, 72, 73, 74, 75])
  })

  it("fonctionne avec un seul point", () => {
    const { bas, haut } = echelle([86.5], { min: 80, max: 84 })
    expect(bas).toBeLessThan(80)
    expect(haut).toBeGreaterThan(86.5)
  })

  it("limite le nombre de repères de dates", () => {
    const points = Array.from({ length: 30 }, (_, i) => ({ date: "", t: i, valeur: 70 }))
    const reperes = reperesDates(points)
    expect(reperes).toHaveLength(4)
    expect(reperes[0]).toBe(0)
    expect(reperes[3]).toBe(29)
  })
})
