// Service worker de Suivi forme.
//
// Volontairement minimal :
// - met en cache la page hors ligne et les ressources statiques (fichiers
//   versionnés de /_next/static, icônes) ;
// - ne met JAMAIS en cache une page de l'app, une réponse /api ou /auth :
//   tout ce qui dépend de la session va toujours au réseau ;
// - sans réseau, une navigation affiche la page hors ligne.

const VERSION = "v1"
const CACHE = `suivi-forme-${VERSION}`
const PAGE_HORS_LIGNE = "/hors-ligne"
const PRECACHE = ["/icons/icon-192.png", "/icons/icon-512.png"]

async function installer() {
  const cache = await caches.open(CACHE)
  // La page hors ligne et tout ce dont elle a besoin pour s'afficher
  // (feuilles de style, scripts, polices), lus dans son HTML.
  const reponse = await fetch(PAGE_HORS_LIGNE, { cache: "reload", credentials: "omit" })
  if (!reponse.ok) throw new Error("Page hors ligne indisponible")
  const html = await reponse.clone().text()
  await cache.put(PAGE_HORS_LIGNE, reponse)
  const ressources = new Set(PRECACHE)
  for (const trouve of html.matchAll(/["'(]((?:\/_next\/static\/)[^"')\s\\]+)/g)) {
    ressources.add(trouve[1])
  }
  await Promise.allSettled([...ressources].map((url) => cache.add(url)))
}

self.addEventListener("install", (evenement) => {
  evenement.waitUntil(installer().then(() => self.skipWaiting()))
})

self.addEventListener("activate", (evenement) => {
  evenement.waitUntil(
    caches
      .keys()
      .then((cles) =>
        Promise.all(
          cles
            .filter((cle) => cle.startsWith("suivi-forme-") && cle !== CACHE)
            .map((cle) => caches.delete(cle))
        )
      )
      .then(() => self.clients.claim())
  )
})

function estStatique(url) {
  return url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")
}

async function cacheDAbord(requete) {
  const cache = await caches.open(CACHE)
  const enCache = await cache.match(requete)
  if (enCache) return enCache
  const reponse = await fetch(requete)
  if (reponse.ok && reponse.type === "basic") cache.put(requete, reponse.clone())
  return reponse
}

self.addEventListener("fetch", (evenement) => {
  const requete = evenement.request
  if (requete.method !== "GET") return
  const url = new URL(requete.url)
  if (url.origin !== self.location.origin) return

  // Données et session : toujours le réseau, jamais le cache.
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return

  if (estStatique(url)) {
    evenement.respondWith(cacheDAbord(requete))
    return
  }

  // Pages : réseau uniquement (rien n'est mis en cache), page hors ligne en secours.
  if (requete.mode === "navigate") {
    evenement.respondWith(
      fetch(requete).catch(async () => {
        const secours = await caches.match(PAGE_HORS_LIGNE)
        return secours ?? Response.error()
      })
    )
  }
})
