import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import type { Database } from "@/lib/database.types"

// Routes accessibles sans session. Tout le reste redirige vers /connexion.
const CHEMINS_PUBLICS = ["/connexion", "/auth", "/hors-ligne"]

function estPublic(chemin: string): boolean {
  return CHEMINS_PUBLICS.some(
    (prefixe) => chemin === prefixe || chemin.startsWith(`${prefixe}/`)
  )
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
          Object.entries(headers).forEach(([key, value]) =>
            supabaseResponse.headers.set(key, value)
          )
        },
      },
    }
  )

  // Ne rien exécuter entre createServerClient et getClaims() : c'est cet appel
  // qui vérifie le jeton et rafraîchit la session quand elle arrive à expiration.
  const { data } = await supabase.auth.getClaims()
  const claims = data?.claims

  // Accès réservé à une seule adresse : sans ALLOWED_EMAIL, personne n'entre.
  const emailAutorise = process.env.ALLOWED_EMAIL?.trim().toLowerCase()
  const emailSession =
    typeof claims?.email === "string" ? claims.email.toLowerCase() : null
  const autorise = Boolean(claims && emailAutorise && emailSession === emailAutorise)

  const chemin = request.nextUrl.pathname

  // Les routes /api répondent elles-mêmes 401 : pas de redirection vers du HTML.
  if (chemin.startsWith("/api/")) {
    return supabaseResponse
  }

  if (!autorise && !estPublic(chemin)) {
    return rediriger(request, supabaseResponse, "/connexion")
  }

  if (autorise && chemin === "/connexion") {
    return rediriger(request, supabaseResponse, "/")
  }

  return supabaseResponse
}

// Une redirection doit emporter les cookies et les en-têtes de cache posés par
// Supabase, sinon le navigateur et le serveur se désynchronisent.
function rediriger(
  request: NextRequest,
  supabaseResponse: NextResponse,
  chemin: string
): NextResponse {
  const url = request.nextUrl.clone()
  url.pathname = chemin
  url.search = ""
  const reponse = NextResponse.redirect(url)
  supabaseResponse.cookies.getAll().forEach((cookie) => reponse.cookies.set(cookie))
  for (const enTete of ["cache-control", "expires", "pragma"]) {
    const valeur = supabaseResponse.headers.get(enTete)
    if (valeur) reponse.headers.set(enTete, valeur)
  }
  return reponse
}
