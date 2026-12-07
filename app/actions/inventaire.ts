"use server"

import { revalidatePath } from "next/cache"
import { SAISIE_INVALIDE, SESSION_EXPIREE, echec, sessionAction } from "@/lib/action"
import { normaliserNom } from "@/lib/courses"
import { schemaId, schemaIds, schemaProduit, schemaProduits } from "@/lib/schemas"
import type { Emplacement, Rayon, Resultat } from "@/lib/types"

function rafraichir() {
  revalidatePath("/repas")
  revalidatePath("/repas/placards")
  revalidatePath("/repas/courses")
}

export interface SaisieProduit {
  nom: string
  quantite: string | null
  emplacement: Emplacement
}

/** Ajoute des produits ; un produit déjà connu, même épuisé, repasse en stock. */
export async function ajouterProduits(saisie: SaisieProduit[]): Promise<Resultat> {
  const produits = schemaProduits.safeParse(saisie)
  if (!produits.success) return SAISIE_INVALIDE
  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE

  const { error } = await session.supabase.rpc("inventaire_ajouter", { produits: produits.data })
  if (error) return echec("Ajout à l'inventaire", error)

  rafraichir()
  return { ok: true }
}

export async function modifierProduit(id: string, saisie: SaisieProduit): Promise<Resultat> {
  const identifiant = schemaId.safeParse(id)
  const produit = schemaProduit.safeParse(saisie)
  if (!identifiant.success || !produit.success) return SAISIE_INVALIDE
  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE

  const { error } = await session.supabase
    .from("inventaire")
    .update(produit.data)
    .eq("id", identifiant.data)
  if (error) {
    if (error.code === "23505") {
      return { ok: false, erreur: "Un autre produit porte déjà ce nom." }
    }
    return echec("Modification du produit", error)
  }

  rafraichir()
  return { ok: true }
}

/** « Épuisé » (`false`) ou remise en stock (`true`) d'un ou plusieurs produits. */
export async function definirStock(ids: string[], enStock: boolean): Promise<Resultat> {
  const identifiants = schemaIds.safeParse(ids)
  if (!identifiants.success) return SAISIE_INVALIDE
  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE

  const { error } = await session.supabase
    .from("inventaire")
    .update({ en_stock: enStock })
    .in("id", identifiants.data)
  if (error) return echec("Mise à jour du stock", error)

  rafraichir()
  return { ok: true }
}

export async function supprimerProduit(id: string): Promise<Resultat> {
  const identifiant = schemaId.safeParse(id)
  if (!identifiant.success) return SAISIE_INVALIDE
  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE

  const { error } = await session.supabase.from("inventaire").delete().eq("id", identifiant.data)
  if (error) return echec("Suppression du produit", error)

  rafraichir()
  return { ok: true }
}

const RAYON_PAR_EMPLACEMENT: Record<string, Rayon> = {
  frigo: "frais",
  congelateur: "surgelés",
  placard: "épicerie",
}

/** « Racheter » : ajoute un produit épuisé à la liste de courses. */
export async function racheterProduit(id: string): Promise<Resultat> {
  const identifiant = schemaId.safeParse(id)
  if (!identifiant.success) return SAISIE_INVALIDE
  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE
  const { supabase, userId } = session

  const { data: produit, error } = await supabase
    .from("inventaire")
    .select("nom, emplacement")
    .eq("id", identifiant.data)
    .maybeSingle()
  if (error) return echec("Lecture du produit", error)
  if (!produit) return { ok: false, erreur: "Produit introuvable." }

  const { data: liste, error: erreurListe } = await supabase
    .from("courses")
    .select("nom")
    .eq("achete", false)
  if (erreurListe) return echec("Lecture des courses", erreurListe)
  const dejaListe = liste.some((a) => normaliserNom(a.nom) === normaliserNom(produit.nom))

  if (!dejaListe) {
    const insertion = await supabase.from("courses").insert({
      user_id: userId,
      nom: produit.nom,
      rayon: RAYON_PAR_EMPLACEMENT[produit.emplacement] ?? "autre",
      source: "rachat",
    })
    if (insertion.error) return echec("Ajout aux courses", insertion.error)
  }

  rafraichir()
  return { ok: true }
}
