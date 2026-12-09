import type { Metadata, Viewport } from "next"
import { Barlow, Barlow_Condensed } from "next/font/google"
import { BandeauHorsLigne } from "@/components/bandeau-hors-ligne"
import { EnregistrementServiceWorker } from "@/components/service-worker"
import { Toaster } from "@/components/ui/sonner"
import "./globals.css"

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
})

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
})

export const metadata: Metadata = {
  title: { default: "Suivi forme", template: "%s · Suivi forme" },
  description: "Poids, tour de taille, séances et protéines, au même endroit.",
  applicationName: "Suivi forme",
  appleWebApp: {
    capable: true,
    title: "Suivi forme",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0e141b",
  colorScheme: "dark",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${barlow.variable} ${barlowCondensed.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <BandeauHorsLigne />
        {children}
        <Toaster />
        <EnregistrementServiceWorker />
      </body>
    </html>
  )
}
