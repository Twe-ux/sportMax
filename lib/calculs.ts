import { indiceJour, semaineDe, type DateISO } from "@/lib/dates"
import { PLANIFICATION, TYPES_SEANCE, type TypeSeance } from "@/lib/programme"

export interface ValeursRepas {
  kcal: number
  proteines_g: number
  glucides_g: number | null
  lipides_g: number | null
}

export interface Totaux {
  kcal: number
  proteines_g: number
  glucides_g: number
  lipides_g: number
}

function arrondi1(valeur: number): number {
  return Math.round(valeur * 10) / 10
}

/** Totaux du jour, calculés depuis les lignes `repas`. */
export function totauxDuJour(repas: readonly ValeursRepas[]): Totaux {
  const totaux = repas.reduce<Totaux>(
    (somme, ligne) => ({
      kcal: somme.kcal + ligne.kcal,
      proteines_g: somme.proteines_g + ligne.proteines_g,
      glucides_g: somme.glucides_g + (ligne.glucides_g ?? 0),
      lipides_g: somme.lipides_g + (ligne.lipides_g ?? 0),
    }),
    { kcal: 0, proteines_g: 0, glucides_g: 0, lipides_g: 0 }
  )
  return {
    kcal: Math.round(totaux.kcal),
    proteines_g: arrondi1(totaux.proteines_g),
    glucides_g: arrondi1(totaux.glucides_g),
    lipides_g: arrondi1(totaux.lipides_g),
  }
}

/** Ce qu'il reste à manger aujourd'hui pour atteindre les objectifs (jamais négatif). */
export function resteDuJour(
  totaux: Pick<Totaux, "kcal" | "proteines_g">,
  objectifs: { kcal: number; proteines_g: number }
): { kcal: number; proteines_g: number } {
  return {
    kcal: Math.max(0, Math.round(objectifs.kcal - totaux.kcal)),
    proteines_g: Math.max(0, arrondi1(objectifs.proteines_g - totaux.proteines_g)),
  }
}

/** Part de l'objectif atteinte, bornée entre 0 et 1, pour les barres de progression. */
export function progression(valeur: number, objectif: number): number {
  if (objectif <= 0) return 0
  return Math.min(1, Math.max(0, valeur / objectif))
}

/** Ajout rapide de protéines : 4 kcal par gramme. */
export function kcalPourProteines(grammes: number): number {
  return Math.round(grammes * 4)
}

export interface SeanceFaite {
  date: DateISO
  type: TypeSeance
}

/** Séance planifiée ce jour-là (A lundi, B mercredi, C vendredi), sinon `null`. */
export function seancePrevue(date: DateISO): TypeSeance | null {
  return PLANIFICATION[indiceJour(date)] ?? null
}

/** Séances de la semaine (lundi à dimanche) qui contient `jour`. */
export function seancesDeLaSemaine<S extends SeanceFaite>(
  seances: readonly S[],
  jour: DateISO
): S[] {
  const semaine = new Set(semaineDe(jour))
  return seances.filter((seance) => semaine.has(seance.date))
}

/**
 * Prochaine séance prévue : la première du programme (A, puis B, puis C) qui
 * n'a pas encore été faite cette semaine. Une séance manquée se rattrape donc
 * avant de passer à la suivante ; une fois les trois faites, on repart sur A.
 */
export function prochaineSeance(
  seances: readonly SeanceFaite[],
  aujourdhui: DateISO
): TypeSeance {
  const faites = new Set(
    seancesDeLaSemaine(seances, aujourdhui).map((seance) => seance.type)
  )
  return TYPES_SEANCE.find((type) => !faites.has(type)) ?? "A"
}

/** Un appui sur une case de la semaine fait défiler : rien, A, B, C, rien… */
export function typeSuivant(actuel: TypeSeance | null): TypeSeance | null {
  if (actuel === null) return "A"
  const suivant = TYPES_SEANCE.indexOf(actuel) + 1
  return suivant < TYPES_SEANCE.length ? TYPES_SEANCE[suivant] : null
}

export interface ChargeConnue {
  exercice_id: string
  date: DateISO
  charge_kg: number
}

/** Dernière charge connue par exercice (la plus récente l'emporte). */
export function dernieresCharges(
  charges: readonly ChargeConnue[]
): Record<string, number> {
  const dates: Record<string, DateISO> = {}
  const resultat: Record<string, number> = {}
  for (const charge of charges) {
    const connue = dates[charge.exercice_id]
    if (connue === undefined || charge.date >= connue) {
      dates[charge.exercice_id] = charge.date
      resultat[charge.exercice_id] = charge.charge_kg
    }
  }
  return resultat
}

export interface PointCharge {
  date: DateISO
  charge_kg: number
}

/** Historique des charges par exercice, de la plus ancienne à la plus récente. */
export function historiqueCharges(
  charges: readonly ChargeConnue[]
): Record<string, PointCharge[]> {
  const resultat: Record<string, PointCharge[]> = {}
  for (const { exercice_id, date, charge_kg } of charges) {
    ;(resultat[exercice_id] ??= []).push({ date, charge_kg })
  }
  for (const points of Object.values(resultat)) {
    points.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  }
  return resultat
}

/** Écart entre la première et la dernière charge notée ; `null` sans historique. */
export function progressionCharge(
  points: readonly PointCharge[]
): { depart: PointCharge; actuelle: PointCharge; ecart: number } | null {
  if (points.length === 0) return null
  const depart = points[0]
  const actuelle = points[points.length - 1]
  return { depart, actuelle, ecart: actuelle.charge_kg - depart.charge_kg }
}
