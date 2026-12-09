import { describe, expect, it } from "vitest"
import { ANIMATIONS, boucle, image, membre } from "@/lib/animations"
import { PROGRAMME } from "@/lib/programme"

const distance = (a: readonly [number, number], b: readonly [number, number]) =>
  Math.hypot(a[0] - b[0], a[1] - b[1])

describe("membre à deux segments", () => {
  it("garde la longueur de chaque segment", () => {
    const { milieu, bout } = membre([0, 0], [20, 10], [14, 14], 1)
    expect(distance([0, 0], milieu)).toBeCloseTo(14)
    expect(distance(milieu, bout)).toBeCloseTo(14)
    expect(bout[0]).toBeCloseTo(20)
    expect(bout[1]).toBeCloseTo(10)
  })

  it("s'arrête à sa portée quand la cible est trop loin", () => {
    const { bout } = membre([0, 0], [100, 0], [14, 14], 1)
    expect(bout[0]).toBeCloseTo(28)
  })

  it("plie de l'autre côté quand le sens change", () => {
    const a = membre([0, 0], [0, 20], [14, 14], 1).milieu
    const b = membre([0, 0], [0, 20], [14, 14], -1).milieu
    expect(a[0]).toBeCloseTo(-b[0])
  })
})

describe("animations des exercices", () => {
  const exercices = Object.values(PROGRAMME).flat()

  it("existe pour chaque exercice du programme, avec ses consignes", () => {
    for (const exercice of exercices) {
      expect(ANIMATIONS[exercice.id], exercice.id).toBeDefined()
      expect(exercice.consignes.length, exercice.id).toBeGreaterThanOrEqual(2)
    }
    expect(Object.keys(ANIMATIONS).sort()).toEqual(exercices.map((e) => e.id).sort())
  })

  it("reste dans le cadre de 120 × 120 du début à la fin", () => {
    for (const [id, animation] of Object.entries(ANIMATIONS)) {
      for (const pose of boucle(animation)) {
        const points = [...pose.corps.flat(), pose.tete]
        for (const [x, y] of points) {
          expect(x, id).toBeGreaterThanOrEqual(2)
          expect(x, id).toBeLessThanOrEqual(118)
          expect(y, id).toBeGreaterThanOrEqual(2)
          expect(y, id).toBeLessThanOrEqual(118)
        }
      }
    }
  })

  it("garde le même nombre de traits et de points à chaque image", () => {
    for (const [id, animation] of Object.entries(ANIMATIONS)) {
      const images = boucle(animation)
      const forme = (i: number) => images[i].corps.map((ligne) => ligne.length).join(",")
      for (let i = 1; i < images.length; i++) {
        expect(forme(i), id).toBe(forme(0))
        expect(images[i].materiel.length, id).toBe(images[0].materiel.length)
      }
    }
  })

  it("boucle : la dernière image rejoint la première", () => {
    for (const animation of Object.values(ANIMATIONS)) {
      const images = boucle(animation)
      expect(images).toHaveLength(25)
      expect(images[24]).toEqual(image(animation, 0))
    }
  })
})
