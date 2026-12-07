import { cn } from "@/lib/utils"

// État de chargement : fait partie de la coquille statique de chaque page.
export function Squelette({
  className,
  hauteur,
}: {
  className?: string
  hauteur?: number
}) {
  return (
    <div
      aria-hidden="true"
      style={hauteur ? { height: hauteur } : undefined}
      className={cn("animate-pulse rounded-lg border border-border bg-card", className)}
    />
  )
}

export function SquelettePage({ blocs = [96, 80, 140, 140] }: { blocs?: number[] }) {
  return (
    <div className="flex flex-col gap-3" role="status" aria-label="Chargement">
      {blocs.map((hauteur, i) => (
        <Squelette key={i} className="w-full" hauteur={hauteur} />
      ))}
    </div>
  )
}
