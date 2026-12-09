import { describe, expect, it } from "vitest"
import { schemaObjectifs } from "@/lib/schemas"

const valides = {
  poids: { min: 70, max: 72 },
  taille: { min: 80, max: 84 },
  mg: { min: 12, max: 14 },
  objectif_kcal: 2150,
  objectif_proteines_g: 130,
  seances_par_semaine: 3,
}

const message = (saisie: unknown) => {
  const resultat = schemaObjectifs.safeParse(saisie)
  return resultat.success ? null : resultat.error.issues[0].message
}

describe("objectifs du profil", () => {
  it("accepte les valeurs de départ", () => {
    expect(message(valides)).toBeNull()
  })

  it("refuse en français un objectif hors bornes", () => {
    expect(message({ ...valides, objectif_kcal: 99999 })).toBe("Calories : 6000 kcal au plus.")
    expect(message({ ...valides, objectif_proteines_g: 5 })).toBe("Protéines : 20 g au moins.")
    expect(message({ ...valides, seances_par_semaine: 0 })).toBe(
      "Séances par semaine : 1 au moins."
    )
  })

  it("refuse une plage inversée", () => {
    expect(message({ ...valides, poids: { min: 73, max: 70 } })).toBe(
      "Poids cible : le minimum dépasse le maximum."
    )
  })

  it("refuse une valeur nulle ou négative", () => {
    expect(message({ ...valides, mg: { min: 0, max: 14 } })).toBe(
      "Masse grasse cible : la valeur doit être positive."
    )
  })
})
