import { BarreProgression } from "@/components/barre-progression"
import { CardInk } from "@/components/ui/card"
import { formatNombre, formatSouple } from "@/lib/format"

interface Props {
  kcal: number
  proteines: number
  objectifKcal: number
  objectifProteines: number
}

export function CarteDuJour({ kcal, proteines, objectifKcal, objectifProteines }: Props) {
  return (
    <CardInk className="gap-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-5 gap-y-2">
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] tracking-[0.06em] text-ink-muted uppercase">
            Calories du jour
          </span>
          <span className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="chiffre text-[44px] font-bold">{formatNombre(kcal)}</span>
            <span className="chiffre text-[20px] font-semibold text-ink-muted">
              / {formatNombre(objectifKcal)} kcal
            </span>
          </span>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <span className="text-[13px] tracking-[0.06em] text-ink-muted uppercase">Protéines</span>
          <span className="flex items-baseline gap-1">
            <span className="chiffre text-[26px] font-bold">{formatSouple(proteines)}</span>
            <span className="chiffre text-[16px] font-semibold text-ink-muted">
              / {formatNombre(objectifProteines)} g
            </span>
          </span>
        </div>
        <BarreProgression valeur={kcal} objectif={objectifKcal} label="Calories du jour" surEncre />
        <BarreProgression
          valeur={proteines}
          objectif={objectifProteines}
          label="Protéines du jour"
          surEncre
          className="w-[104px]"
        />
      </div>
      <p className="text-[13px] text-ink-muted">
        Objectif de départ, à ajuster selon l&apos;évolution du poids.
      </p>
    </CardInk>
  )
}
