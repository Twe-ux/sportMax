import { describe, expect, it } from "vitest"
import { formatNombre, formatPlage, formatSouple, parseDecimal, versSaisie } from "@/lib/format"

// En français, le séparateur de milliers est une espace fine insécable (U+202F).
const FINE = " "

describe("format des nombres", () => {
  it("utilise la virgule décimale", () => {
    expect(formatNombre(73.4, 1)).toBe("73,4")
    expect(formatNombre(73, 1)).toBe("73,0")
  })

  it("sépare les milliers par une espace", () => {
    expect(formatNombre(2150)).toBe(`2${FINE}150`)
    expect(formatNombre(12500)).toBe(`12${FINE}500`)
  })

  it("arrondit à l'entier par défaut", () => {
    expect(formatNombre(519.6)).toBe("520")
  })

  it("n'affiche pas de zéro inutile en format souple", () => {
    expect(formatSouple(86.5)).toBe("86,5")
    expect(formatSouple(16)).toBe("16")
    expect(formatSouple(72.46)).toBe("72,5")
  })

  it("écrit une plage avec un tiret demi-cadratin", () => {
    expect(formatPlage(70, 72)).toBe("70–72")
    expect(formatPlage(12.5, 14)).toBe("12,5–14")
  })
})

describe("lecture d'une saisie", () => {
  it("accepte la virgule comme le point", () => {
    expect(parseDecimal("73,4")).toBe(73.4)
    expect(parseDecimal("73.4")).toBe(73.4)
    expect(parseDecimal(" 62,5 ")).toBe(62.5)
    expect(parseDecimal("80")).toBe(80)
  })

  it("accepte les espaces de milliers", () => {
    expect(parseDecimal("2 150")).toBe(2150)
    expect(parseDecimal(`2${FINE}150`)).toBe(2150)
  })

  it("refuse ce qui n'est pas un nombre", () => {
    expect(parseDecimal("")).toBeNull()
    expect(parseDecimal("abc")).toBeNull()
    expect(parseDecimal("12,3,4")).toBeNull()
    expect(parseDecimal("12kg")).toBeNull()
  })

  it("préremplit un champ avec la virgule", () => {
    expect(versSaisie(62.5)).toBe("62,5")
    expect(versSaisie(50)).toBe("50")
    expect(versSaisie(null)).toBe("")
    expect(versSaisie(undefined)).toBe("")
  })
})
