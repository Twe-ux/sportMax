import { Suspense } from "react"
import { BarreOnglets } from "@/components/barre-onglets"
import { MenuProfil } from "@/components/profil/menu-profil"
import { lireSession } from "@/lib/session"

// Colonne centrée de 480 px au maximum, barre d'onglets fixe en bas, bouton du
// profil en haut à droite de chaque écran (à la hauteur de l'en-tête).
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col">
      <div className="absolute top-[max(24px,calc(env(safe-area-inset-top)+12px))] right-5 z-20">
        <MenuProfil
          email={
            <Suspense fallback={null}>
              <AdresseProfil />
            </Suspense>
          }
        />
      </div>
      <main className="flex flex-1 flex-col gap-4 px-5 pt-[max(24px,calc(env(safe-area-inset-top)+12px))] pb-[calc(var(--tabbar-height)+env(safe-area-inset-bottom)+16px)]">
        {children}
      </main>
      <BarreOnglets />
    </div>
  )
}

async function AdresseProfil() {
  const session = await lireSession()
  return session?.email ?? null
}
