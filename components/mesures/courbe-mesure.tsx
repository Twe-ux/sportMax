"use client"

import { CartesianGrid, Line, LineChart, ReferenceArea, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { formatDateCourte } from "@/lib/dates"
import { formatSouple } from "@/lib/format"
import { echelle, formatValeur, reperesDates, type Point } from "@/lib/mesures"

const JOUR = 24 * 60 * 60 * 1000
// Au-delà, un point par mesure brouille la courbe : seul le dernier est marqué.
const MAX_POINTS_MARQUES = 31

interface Props {
  points: Point[]
  cible: { min: number; max: number }
  unite: string
  nom: string
}

/**
 * Courbe d'une mesure dans le temps. La bande verte est la zone cible ; le
 * dernier point est mis en avant avec sa valeur, les autres se lisent au doigt.
 */
export function CourbeMesure({ points, cible, unite, nom }: Props) {
  const config = { valeur: { label: nom, color: "var(--mesures)" } } satisfies ChartConfig
  const { bas, haut, graduations } = echelle(
    points.map((p) => p.valeur),
    cible
  )
  const premier = points[0]
  const dernier = points[points.length - 1]
  const seul = points.length === 1
  const domaineX: [number, number] = seul
    ? [premier.t - 3 * JOUR, premier.t + 3 * JOUR]
    : [premier.t, dernier.t]
  const marquerTout = points.length <= MAX_POINTS_MARQUES
  const anneeVisible = premier.date.slice(0, 4) !== dernier.date.slice(0, 4)

  return (
    <ChartContainer
      config={config}
      className="aspect-auto h-[220px] w-full"
      role="img"
      aria-label={`Courbe : ${nom}, dernière valeur ${formatValeur(dernier.valeur, unite)} le ${formatDateCourte(dernier.date, true)}`}
    >
      <LineChart data={points} margin={{ top: 28, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
        <ReferenceArea
          y1={cible.min}
          y2={cible.max}
          fill="var(--positive)"
          fillOpacity={0.14}
          stroke="none"
          ifOverflow="hidden"
        />
        <XAxis
          dataKey="t"
          type="number"
          scale="time"
          domain={domaineX}
          ticks={reperesDates(points)}
          tickFormatter={(t: number) =>
            formatDateCourte(new Date(t).toISOString().slice(0, 10), anneeVisible)
          }
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          fontSize={11}
        />
        <YAxis
          domain={[bas, haut]}
          ticks={graduations}
          tickFormatter={(valeur: number) => formatSouple(valeur)}
          width={34}
          tickLine={false}
          axisLine={false}
          fontSize={11}
        />
        <ChartTooltip
          cursor={{ stroke: "var(--muted-foreground)", strokeWidth: 1 }}
          content={({ active, payload }) => {
            const point = active ? (payload?.[0]?.payload as Point | undefined) : undefined
            if (!point) return null
            return (
              <div className="rounded-xl bg-popover px-3 py-2 text-[13px]">
                <div className="text-muted-foreground">{formatDateCourte(point.date, true)}</div>
                <div className="chiffre text-[18px] font-semibold text-foreground">
                  {formatValeur(point.valeur, unite)}
                </div>
              </div>
            )
          }}
        />
        <Line
          dataKey="valeur"
          type="linear"
          stroke="var(--color-valeur)"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          isAnimationActive={false}
          activeDot={{ r: 6, fill: "var(--color-valeur)", stroke: "var(--background)", strokeWidth: 2 }}
          dot={({ cx, cy, index }: { cx?: number; cy?: number; index?: number }) => {
            if (cx === undefined || cy === undefined) return <g key={index} />
            const estDernier = index === points.length - 1
            if (!estDernier) {
              return marquerTout ? (
                <circle
                  key={index}
                  cx={cx}
                  cy={cy}
                  r={4}
                  fill="var(--color-valeur)"
                  stroke="var(--background)"
                  strokeWidth={2}
                />
              ) : (
                <g key={index} />
              )
            }
            const auDessus = cy > 30
            return (
              <g key={index}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={5.5}
                  fill="var(--color-valeur)"
                  stroke="var(--background)"
                  strokeWidth={2}
                />
                <text
                  x={seul ? cx : cx + 8}
                  y={auDessus ? cy - 12 : cy + 22}
                  textAnchor={seul ? "middle" : "end"}
                  className="chiffre fill-foreground text-[15px] font-semibold"
                  stroke="var(--background)"
                  strokeWidth={4}
                  paintOrder="stroke"
                >
                  {formatValeur(dernier.valeur, unite)}
                </text>
              </g>
            )
          }}
        />
      </LineChart>
    </ChartContainer>
  )
}
