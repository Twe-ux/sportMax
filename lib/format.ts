// Nombres au format français : virgule décimale, espace des milliers.

const formats = new Map<string, Intl.NumberFormat>()

function formatPour(min: number, max: number): Intl.NumberFormat {
  const cle = `${min}-${max}`
  let format = formats.get(cle)
  if (!format) {
    format = new Intl.NumberFormat("fr-FR", {
      minimumFractionDigits: min,
      maximumFractionDigits: max,
    })
    formats.set(cle, format)
  }
  return format
}

/** `decimales` chiffres après la virgule, exactement. */
export function formatNombre(valeur: number, decimales = 0): string {
  return formatPour(decimales, decimales).format(valeur)
}

/** Au plus `decimalesMax` chiffres après la virgule, sans zéros inutiles. */
export function formatSouple(valeur: number, decimalesMax = 1): string {
  return formatPour(0, decimalesMax).format(valeur)
}

/** « 70–72 » */
export function formatPlage(min: number, max: number): string {
  return `${formatSouple(min)}–${formatSouple(max)}`
}

/**
 * Lit un nombre saisi à la main : accepte la virgule ou le point comme
 * séparateur décimal et les espaces. Renvoie `null` si ce n'est pas un nombre.
 */
export function parseDecimal(texte: string): number | null {
  const propre = texte.replace(/[\s  ]/g, "").replace(",", ".")
  if (!/^-?\d+(\.\d+)?$/.test(propre)) return null
  const valeur = Number(propre)
  return Number.isFinite(valeur) ? valeur : null
}

/** Valeur pour préremplir un champ de saisie : « 62,5 ». */
export function versSaisie(valeur: number | null | undefined): string {
  if (valeur === null || valeur === undefined) return ""
  return String(valeur).replace(".", ",")
}
