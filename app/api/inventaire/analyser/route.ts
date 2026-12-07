import { demanderAClaude } from "@/lib/claude"
import { SYSTEME_INVENTAIRE, messageInventaire } from "@/lib/prompts"
import { routeClaude } from "@/lib/route-claude"
import { entreeInventaire, sortieInventaire, type ProduitPropose } from "@/lib/schemas"

/**
 * Découpe une phrase en produits, avec un emplacement proposé. Rien n'est
 * enregistré ici : l'utilisateur valide la liste avant l'ajout à l'inventaire.
 */
export const POST = routeClaude({
  type: "inventaire",
  entree: entreeInventaire,
  async traiter({ donnees }): Promise<{ produits: ProduitPropose[] }> {
    const sortie = await demanderAClaude({
      schema: sortieInventaire,
      systeme: SYSTEME_INVENTAIRE,
      message: messageInventaire(donnees.texte),
    })
    const produits = sortie.produits
      .map((produit) => ({
        nom: produit.nom.trim().slice(0, 80),
        quantite: produit.quantite?.trim().slice(0, 40) || null,
        emplacement: produit.emplacement,
      }))
      .filter((produit) => produit.nom !== "")
      .slice(0, 40)
    return { produits }
  },
})
