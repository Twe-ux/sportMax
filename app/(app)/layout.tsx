import { BarreOnglets } from "@/components/barre-onglets"

// Colonne centrée de 480 px au maximum, barre d'onglets fixe en bas.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col">
      <main className="flex flex-1 flex-col gap-3 px-5 pt-[max(24px,env(safe-area-inset-top))] pb-[calc(var(--tabbar-height)+env(safe-area-inset-bottom)+16px)]">
        {children}
      </main>
      <BarreOnglets />
    </div>
  )
}
