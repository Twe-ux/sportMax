"use client"

import { useMemo } from "react"
import { useMouvementReduit } from "@/components/mouvement-reduit"
import { ANIMATIONS, SOL, boucle, image, type Image, type Pt } from "@/lib/animations"

const DUREE = "2.8s"

const points = (ligne: readonly Pt[]) =>
  ligne.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")

/** Attribut animé d'une image à l'autre, en boucle. */
function Anime({ attribut, valeurs }: { attribut: string; valeurs: string[] }) {
  return (
    <animate
      attributeName={attribut}
      values={valeurs.join(";")}
      dur={DUREE}
      repeatCount="indefinite"
    />
  )
}

/** Une pose du bonhomme. Avec `images`, elle s'anime d'une image à l'autre. */
function Pose({ pose, images }: { pose: Image; images?: Image[] }) {
  return (
    <>
      {pose.corps.map((ligne, i) => (
        <polyline key={i} points={points(ligne)}>
          {images ? (
            <Anime attribut="points" valeurs={images.map((im) => points(im.corps[i]))} />
          ) : null}
        </polyline>
      ))}
      <circle cx={pose.tete[0]} cy={pose.tete[1]} r="6.5">
        {images ? (
          <>
            <Anime attribut="cx" valeurs={images.map((im) => im.tete[0].toFixed(1))} />
            <Anime attribut="cy" valeurs={images.map((im) => im.tete[1].toFixed(1))} />
          </>
        ) : null}
      </circle>
      {pose.materiel.map((objet, i) => {
        if ("centre" in objet) {
          const centres = images?.map((im) => {
            const suivant = im.materiel[i]
            return "centre" in suivant ? suivant.centre : objet.centre
          })
          return (
            <circle
              key={i}
              cx={objet.centre[0]}
              cy={objet.centre[1]}
              r={objet.r}
              stroke="var(--seances)"
              strokeWidth={objet.type === "disque" ? 4 : 0}
              fill={objet.type === "poids" ? "var(--seances)" : "none"}
            >
              {centres ? (
                <>
                  <Anime attribut="cx" valeurs={centres.map((c) => c[0].toFixed(1))} />
                  <Anime attribut="cy" valeurs={centres.map((c) => c[1].toFixed(1))} />
                </>
              ) : null}
            </circle>
          )
        }
        const lignes = images?.map((im) => {
          const suivant = im.materiel[i]
          return "points" in suivant ? suivant.points : objet.points
        })
        return (
          <polyline
            key={i}
            points={points(objet.points)}
            stroke="var(--seances)"
            strokeWidth={objet.type === "cable" ? 1.5 : 4}
          >
            {lignes ? <Anime attribut="points" valeurs={lignes.map(points)} /> : null}
          </polyline>
        )
      })}
    </>
  )
}

/**
 * Bonhomme en traits qui montre le mouvement d'un exercice, en boucle. Si la
 * personne a demandé moins d'animations, les deux positions extrêmes sont
 * dessinées l'une sur l'autre, sans mouvement.
 */
export function FigureExercice({
  id,
  nom,
  taille = 112,
}: {
  id: string
  nom: string
  taille?: number
}) {
  const animation = ANIMATIONS[id]
  const reduit = useMouvementReduit()
  const images = useMemo(() => (animation ? boucle(animation) : []), [animation])
  if (!animation) return null

  return (
    <svg
      role="img"
      aria-label={`Animation du mouvement : ${nom}`}
      width={taille}
      height={taille}
      viewBox="0 0 120 120"
      fill="none"
      stroke="currentColor"
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g stroke="var(--muted-foreground)" strokeOpacity="0.45">
        {animation.sol === false ? null : (
          <line x1="8" y1={SOL + 3} x2="112" y2={SOL + 3} strokeWidth="2" />
        )}
        {(animation.decor ?? []).map((ligne, i) => (
          <polyline key={i} points={points(ligne)} strokeWidth="3" />
        ))}
      </g>
      {reduit ? (
        <>
          <g opacity="0.3">
            <Pose pose={image(animation, 1)} />
          </g>
          <Pose pose={image(animation, 0)} />
        </>
      ) : (
        <Pose pose={images[0]} images={images} />
      )}
    </svg>
  )
}
