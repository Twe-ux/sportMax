"use client";

import { useOptimistic, useState, useTransition, type FormEvent } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import {
  ajouterArticles,
  cocherArticle,
  rangerAchats,
  supprimerArticle,
} from "@/app/actions/courses";
import { useHorsLigne } from "@/components/hors-ligne";
import { Button } from "@/components/ui/button";
import { Etiquette } from "@/components/section";
import { Card, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { RAYONS, type Article, type Rayon } from "@/lib/types";
import { cn } from "@/lib/utils";

const LIBELLES: Record<Rayon, string> = {
  "fruits et légumes": "Fruits et légumes",
  frais: "Frais",
  épicerie: "Épicerie",
  surgelés: "Surgelés",
  autre: "Autre",
};

function parRayon(
  articles: readonly Article[],
): { rayon: Rayon; articles: Article[] }[] {
  return RAYONS.map((rayon) => ({
    rayon,
    articles: articles.filter(
      (article) => (article.rayon ?? "autre") === rayon,
    ),
  })).filter((groupe) => groupe.articles.length > 0);
}

/** Texte à coller ailleurs : ce qu'il reste à acheter, par rayon. */
function enTexte(articles: readonly Article[]): string {
  return parRayon(articles.filter((article) => !article.achete))
    .map(
      (groupe) =>
        `${LIBELLES[groupe.rayon]}\n` +
        groupe.articles
          .map((a) => `- ${a.nom}${a.quantite ? ` (${a.quantite})` : ""}`)
          .join("\n"),
    )
    .join("\n\n");
}

export function ListeCourses({ articles }: { articles: Article[] }) {
  const [affiches, cocher] = useOptimistic(
    articles,
    (actuels, { id, achete }: { id: string; achete: boolean }) =>
      actuels.map((article) =>
        article.id === id ? { ...article, achete } : article,
      ),
  );
  const [nom, setNom] = useState("");
  const [quantite, setQuantite] = useState("");
  const [rayon, setRayon] = useState<Rayon>("autre");
  const [enCours, demarrer] = useTransition();
  const horsLigne = useHorsLigne();

  const achetes = affiches.filter((article) => article.achete).length;
  const restants = affiches.length - achetes;

  function basculer(article: Article) {
    const achete = !article.achete;
    demarrer(async () => {
      cocher({ id: article.id, achete });
      const resultat = await cocherArticle(article.id, achete);
      if (!resultat.ok) toast.error(resultat.erreur);
    });
  }

  function ajouter(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    if (nom.trim() === "") {
      toast.error("Écris le nom de l'article.");
      return;
    }
    demarrer(async () => {
      const resultat = await ajouterArticles([
        { nom: nom.trim(), quantite: quantite.trim() || null, rayon },
      ]);
      if (!resultat.ok) {
        toast.error(resultat.erreur);
        return;
      }
      if (resultat.data.ajoutes === 0) toast.info("Déjà sur la liste");
      setNom("");
      setQuantite("");
    });
  }

  function retirer(article: Article) {
    demarrer(async () => {
      const resultat = await supprimerArticle(article.id);
      if (!resultat.ok) toast.error(resultat.erreur);
    });
  }

  function ranger() {
    demarrer(async () => {
      const resultat = await rangerAchats();
      if (!resultat.ok) {
        toast.error(resultat.erreur);
        return;
      }
      const n = resultat.data.ranges;
      toast.success(
        n === 1
          ? "1 achat rangé dans les placards"
          : `${n} achats rangés dans les placards`,
      );
    });
  }

  async function copier() {
    try {
      await navigator.clipboard.writeText(enTexte(affiches));
      toast.success("Liste copiée");
    } catch {
      toast.error("Copie impossible sur cet appareil.");
    }
  }

  return (
    <Card plate>
      <CardHeader>
        <Etiquette titre domaine="nutrition">
          Liste de courses
        </Etiquette>
        {affiches.length > 0 ? (
          <span
            className="chiffre text-[22px] font-semibold"
            aria-label={`${achetes} articles achetés sur ${affiches.length}`}
          >
            {achetes} / {affiches.length}
          </span>
        ) : null}
      </CardHeader>

      {affiches.length === 0 ? (
        <p className="text-[15px] text-muted-foreground">
          La liste est vide. Prépare un plan, ou ajoute un article ci-dessous.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {parRayon(affiches).map((groupe) => (
            <section key={groupe.rayon} aria-label={LIBELLES[groupe.rayon]}>
              <h3 className="etiquette border-b border-border pb-1.5">
                {LIBELLES[groupe.rayon]}
              </h3>
              <ul className="flex flex-col divide-y divide-border">
                {groupe.articles.map((article) => (
                  <li
                    key={article.id}
                    className="flex min-h-[52px] items-center gap-1"
                  >
                    <label className="flex min-h-[52px] min-w-0 flex-1 cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        className="size-6 shrink-0 accent-primary"
                        checked={article.achete}
                        disabled={horsLigne}
                        onChange={() => basculer(article)}
                      />
                      <span
                        className={cn(
                          "min-w-0 flex-1 text-base leading-tight break-words",
                          article.achete &&
                            "text-muted-foreground line-through",
                        )}
                      >
                        {article.nom}
                      </span>
                      {article.quantite ? (
                        <span className="chiffre shrink-0 text-[17px] font-semibold text-muted-foreground">
                          {article.quantite}
                        </span>
                      ) : null}
                    </label>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="-mr-2 shrink-0"
                      disabled={enCours || horsLigne}
                      aria-label={`Retirer ${article.nom} de la liste`}
                      onClick={() => retirer(article)}
                    >
                      <X aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <form
        onSubmit={ajouter}
        className="flex flex-col gap-2 border-t border-border pt-3"
      >
        <span className="etiquette">Ajouter un article</span>
        <Input
          value={nom}
          onChange={(e) => setNom(e.target.value)}
          placeholder="Article"
          aria-label="Nom de l'article"
          maxLength={80}
        />
        <div className="grid grid-cols-2 gap-2">
          <Input
            value={quantite}
            onChange={(e) => setQuantite(e.target.value)}
            placeholder="Quantité"
            aria-label="Quantité de l'article"
            maxLength={40}
          />
          <select
            value={rayon}
            onChange={(e) => setRayon(e.target.value as Rayon)}
            aria-label="Rayon de l'article"
            className="min-h-11 w-full min-w-0 rounded-full border border-transparent bg-muted px-4 text-base text-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30"
          >
            {RAYONS.map((r) => (
              <option key={r} value={r}>
                {LIBELLES[r]}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="accent" disabled={enCours || horsLigne}>
          Ajouter à la liste
        </Button>
      </form>

      <div className="flex flex-col gap-2 border-t border-border pt-3">
        <Button
          size="md"
          disabled={achetes === 0 || enCours || horsLigne}
          onClick={ranger}
        >
          {achetes === 0
            ? "Ranger les achats"
            : achetes === 1
              ? "Ranger l'achat coché"
              : `Ranger les ${achetes} achats cochés`}
        </Button>
        <Button variant="outline" disabled={restants === 0} onClick={copier}>
          Copier la liste
        </Button>
      </div>
    </Card>
  );
}
