import type { EmailOtpType } from "@supabase/supabase-js"
import { NextResponse, type NextRequest } from "next/server"
import { createClient } from "@/lib/supabase/server"

const TYPES_ACCEPTES: readonly EmailOtpType[] = ["email", "magiclink", "signup", "invite"]

function estTypeAccepte(type: string | null): type is EmailOtpType {
  return TYPES_ACCEPTES.includes(type as EmailOtpType)
}

// Retour du lien email : échange le jeton contre une session en cookies,
// initialise le compte à la première connexion, puis redirige vers l'accueil.
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const tokenHash = searchParams.get("token_hash")
  const type = searchParams.get("type")
  const code = searchParams.get("code")

  const supabase = await createClient()
  let connecte = false

  if (tokenHash && estTypeAccepte(type)) {
    // Modèle d'email recommandé : /auth/confirm?token_hash=…&type=email
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
    connecte = !error
  } else if (code) {
    // Modèle d'email par défaut de Supabase (flux PKCE, même navigateur).
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    connecte = !error
  }

  const destination = request.nextUrl.clone()
  destination.search = ""

  if (!connecte) {
    destination.pathname = "/connexion"
    destination.searchParams.set("erreur", "lien")
    return NextResponse.redirect(destination)
  }

  await supabase.rpc("initialiser_compte")

  destination.pathname = "/"
  return NextResponse.redirect(destination)
}
