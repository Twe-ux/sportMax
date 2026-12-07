import { describe, expect, it } from "vitest"
import {
  cumulerQuantites,
  deduireCourses,
  emplacementPourRayon,
  memeProduit,
  normaliserNom,
  trouverProduit,
} from "@/lib/courses"

describe("rapprochement des noms de produits", () => {
  it("ignore la casse, les accents et le pluriel", () => {
    expect(normaliserNom("Blancs de Poulet")).toBe("blanc de poulet")
    expect(normaliserNom("Œufs")).toBe("oeuf")
    expect(memeProduit("œuf", "Oeufs")).toBe(true)
    expect(memeProduit("Courgettes", "courgette")).toBe(true)
  })

  it("accepte un nom plus précis que l'autre", () => {
    expect(memeProduit("riz", "riz basmati")).toBe(true)
    expect(memeProduit("blanc de poulet", "poulet")).toBe(true)
  })

  it("ne confond pas des produits différents", () => {
    expect(memeProduit("pomme", "pommes de terre")).toBe(false)
    expect(memeProduit("lait", "lait de coco")).toBe(false)
    expect(memeProduit("haricots verts", "haricots rouges")).toBe(false)
    expect(memeProduit("riz", "ris de veau")).toBe(false)
    expect(memeProduit("", "riz")).toBe(false)
  })

  it("préfère la correspondance exacte", () => {
    const inventaire = [{ nom: "riz basmati" }, { nom: "riz" }]
    expect(trouverProduit("Riz", inventaire)).toEqual({ nom: "riz" })
    expect(trouverProduit("quinoa", inventaire)).toBeUndefined()
  })
})

describe("cumul des quantités", () => {
  it("additionne une même unité", () => {
    expect(cumulerQuantites(["150 g", "200 g"])).toBe("350 g")
    expect(cumulerQuantites(["2", "3"])).toBe("5")
  })

  it("convertit grammes et kilos, centilitres et litres", () => {
    expect(cumulerQuantites(["750 g", "500 g"])).toBe("1,25 kg")
    expect(cumulerQuantites(["50 cl", "1 l"])).toBe("1,5 l")
  })

  it("garde côte à côte ce qui ne s'additionne pas", () => {
    expect(cumulerQuantites(["1 boîte", "200 g"])).toBe("1 boîte + 200 g")
    expect(cumulerQuantites(["une poignée", "une poignée"])).toBe("une poignée")
  })
})

describe("liste de courses déduite du plan", () => {
  const ingredients = [
    { nom: "blanc de poulet", quantite: "150 g" },
    { nom: "riz", quantite: "80 g" },
    { nom: "brocoli", quantite: "200 g" },
    { nom: "Brocolis", quantite: "200 g" },
    { nom: "skyr", quantite: "250 g" },
    { nom: "sel", quantite: "1 pincée" },
  ]
  const enStock = [{ nom: "blanc de poulet" }, { nom: "riz basmati" }]

  it("ne contient aucun produit en stock", () => {
    const noms = deduireCourses(ingredients, enStock).map((a) => a.nom)
    expect(noms).toEqual(["brocoli", "skyr"])
  })

  it("cumule les quantités et reprend le rayon proposé par le modèle", () => {
    const articles = deduireCourses(ingredients, enStock, [
      { nom: "brocoli", quantite: "1", rayon: "fruits et légumes" },
      { nom: "riz", quantite: "500 g", rayon: "épicerie" },
    ])
    expect(articles).toEqual([
      { nom: "brocoli", quantite: "400 g", rayon: "fruits et légumes" },
      { nom: "skyr", quantite: "250 g", rayon: "autre" },
    ])
  })

  it("ajoute ce que le modèle a oublié et écarte ce qu'il a ajouté à tort", () => {
    const articles = deduireCourses(
      [{ nom: "banane", quantite: "1" }],
      [],
      [{ nom: "chocolat", quantite: "1 tablette", rayon: "épicerie" }]
    )
    expect(articles).toEqual([{ nom: "banane", quantite: "1", rayon: "autre" }])
  })
})

describe("rangement des achats", () => {
  it("propose un emplacement selon le rayon", () => {
    expect(emplacementPourRayon("frais")).toBe("frigo")
    expect(emplacementPourRayon("fruits et légumes")).toBe("frigo")
    expect(emplacementPourRayon("surgelés")).toBe("congelateur")
    expect(emplacementPourRayon("épicerie")).toBe("placard")
    expect(emplacementPourRayon("autre")).toBe("placard")
    expect(emplacementPourRayon(null)).toBe("placard")
  })
})
