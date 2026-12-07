import { horodatage, type DateISO } from "@/lib/dates"
import { formatPlage, formatSouple } from "@/lib/format"
import type { Mesure, Reglages } from "@/lib/types"

export type IdMetrique = "poids" | "taille" | "mg"
type Champ = "poids_kg" | "tour_taille_cm" | "masse_grasse_pct"

export interface Metrique {
  id: IdMetrique
  /** Libellé court du sélecteur. */
  label: string
  /** Nom complet, en minuscules, pour les phrases. */
  nom: string
  champ: Champ
  unite: string
}

export const METRIQUES: readonly Metrique[] = [
  { id: "poids", label: "Poids", nom: "poids", champ: "poids_kg", unite: "kg" },
  { id: "taille", label: "Taille", nom: "tour de taille", champ: "tour_taille_cm", unite: "cm" },
  { id: "mg", label: "Masse grasse", nom: "masse grasse", champ: "masse_grasse_pct", unite: "%" },
]

export function metrique(id: IdMetrique): Metrique {
  return METRIQUES.find((m) => m.id === id) ?? METRIQUES[0]
}

export function cibleDe(id: IdMetrique, reglages: Reglages): { min: number; max: number } {
  switch (id) {
    case "poids":
      return { min: reglages.cible_poids_min, max: reglages.cible_poids_max }
    case "taille":
      return { min: reglages.cible_taille_min, max: reglages.cible_taille_max }
    case "mg":
      return { min: reglages.cible_mg_min, max: reglages.cible_mg_max }
  }
}

/** « 73,4 kg », « 13 % » (espace insécable avant l'unité). */
export function formatValeur(valeur: number, unite: string): string {
  return `${formatSouple(valeur)} ${unite}`
}

/** « 70–72 kg » */
export function formatCible(cible: { min: number; max: number }, unite: string): string {
  return `${formatPlage(cible.min, cible.max)} ${unite}`
}

export interface Point {
  date: DateISO
  t: number
  valeur: number
}

/** Série d'une mesure, de la plus ancienne à la plus récente, sans les jours vides. */
export function serie(mesures: readonly Mesure[], champ: Champ): Point[] {
  const points: Point[] = []
  for (const mesure of mesures) {
    const valeur = mesure[champ]
    if (valeur !== null) {
      points.push({ date: mesure.date, t: horodatage(mesure.date), valeur: Number(valeur) })
    }
  }
  return points.sort((a, b) => a.t - b.t)
}

/** Dernière valeur connue d'une mesure, avec sa date. */
export function derniereValeur(mesures: readonly Mesure[], champ: Champ): Point | null {
  return serie(mesures, champ).at(-1) ?? null
}

export function dansLaCible(valeur: number, cible: { min: number; max: number }): boolean {
  return valeur >= cible.min && valeur <= cible.max
}

const PAS = [0.5, 1, 2, 5, 10, 20, 50, 100]

/**
 * Axe vertical : des graduations rondes qui encadrent à la fois les valeurs
 * et la zone cible, avec un peu d'air au-dessus et en dessous.
 */
export function echelle(
  valeurs: readonly number[],
  cible: { min: number; max: number }
): { bas: number; haut: number; graduations: number[] } {
  const min = Math.min(cible.min, ...valeurs)
  const max = Math.max(cible.max, ...valeurs)
  const pas = PAS.find((p) => (max - min) / p <= 5) ?? PAS[PAS.length - 1]
  let bas = Math.floor(min / pas) * pas
  if (bas === min) bas -= pas
  bas = Math.max(0, bas)
  let haut = Math.ceil(max / pas) * pas
  if (haut === max) haut += pas
  const graduations: number[] = []
  for (let i = 0; bas + i * pas <= haut + 1e-9; i += 1) {
    graduations.push(Math.round((bas + i * pas) * 10) / 10)
  }
  return { bas, haut, graduations }
}

/** Au plus `max` repères de dates, répartis du premier au dernier point. */
export function reperesDates(points: readonly Point[], max = 4): number[] {
  if (points.length <= max) return points.map((p) => p.t)
  const reperes = new Set<number>()
  for (let i = 0; i < max; i += 1) {
    reperes.add(points[Math.round((i * (points.length - 1)) / (max - 1))].t)
  }
  return [...reperes]
}
