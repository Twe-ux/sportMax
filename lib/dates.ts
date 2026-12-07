// Toutes les dates « du jour » sont calculées en Europe/Paris, jamais en UTC.
// Une date est une chaîne ISO « AAAA-MM-JJ » ; les calculs passent par midi UTC
// pour ne jamais glisser d'un jour à cause d'un changement d'heure.

export const FUSEAU = "Europe/Paris"

export type DateISO = string

const formatISO = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUSEAU,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

const formatHeure = new Intl.DateTimeFormat("en-GB", {
  timeZone: FUSEAU,
  hour: "2-digit",
  hourCycle: "h23",
})

export function aujourdhuiParis(maintenant: Date = new Date()): DateISO {
  return formatISO.format(maintenant)
}

export function heureParis(maintenant: Date = new Date()): number {
  return Number(formatHeure.format(maintenant))
}

function versUTC(date: DateISO): Date {
  const [annee, mois, jour] = date.split("-").map(Number)
  return new Date(Date.UTC(annee, mois - 1, jour, 12))
}

export function estDateISO(texte: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texte)) return false
  const date = versUTC(texte)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === texte
}

export function ajouterJours(date: DateISO, nombre: number): DateISO {
  const resultat = versUTC(date)
  resultat.setUTCDate(resultat.getUTCDate() + nombre)
  return resultat.toISOString().slice(0, 10)
}

/** Indice du jour dans la semaine française : 0 = lundi … 6 = dimanche. */
export function indiceJour(date: DateISO): number {
  return (versUTC(date).getUTCDay() + 6) % 7
}

/** Les sept dates de la semaine (lundi à dimanche) qui contient `date`. */
export function semaineDe(date: DateISO): DateISO[] {
  const lundi = ajouterJours(date, -indiceJour(date))
  return Array.from({ length: 7 }, (_, i) => ajouterJours(lundi, i))
}

export function numeroDuJour(date: DateISO): number {
  return versUTC(date).getUTCDate()
}

export function horodatage(date: DateISO): number {
  return versUTC(date).getTime()
}

export const INITIALES_JOURS = ["L", "M", "M", "J", "V", "S", "D"] as const

export const NOMS_JOURS = [
  "Lundi",
  "Mardi",
  "Mercredi",
  "Jeudi",
  "Vendredi",
  "Samedi",
  "Dimanche",
] as const

const formatLong = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
})

const formatCourt = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
})

const formatCourtAnnee = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric",
})

/** « Lundi 7 décembre » */
export function formatDateLongue(date: DateISO): string {
  const texte = formatLong.format(versUTC(date))
  return texte.charAt(0).toUpperCase() + texte.slice(1)
}

/** « 7 déc. » ou, avec l'année, « 7 déc. 2026 » */
export function formatDateCourte(date: DateISO, avecAnnee = false): string {
  return (avecAnnee ? formatCourtAnnee : formatCourt).format(versUTC(date))
}
