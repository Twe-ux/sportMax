import { BarreProgression } from "@/components/barre-progression"
import { Etiquette, Section } from "@/components/section"
import { formatNombre, formatSouple } from "@/lib/format"

interface Props {
  kcal: number
  proteines: number
  objectifKcal: number
  objectifProteines: number
}

/** Totaux du jour, posés à plat : calories à gauche, protéines à droite. */
export function CarteDuJour({ kcal, proteines, objectifKcal, objectifProteines }: Props) {
  return (
    <Section className="gap-3 py-1">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-5 gap-y-2">
        <div className="flex flex-col gap-1.5">
          <Etiquette titre domaine="nutrition">Calories du jour</Etiquette>
          <span className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="chiffre text-[52px] font-bold">{formatNombre(kcal)}</span>
            <span className="chiffre text-[20px] font-semibold text-muted-foreground">
              / {formatNombre(objectifKcal)} kcal
            </span>
          </span>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <Etiquette domaine="nutrition">Protéines</Etiquette>
          <span className="flex items-baseline gap-1">
            <span className="chiffre text-[28px] font-bold">{formatSouple(proteines)}</span>
            <span className="chiffre text-[16px] font-semibold text-muted-foreground">
              / {formatNombre(objectifProteines)} g
            </span>
          </span>
        </div>
        <BarreProgression
          valeur={kcal}
          objectif={objectifKcal}
          label="Calories du jour"
          couleur="var(--nutrition)"
        />
        <BarreProgression
          valeur={proteines}
          objectif={objectifProteines}
          label="Protéines du jour"
          couleur="var(--nutrition)"
          className="w-[104px]"
        />
      </div>
      <p className="text-[13px] text-muted-foreground">
        Objectifs modifiables dans le profil, en haut à droite.
      </p>
    </Section>
  )
}
