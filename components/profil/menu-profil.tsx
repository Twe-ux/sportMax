"use client"

import { useState, useTransition, type ReactNode } from "react"
import Link from "next/link"
import { LogOutIcon, SmartphoneIcon, TargetIcon, UserRoundIcon } from "lucide-react"
import { seDeconnecter } from "@/app/actions/auth"
import { useInstallee } from "@/components/installation"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

/**
 * Bouton du profil, en haut à droite de chaque écran : objectifs, aide à
 * l'installation et déconnexion. `email` est fourni par le serveur.
 */
export function MenuProfil({ email }: { email: ReactNode }) {
  const [aideOuverte, setAideOuverte] = useState(false)
  const [deconnexion, demarrer] = useTransition()
  // Tant que le mode n'est pas connu, l'entrée « Installer » reste masquée.
  const installee = useInstallee(true)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Profil"
          className="flex size-11 items-center justify-center rounded-full bg-muted text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-primary data-[state=open]:text-primary-foreground"
        >
          <UserRoundIcon aria-hidden="true" className="size-[22px]" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>
            <span className="titre-carte text-[24px]">Profil</span>
            <span className="min-h-5 truncate text-sm font-normal text-muted-foreground">
              {email}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuItem asChild>
            <Link href="/objectifs">
              <TargetIcon aria-hidden="true" />
              Mes objectifs
            </Link>
          </DropdownMenuItem>
          {installee ? null : (
            <DropdownMenuItem onSelect={() => setAideOuverte(true)}>
              <SmartphoneIcon aria-hidden="true" />
              Installer l&apos;app sur l&apos;iPhone
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            className="text-destructive"
            disabled={deconnexion}
            onSelect={() => demarrer(() => seDeconnecter())}
          >
            <LogOutIcon aria-hidden="true" />
            Se déconnecter
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Sheet open={aideOuverte} onOpenChange={setAideOuverte}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Installer l&apos;app sur l&apos;iPhone</SheetTitle>
            <SheetDescription>
              L&apos;app s&apos;ouvre alors en plein écran, depuis l&apos;écran d&apos;accueil.
            </SheetDescription>
          </SheetHeader>
          <ol className="flex list-decimal flex-col gap-2 px-5 pb-6 pl-10 text-base">
            <li>Ouvre cette page dans Safari.</li>
            <li>Touche le bouton Partager.</li>
            <li>Choisis « Sur l&apos;écran d&apos;accueil », puis « Ajouter ».</li>
            <li>
              Ouvre l&apos;app installée et connecte-toi avec le code reçu par email : le lien du
              mail ouvrirait Safari, pas l&apos;app.
            </li>
          </ol>
        </SheetContent>
      </Sheet>
    </>
  )
}
