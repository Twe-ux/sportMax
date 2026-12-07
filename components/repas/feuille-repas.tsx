"use client"

import { useState, useTransition, type FormEvent } from "react"
import { toast } from "sonner"
import { enregistrerRepas, supprimerRepas } from "@/app/actions/repas"
import { useHorsLigne } from "@/components/hors-ligne"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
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
import { Textarea } from "@/components/ui/textarea"
import { parseDecimal, versSaisie } from "@/lib/format"
import { MOMENTS, libelleMoment, type Moment, type Repas } from "@/lib/types"

/** Valeurs proposées (idée de repas, repas du plan) : modifiables avant validation. */
export interface Preremplissage {
  description: string
  kcal: number
  proteines_g: number
  glucides_g?: number | null
  lipides_g?: number | null
}

interface Props {
  ouvert: boolean
  onOuvertChange: (ouvert: boolean) => void
  moment: Moment
  /** Repas existant à modifier. */
  repas?: Repas
  prerempli?: Preremplissage
  /** Appelé après un enregistrement réussi d'un nouveau repas. */
  onEnregistre?: () => void
}

export function FeuilleRepas({ ouvert, onOuvertChange, ...props }: Props) {
  return (
    <Sheet open={ouvert} onOpenChange={onOuvertChange}>
      <SheetContent side="bottom">
        {/* Le contenu est démonté à la fermeture : chaque ouverture repart de zéro. */}
        <Formulaire {...props} fermer={() => onOuvertChange(false)} />
      </SheetContent>
    </Sheet>
  )
}

type Champs = { kcal: string; proteines: string; glucides: string; lipides: string }

function champsDepuis(v?: Preremplissage | Repas): Champs {
  return {
    kcal: versSaisie(v?.kcal),
    proteines: versSaisie(v?.proteines_g),
    glucides: versSaisie(v?.glucides_g),
    lipides: versSaisie(v?.lipides_g),
  }
}

/** `undefined` : pas un nombre valide. `null` : champ laissé vide. */
function lire(texte: string, max: number): number | null | undefined {
  if (texte.trim() === "") return null
  const valeur = parseDecimal(texte)
  return valeur === null || valeur < 0 || valeur > max ? undefined : valeur
}

function Formulaire({
  moment: momentInitial,
  repas,
  prerempli,
  onEnregistre,
  fermer,
}: Omit<Props, "ouvert" | "onOuvertChange"> & { fermer: () => void }) {
  const depart = repas ?? prerempli
  const [description, setDescription] = useState(depart?.description ?? "")
  const [moment, setMoment] = useState<Moment>(repas?.moment ?? momentInitial)
  const [champs, setChamps] = useState<Champs>(() => champsDepuis(depart))
  const [valeursVisibles, setValeursVisibles] = useState(Boolean(depart))
  const [source] = useState<"claude" | "manuel">(prerempli ? "claude" : "manuel")
  const [confirmation, setConfirmation] = useState(false)
  const [enCours, demarrer] = useTransition()
  const horsLigne = useHorsLigne()

  const champ = (cle: keyof Champs) => ({
    value: champs[cle],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setChamps((actuels) => ({ ...actuels, [cle]: e.target.value })),
    inputMode: "decimal" as const,
    autoComplete: "off",
  })

  function enregistrer(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault()
    if (description.trim() === "") {
      toast.error("Décris le repas en quelques mots.")
      return
    }
    const kcal = lire(champs.kcal, 10000)
    const proteines_g = lire(champs.proteines, 1000)
    const glucides_g = lire(champs.glucides, 2000)
    const lipides_g = lire(champs.lipides, 1000)
    if (kcal == null || proteines_g == null) {
      toast.error("Les calories et les protéines sont nécessaires. Exemple : 520 et 38")
      return
    }
    if (glucides_g === undefined || lipides_g === undefined) {
      toast.error("Glucides ou lipides : ce n'est pas un nombre.")
      return
    }
    demarrer(async () => {
      const resultat = await enregistrerRepas({
        id: repas?.id,
        moment,
        description: description.trim(),
        kcal,
        proteines_g,
        glucides_g,
        lipides_g,
        source,
      })
      if (resultat.ok) {
        toast.success(repas ? "Repas modifié" : "Repas enregistré")
        fermer()
        if (!repas) onEnregistre?.()
      } else {
        // La feuille reste ouverte avec la saisie : rien n'est perdu.
        toast.error(resultat.erreur)
      }
    })
  }

  function supprimer() {
    if (!repas) return
    demarrer(async () => {
      const resultat = await supprimerRepas(repas.id)
      setConfirmation(false)
      if (resultat.ok) {
        toast.success("Repas supprimé")
        fermer()
      } else {
        toast.error(resultat.erreur)
      }
    })
  }

  return (
    <form onSubmit={enregistrer} className="flex flex-col gap-4 pb-5">
      <SheetHeader>
        <SheetTitle>{repas ? "Modifier le repas" : libelleMoment(moment)}</SheetTitle>
        <SheetDescription>
          {repas
            ? "Corrige la description ou les valeurs, puis enregistre."
            : "Décris le repas, puis vérifie les valeurs. Rien n'est enregistré avant « Enregistrer »."}
        </SheetDescription>
      </SheetHeader>

      <div className="flex flex-col gap-3 px-5">
        <Label>
          Qu&apos;as-tu mangé ?
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="150 g de poulet, riz, courgettes"
            maxLength={500}
            rows={2}
          />
        </Label>

        {valeursVisibles ? (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <Label>
                Calories (kcal)
                <Input {...champ("kcal")} placeholder="520" />
              </Label>
              <Label>
                Protéines (g)
                <Input {...champ("proteines")} placeholder="38" />
              </Label>
              <Label>
                Glucides (g)
                <Input {...champ("glucides")} placeholder="facultatif" />
              </Label>
              <Label>
                Lipides (g)
                <Input {...champ("lipides")} placeholder="facultatif" />
              </Label>
            </div>
            <Label>
              Moment
              <select
                value={moment}
                onChange={(e) => setMoment(e.target.value as Moment)}
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-base text-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30"
              >
                {MOMENTS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </Label>
          </>
        ) : (
          <Button
            type="button"
            variant="link"
            className="self-start px-0"
            onClick={() => setValeursVisibles(true)}
          >
            Saisir les valeurs moi-même
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-2 px-5">
        <Button type="submit" size="md" disabled={!valeursVisibles || enCours || horsLigne}>
          {enCours ? "Enregistrement…" : "Enregistrer"}
        </Button>
        {repas ? (
          <Button
            type="button"
            variant="ghost"
            disabled={enCours || horsLigne}
            onClick={() => setConfirmation(true)}
          >
            Supprimer ce repas
          </Button>
        ) : null}
      </div>

      <AlertDialog open={confirmation} onOpenChange={setConfirmation}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce repas ?</AlertDialogTitle>
            <AlertDialogDescription>
              « {repas?.description} » sera retiré du journal et des totaux du jour.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={enCours}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              variant="ink"
              disabled={enCours}
              onClick={(e) => {
                e.preventDefault()
                supprimer()
              }}
            >
              {enCours ? "Suppression…" : "Supprimer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  )
}
