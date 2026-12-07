"use server"

import { revalidatePath } from "next/cache"
import { SAISIE_INVALIDE, SESSION_EXPIREE, echec, sessionAction } from "@/lib/action"
import { emplacementPourRayon, normaliserNom } from "@/lib/courses"
import { schemaArticles, schemaId } from "@/lib/schemas"
import type { Rayon, Resultat } from "@/lib/types"

function rafraichir() {
  revalidatePath("/repas")
  revalidatePath("/repas/placards")
  revalidatePath("/repas/courses")
}

export interface SaisieArticle {
  nom: string
  quantite: string | null
  rayon: Rayon | null
}

/**
 * Ajoute des articles à la liste (ajout manuel, ou « ce qui manque » d'une
 * idée de repas). Un article déjà sur la liste et pas encore acheté n'est pas
 * doublé. Renvoie le nombre d'articles réellement ajoutés.
 */
export async function ajouterArticles(
  saisie: SaisieArticle[]
): Promise<Resultat<{ ajoutes: number }>> {
  const articles = schemaArticles.safeParse(saisie)
  if (!articles.success) return SAISIE_INVALIDE
  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE
  const { supabase, userId } = session

  const { data: liste, error } = await supabase.from("courses").select("nom").eq("achete", false)
  if (error) return echec("Lecture des courses", error)
  const presents = new Set(liste.map((a) => normaliserNom(a.nom)))

  const nouveaux = articles.data.filter((article) => {
    const cle = normaliserNom(article.nom)
    if (presents.has(cle)) return false
    presents.add(cle)
    return true
  })
  if (nouveaux.length > 0) {
    const insertion = await supabase
      .from("courses")
      .insert(nouveaux.map((a) => ({ ...a, user_id: userId, source: "manuel" })))
    if (insertion.error) return echec("Ajout aux courses", insertion.error)
  }

  rafraichir()
  return { ok: true, data: { ajoutes: nouveaux.length } }
}

/** Coche ou décoche un article : coché veut dire acheté. */
export async function cocherArticle(id: string, achete: boolean): Promise<Resultat> {
  const identifiant = schemaId.safeParse(id)
  if (!identifiant.success || typeof achete !== "boolean") return SAISIE_INVALIDE
  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE

  const { error } = await session.supabase
    .from("courses")
    .update({ achete })
    .eq("id", identifiant.data)
  if (error) return echec("Mise à jour de l'article", error)

  rafraichir()
  return { ok: true }
}

export async function supprimerArticle(id: string): Promise<Resultat> {
  const identifiant = schemaId.safeParse(id)
  if (!identifiant.success) return SAISIE_INVALIDE
  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE

  const { error } = await session.supabase.from("courses").delete().eq("id", identifiant.data)
  if (error) return echec("Suppression de l'article", error)

  rafraichir()
  return { ok: true }
}

/**
 * « Ranger les achats » : les articles cochés entrent dans l'inventaire, à
 * l'emplacement proposé selon leur rayon, puis quittent la liste.
 */
export async function rangerAchats(): Promise<Resultat<{ ranges: number }>> {
  const session = await sessionAction()
  if (!session) return SESSION_EXPIREE
  const { supabase } = session

  const { data: achetes, error } = await supabase
    .from("courses")
    .select("id, nom, quantite, rayon")
    .eq("achete", true)
  if (error) return echec("Lecture des achats", error)
  if (achetes.length === 0) return { ok: true, data: { ranges: 0 } }

  const ajout = await supabase.rpc("inventaire_ajouter", {
    produits: achetes.map((article) => ({
      nom: article.nom,
      quantite: article.quantite,
      emplacement: emplacementPourRayon(article.rayon as Rayon | null),
    })),
  })
  if (ajout.error) return echec("Rangement des achats", ajout.error)

  // L'inventaire est à jour : les articles peuvent quitter la liste.
  const retrait = await supabase
    .from("courses")
    .delete()
    .in(
      "id",
      achetes.map((article) => article.id)
    )
  if (retrait.error) return echec("Nettoyage de la liste", retrait.error)

  rafraichir()
  return { ok: true, data: { ranges: achetes.length } }
}
