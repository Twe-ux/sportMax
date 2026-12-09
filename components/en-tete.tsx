import type { ReactNode } from "react"

// La marge de droite laisse la place au bouton du profil, posé par la mise en page.
export function EnTete({ titre, surtitre }: { titre: string; surtitre?: ReactNode }) {
  return (
    <header className="flex min-h-11 flex-col gap-0.5 pr-14">
      {surtitre ? (
        <span className="text-sm text-muted-foreground">{surtitre}</span>
      ) : null}
      <h1 className="titre-page">{titre}</h1>
    </header>
  )
}
