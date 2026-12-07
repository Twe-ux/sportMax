import type { ReactNode } from "react"

export function EnTete({ titre, surtitre }: { titre: string; surtitre?: ReactNode }) {
  return (
    <header className="flex flex-col gap-0.5">
      {surtitre ? (
        <span className="text-sm text-muted-foreground">{surtitre}</span>
      ) : null}
      <h1 className="titre-page">{titre}</h1>
    </header>
  )
}
