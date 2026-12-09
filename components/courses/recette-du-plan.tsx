import type { ReactNode } from "react"
import { Etiquette } from "@/components/section"
import { trouverProduit } from "@/lib/courses"
import { formatNombre, formatSouple } from "@/lib/format"
import type { RepasPlan } from "@/lib/schemas"
import { libelleMoment } from "@/lib/types"

interface Props {
  repas: RepasPlan
  /** Produits en stock : les ingrédients déjà à la maison sont signalés. */
  enStock: readonly { nom: string }[]
  /** Aliments exclus que ce repas contient ; vide le plus souvent. */
  exclus?: readonly string[]
  /** Boutons du repas (remplacer, ajouter au journal). */
  actions: ReactNode
}

/**
 * Un repas du plan : une ligne de résumé (moment, plat, valeurs) qui se
 * déplie sur la recette, ingrédients alignés puis étapes numérotées.
 */
export function RecetteDuPlan({ repas, enStock, exclus = [], actions }: Props) {
  const etapes = repas.etapes ?? []
  return (
    <details className="group border-b border-border">
      <summary className="flex min-h-[68px] cursor-pointer list-none items-center gap-3 py-2.5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <Etiquette domaine="nutrition">{libelleMoment(repas.moment)}</Etiquette>
          <span className="text-[17px] leading-tight font-semibold">{repas.titre}</span>
          {exclus.length > 0 ? (
            <span className="text-[13px] leading-tight font-semibold text-destructive">
              Aliment exclu : {exclus.join(", ")}
            </span>
          ) : null}
        </span>
        <span className="flex shrink-0 flex-col items-end gap-0.5">
          <span className="chiffre text-[19px] font-semibold">{formatNombre(repas.kcal)} kcal</span>
          <span className="text-[13px] text-muted-foreground">
            {formatSouple(repas.proteines_g)} g de protéines
          </span>
        </span>
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>

      <div className="flex flex-col gap-4 pt-1 pb-4">
        <div className="flex flex-col gap-1.5">
          <h4 className="etiquette">Ingrédients</h4>
          <ul className="flex flex-col rounded-2xl bg-card px-4">
            {repas.ingredients.map((ingredient, indice) => (
              <li
                key={indice}
                className="flex min-h-11 items-center justify-between gap-3 border-b border-border py-2 text-base leading-tight last:border-b-0"
              >
                <span className="min-w-0 break-words first-letter:uppercase">
                  {ingredient.nom}
                  {trouverProduit(ingredient.nom, enStock) ? (
                    <span className="ml-2 text-[13px] whitespace-nowrap text-positive">
                      en stock
                    </span>
                  ) : null}
                </span>
                <span className="shrink-0 font-medium whitespace-nowrap text-muted-foreground">
                  {ingredient.quantite}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-2">
          <h4 className="etiquette">Préparation</h4>
          {etapes.length > 0 ? (
            <ol className="flex flex-col gap-2.5">
              {etapes.map((etape, indice) => (
                <li key={indice} className="flex gap-3 text-base leading-snug">
                  <span
                    aria-hidden="true"
                    className="chiffre mt-px flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[14px] font-semibold text-nutrition"
                  >
                    {indice + 1}
                  </span>
                  <span className="min-w-0">{etape}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-base leading-snug">{repas.description}</p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">{actions}</div>
      </div>
    </details>
  )
}
