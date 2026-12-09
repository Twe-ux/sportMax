import { normaliserNom } from "@/lib/courses"

// Variété d'un plan de repas. Un modèle peut être tenté de recopier la même
// journée d'un bout à l'autre du plan : ces fonctions le détectent, pour que
// le serveur redemande un plan plutôt que d'enregistrer sept jours identiques.

interface JourDuPlan {
  repas: readonly { moment: string; titre: string }[]
}

const PLATS = new Set(["dejeuner", "diner"])

/** Part minimale de déjeuners et de dîners différents pour accepter un plan. */
export const VARIETE_MINIMALE = 0.75

function titresDesPlats(jours: readonly JourDuPlan[]): string[] {
  return jours.flatMap((jour) =>
    jour.repas.filter((repas) => PLATS.has(repas.moment)).map((repas) => repas.titre.trim())
  )
}

/** Part des déjeuners et dîners distincts : 1 quand tous sont différents. */
export function varieteDesPlats(jours: readonly JourDuPlan[]): number {
  const titres = titresDesPlats(jours)
  if (titres.length === 0) return 1
  return new Set(titres.map(normaliserNom)).size / titres.length
}

/** Déjeuners et dîners proposés plus d'une fois, tels qu'écrits la première fois. */
export function platsRepetes(jours: readonly JourDuPlan[]): string[] {
  const vus = new Map<string, { titre: string; fois: number }>()
  for (const titre of titresDesPlats(jours)) {
    const cle = normaliserNom(titre)
    const connu = vus.get(cle)
    if (connu) connu.fois += 1
    else vus.set(cle, { titre, fois: 1 })
  }
  return [...vus.values()].filter((plat) => plat.fois > 1).map((plat) => plat.titre)
}

/** Tous les titres du plan, sans doublon, pour éviter d'en reproposer un. */
export function titresDuPlan(jours: readonly JourDuPlan[]): string[] {
  const vus = new Map<string, string>()
  for (const jour of jours) {
    for (const repas of jour.repas) {
      const cle = normaliserNom(repas.titre)
      if (cle && !vus.has(cle)) vus.set(cle, repas.titre.trim())
    }
  }
  return [...vus.values()]
}
