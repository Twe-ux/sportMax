import { describe, expect, it } from "vitest"
import {
  ajouterJours,
  aujourdhuiParis,
  estDateISO,
  formatDateCourte,
  formatDateLongue,
  heureParis,
  indiceJour,
  semaineDe,
} from "@/lib/dates"

describe("date du jour à Paris", () => {
  it("passe au lendemain à minuit heure de Paris, pas à minuit UTC", () => {
    // 23 h 30 UTC le 7 décembre = 0 h 30 le 8 à Paris (UTC+1 en hiver).
    expect(aujourdhuiParis(new Date("2026-12-07T23:30:00Z"))).toBe("2026-12-08")
    expect(aujourdhuiParis(new Date("2026-12-07T22:30:00Z"))).toBe("2026-12-07")
  })

  it("tient compte de l'heure d'été", () => {
    // 22 h 30 UTC le 30 juin = 0 h 30 le 1er juillet à Paris (UTC+2 en été).
    expect(aujourdhuiParis(new Date("2026-06-30T22:30:00Z"))).toBe("2026-07-01")
  })

  it("donne l'heure de Paris", () => {
    expect(heureParis(new Date("2026-12-07T11:15:00Z"))).toBe(12)
    expect(heureParis(new Date("2026-12-07T23:30:00Z"))).toBe(0)
  })
})

describe("semaine", () => {
  it("va du lundi au dimanche", () => {
    expect(semaineDe("2026-12-09")).toEqual([
      "2026-12-07",
      "2026-12-08",
      "2026-12-09",
      "2026-12-10",
      "2026-12-11",
      "2026-12-12",
      "2026-12-13",
    ])
  })

  it("range le dimanche en fin de semaine", () => {
    expect(indiceJour("2026-12-07")).toBe(0)
    expect(indiceJour("2026-12-13")).toBe(6)
    expect(semaineDe("2026-12-13")[0]).toBe("2026-12-07")
  })

  it("traverse les changements d'heure, de mois et d'année sans glisser", () => {
    expect(ajouterJours("2026-10-24", 1)).toBe("2026-10-25")
    expect(ajouterJours("2026-10-25", 1)).toBe("2026-10-26")
    expect(ajouterJours("2026-12-31", 1)).toBe("2027-01-01")
    expect(semaineDe("2027-01-01")[0]).toBe("2026-12-28")
  })
})

describe("dates affichées", () => {
  it("s'écrivent en français", () => {
    expect(formatDateLongue("2026-12-07")).toBe("Lundi 7 décembre")
    expect(formatDateCourte("2026-12-07")).toBe("7 déc.")
    expect(formatDateCourte("2026-12-07", true)).toBe("7 déc. 2026")
  })

  it("valide une date ISO", () => {
    expect(estDateISO("2026-12-07")).toBe(true)
    expect(estDateISO("2026-02-30")).toBe(false)
    expect(estDateISO("07/12/2026")).toBe(false)
  })
})
