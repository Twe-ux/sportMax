"use client"

import { useState, useTransition, type FormEvent } from "react"
import { BanIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { ajouterAlimentExclu, retirerAlimentExclu } from "@/app/actions/exclusions"
import { useHorsLigne } from "@/components/hors-ligne"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { ajouterJours, formatDateCourte } from "@/lib/dates"
import type { AlimentExclu } from "@/lib/types"
import { cn } from "@/lib/utils"

interface Props {
  exclusions: readonly AlimentExclu[]
  aujourdhui: string
  className?: string
}

/**
 * Bouton « Allergies et aliments exclus » et sa feuille : ce que Claude ne
 * doit jamais mettre dans une recette, pour toujours ou jusqu'à une date.
 */
export function AlimentsExclus({ exclusions, aujourdhui, className }: Props) {
  const [ouvert, setOuvert] = useState(false)
  const nombre = exclusions.length

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className={cn("justify-between gap-3 px-4", className)}
        onClick={() => setOuvert(true)}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <BanIcon aria-hidden="true" className="size-[18px] shrink-0 text-nutrition" />
          <span className="truncate">Allergies et aliments exclus</span>
        </span>
        <span className="chiffre shrink-0 text-muted-foreground">
          {nombre === 0 ? "aucun" : nombre}
        </span>
      </Button>

      <Sheet open={ouvert} onOpenChange={setOuvert}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Allergies et aliments exclus</SheetTitle>
            <SheetDescription>
              Claude n&apos;utilise aucun de ces aliments dans tes recettes : plan de repas,
              remplacements et idées.
            </SheetDescription>
          </SheetHeader>
          <Contenu exclusions={exclusions} aujourdhui={aujourdhui} />
        </SheetContent>
      </Sheet>
    </>
  )
}

type Duree = "toujours" | "temporaire"

function Contenu({ exclusions, aujourdhui }: Omit<Props, "className">) {
  const [nom, setNom] = useState("")
  const [allergie, setAllergie] = useState(false)
  const [duree, setDuree] = useState<Duree>("toujours")
  const [jusquAu, setJusquAu] = useState(() => ajouterJours(aujourdhui, 14))
  const [enCours, demarrer] = useTransition()
  const horsLigne = useHorsLigne()

  function ajouter(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    const saisi = nom.trim()
    if (saisi === "") {
      toast.error("Indique un aliment.")
      return
    }
    if (duree === "temporaire" && jusquAu < aujourdhui) {
      toast.error("La date de fin est déjà passée.")
      return
    }
    demarrer(async () => {
      const resultat = await ajouterAlimentExclu({
        nom: saisi,
        allergie,
        jusqu_au: duree === "temporaire" ? jusquAu : null,
      })
      if (resultat.ok) {
        toast.success(`${saisi} : exclu de tes recettes`)
        setNom("")
      } else {
        toast.error(resultat.erreur)
      }
    })
  }

  function retirer(exclusion: AlimentExclu) {
    demarrer(async () => {
      const resultat = await retirerAlimentExclu(exclusion.id)
      if (resultat.ok) toast.success(`${exclusion.nom} : de nouveau autorisé`)
      else toast.error(resultat.erreur)
    })
  }

  return (
    <div className="flex flex-col gap-5 px-5 pb-6">
      {exclusions.length > 0 ? (
        <ul aria-label="Aliments exclus" className="flex flex-col rounded-2xl bg-muted px-4">
          {exclusions.map((exclusion) => (
            <li
              key={exclusion.id}
              className="flex min-h-[58px] items-center justify-between gap-3 border-b border-border py-2 last:border-b-0"
            >
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-[17px] leading-tight font-semibold break-words first-letter:uppercase">
                  {exclusion.nom}
                </span>
                <span className="text-[13px] leading-tight text-muted-foreground">
                  <span
                    className={exclusion.allergie ? "font-semibold text-destructive" : undefined}
                  >
                    {exclusion.allergie ? "Allergie" : "Je n'en mange pas"}
                  </span>
                  {" · "}
                  {exclusion.jusqu_au
                    ? `jusqu'au ${formatDateCourte(exclusion.jusqu_au, true)}`
                    : "toujours"}
                </span>
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="-mr-2 shrink-0"
                disabled={enCours || horsLigne}
                aria-label={`Retirer ${exclusion.nom}`}
                onClick={() => retirer(exclusion)}
              >
                <XIcon aria-hidden="true" className="size-5" />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[15px] text-muted-foreground">
          Aucun aliment exclu pour l&apos;instant.
        </p>
      )}

      <form onSubmit={ajouter} className="flex flex-col gap-3">
        <Label>
          Aliment ou famille d&apos;aliments
          <Input
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            placeholder="arachides, poisson, lactose…"
            maxLength={60}
            autoCapitalize="none"
            enterKeyHint="done"
          />
        </Label>
        <ToggleGroup
          type="single"
          value={allergie ? "allergie" : "gout"}
          onValueChange={(valeur) => {
            if (valeur) setAllergie(valeur === "allergie")
          }}
          aria-label="Raison de l'exclusion"
        >
          <ToggleGroupItem value="gout">Je n&apos;en mange pas</ToggleGroupItem>
          <ToggleGroupItem value="allergie">Allergie</ToggleGroupItem>
        </ToggleGroup>
        <ToggleGroup
          type="single"
          value={duree}
          onValueChange={(valeur) => {
            if (valeur) setDuree(valeur as Duree)
          }}
          aria-label="Durée de l'exclusion"
        >
          <ToggleGroupItem value="toujours">Toujours</ToggleGroupItem>
          <ToggleGroupItem value="temporaire">Temporaire</ToggleGroupItem>
        </ToggleGroup>
        {duree === "temporaire" ? (
          <Label>
            Jusqu&apos;au (inclus)
            <Input
              type="date"
              value={jusquAu}
              min={aujourdhui}
              required
              onChange={(e) => setJusquAu(e.target.value)}
              className="appearance-none"
            />
          </Label>
        ) : null}
        <Button type="submit" size="md" disabled={enCours || horsLigne}>
          {enCours ? "Enregistrement…" : "Exclure cet aliment"}
        </Button>
      </form>

      <p className="text-[13px] leading-snug text-muted-foreground">
        Une famille écarte tous ses aliments : poisson, fruits de mer, viande, lactose, gluten,
        fruits à coque… Refais ton plan de repas après un changement. En cas d&apos;allergie,
        vérifie toujours les étiquettes : l&apos;app écarte les recettes concernées, elle ne
        garantit pas l&apos;absence de traces.
      </p>
    </div>
  )
}
