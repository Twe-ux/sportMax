# Suivi forme

Application web personnelle, installable sur iPhone (PWA), pour suivre une remise en forme :
mesures corporelles, séances de musculation, calories et protéines. Claude estime un repas décrit
en une phrase, propose des idées de repas à partir des placards et prépare un plan de repas avec
sa liste de courses.

Mono-utilisateur, en français, pensée pour un écran de 390 px.

## Pile technique

- Next.js 16 (App Router, Cache Components), React 19, TypeScript strict
- Tailwind CSS 4, composants shadcn/ui adaptés à la maquette, Recharts pour la courbe
- Supabase : Postgres, Auth par lien email, RLS sur toutes les tables
- API Claude (`@anthropic-ai/sdk`), appelée uniquement côté serveur
- pnpm, Node 22, Vitest

## Démarrer en local

```bash
pnpm install
```

```bash
cp .env.example .env.local
```

Renseigner `.env.local` (jamais commité), puis :

```bash
pnpm dev
```

| Variable | Rôle | Exposée au navigateur |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL du projet Supabase | oui |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clé publique Supabase (`sb_publishable_…`) | oui |
| `NEXT_PUBLIC_SITE_URL` | URL du site, pour le lien de connexion | oui |
| `ALLOWED_EMAIL` | Seule adresse autorisée à se connecter | non |
| `ANTHROPIC_API_KEY` | Clé API Claude, dédiée à cette app | non, jamais |
| `ANTHROPIC_MODEL` | Modèle Claude (défaut : `claude-haiku-5-5`) | non |

## Mettre en place Supabase

1. Créer un projet Supabase **dédié** à cette app.
2. Appliquer les migrations de `supabase/migrations/`, dans l'ordre des noms de fichiers
   (`20261207120000_schema_initial.sql`, puis `20261209120000_aliments_exclus.sql`), soit avec la
   CLI (`supabase link` puis `supabase db push`), soit en collant chaque fichier dans l'éditeur
   SQL. Sur un projet déjà installé, seule la migration `aliments_exclus` est à lancer ; tant
   qu'elle ne l'est pas, l'app fonctionne sans la liste des aliments exclus.
3. Authentication > Sign In / Providers : garder Email activé et **désactiver les inscriptions**
   (« Allow new users to sign up »).
4. Authentication > Users : créer à la main l'utilisateur dont l'adresse est `ALLOWED_EMAIL`
   (l'app n'en crée jamais : `shouldCreateUser: false`).
5. Authentication > URL Configuration : « Site URL » = l'URL de production ; ajouter
   `https://<domaine>/auth/confirm` et `http://localhost:3000/auth/confirm` aux « Redirect URLs ».
6. Authentication > Emails > modèle « Magic Link » : le lien doit passer par la route de l'app, et
   l'email doit aussi afficher le code à usage unique :

   ```html
   <h2>Connexion à Suivi forme</h2>
   <p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">Ouvrir Suivi forme</a></p>
   <p>Ou saisis ce code dans l'app : <strong>{{ .Token }}</strong></p>
   ```

7. Session longue durée : ne pas activer « Time-box user sessions » ni « Inactivity timeout »
   (Authentication > Sessions). La session se renouvelle alors toute seule.

À la première connexion, l'app crée la ligne `reglages` (cibles et objectifs par défaut) et la
mesure initiale du 7 décembre 2026 (73,4 kg). Les cibles et objectifs se modifient ensuite dans
l'app : bouton du profil en haut à droite, puis « Mes objectifs ». La déconnexion et l'aide à
l'installation sur iPhone sont dans ce même menu.

### Pourquoi un code en plus du lien

Sur iPhone, un lien reçu par email s'ouvre dans Safari, qui ne partage pas ses cookies avec l'app
installée sur l'écran d'accueil. Le lien connecte donc Safari, pas l'app. Dans l'app installée,
demander le lien puis saisir le code reçu dans le champ prévu : la session s'ouvre dans l'app.
En local, `{{ .SiteURL }}` pointe vers la production : utiliser aussi le code.

### Types et tests de la base

```bash
pnpm db:types
```

régénère `lib/database.types.ts` depuis le projet lié (CLI Supabase).

```bash
pnpm db:test
```

lance les tests pgTAP de `supabase/tests/rls.test.sql` (base locale de la CLI, Docker requis) :
contraintes, valeurs par défaut, et surtout la RLS, vérifiée par des requêtes faites avec un
autre utilisateur et sans session.

## Claude

Créer une clé API **dédiée** dans la Console Claude et la mettre dans `ANTHROPIC_API_KEY`.
La clé n'est lue que dans `lib/claude.ts` (module `server-only`).

| Route | Rôle |
|---|---|
| `POST /api/repas/estimer` | Estime calories et macros d'un repas décrit en une phrase |
| `POST /api/repas/idee` | Trois idées de repas selon le reste du jour et l'inventaire |
| `POST /api/inventaire/analyser` | Découpe une phrase en produits, avec emplacement proposé |
| `POST /api/repas/plan` | Recettes d'un plan de 3, 5 ou 7 jours dont le serveur choisit les plats, et liste de courses (60 s max) |
| `POST /api/repas/plan/remplacer` | Remplace un repas du plan (« Proposer autre chose ») |

Règles communes (`lib/route-claude.ts`) : session vérifiée (401), entrée validée avec zod (400),
60 appels par jour au plus, comptés dans `appels_claude` (429), sortie structurée revalidée,
délai de 20 s (504), réponses jamais mises en cache. En cas d'échec, l'écran propose la saisie
à la main. La liste de courses est recalculée par le serveur (`lib/courses.ts`) : le modèle ne
fournit que le rayon de chaque ingrédient.

Variété du plan : laissé libre, le modèle propose le même plat d'un jour à l'autre. Le choix
des plats revient donc au serveur (`lib/carte.ts`) : il tire dans une liste de 28 fiches
(protéine, accompagnement, préparation) un plat différent pour chaque déjeuner et chaque dîner,
plus des petits-déjeuners et collations en rotation. Claude écrit seulement la recette de
chaque fiche (ingrédients, rayon, étapes), en plusieurs demandes parallèles ; les recettes
manquantes sont redemandées. Le plan suivant reprend la liste là où le précédent s'est arrêté,
si bien que deux plans de 7 jours à la suite n'ont aucun plat en commun. Les idées de repas et
« Proposer autre chose » partent aussi de fiches tirées au hasard. Pour changer les plats
proposés, modifier `FICHES_PLATS`.

Allergies et aliments exclus : le bouton « Allergies et aliments exclus » (écran Repas, sous les
idées de repas et sous le plan) enregistre ce qui ne doit jamais entrer dans une recette, pour
toujours ou jusqu'à une date (table `aliments_exclus`). Le serveur s'en sert à trois niveaux
(`lib/exclusions.ts`) : les fiches qui contiennent un aliment exclu ne sont pas tirées (seul le
féculent change quand l'accompagnement est seul concerné), la liste est citée à Claude dans
chaque demande, et une recette reçue qui en contient un malgré tout est écartée puis redemandée.
Une famille écarte ses aliments (« poisson » : saumon, thon… ; « gluten » : pain, pâtes…) ; les
familles sont décrites dans `FAMILLES`. Un repas déjà au plan qui contient un aliment exclu est
signalé à l'écran. Ce filtrage porte sur les noms d'ingrédients : il ne remplace pas la lecture
des étiquettes en cas d'allergie.

## Scripts

| Commande | Effet |
|---|---|
| `pnpm dev` | Serveur de développement |
| `pnpm build` / `pnpm start` | Build de production et démarrage |
| `pnpm lint` | ESLint, zéro avertissement toléré |
| `pnpm typecheck` | TypeScript |
| `pnpm test` | Tests unitaires (calculs, dates, formats, liste de courses) |
| `pnpm db:types` | Types de la base générés depuis Supabase |
| `pnpm db:test` | Tests pgTAP (schéma et RLS) |

## Mise en ligne (Vercel)

1. Pousser le dépôt sur GitHub, sous le compte Twe-ux. Les commits doivent porter l'adresse du
   compte Twe-ux, sinon Vercel bloque le déploiement.
2. Importer le projet dans Vercel (Node 22, pnpm détecté automatiquement).
3. Renseigner les six variables d'environnement ; `NEXT_PUBLIC_SITE_URL` = l'URL de production.
4. Dans Supabase, mettre la même URL en « Site URL » et ajouter `…/auth/confirm` aux
   « Redirect URLs ».
5. Sur l'iPhone : ouvrir le site dans Safari, Partager, « Sur l'écran d'accueil », puis se
   connecter dans l'app installée avec le code reçu par email.

## Organisation du code

```
app/(app)/            écrans avec barre d'onglets : accueil, mesures, séances, repas
app/connexion/        écran de connexion (lien email ou code)
app/auth/confirm/     arrivée du lien email
app/hors-ligne/       page affichée sans réseau
app/actions/          Server Actions (écritures, avec revalidation)
app/api/              routes Claude
components/           composants par écran, components/ui = shadcn/ui adaptés
lib/                  calculs, dates (Europe/Paris), formats, schémas zod, accès Supabase, Claude
proxy.ts              protection des routes : session vérifiée + adresse autorisée
public/sw.js          service worker (page hors ligne et ressources statiques uniquement)
supabase/             migrations SQL et tests pgTAP
tests/                tests unitaires
```

Principes :

- Lectures dans des Server Components (derrière `<Suspense>`), écritures par Server Actions.
- « Aujourd'hui » est toujours calculé en Europe/Paris (`lib/dates.ts`).
- Le programme d'entraînement est statique (`lib/programme.ts`) : exercices, séries et consignes
  d'exécution. Chaque exercice a une animation en traits (`lib/animations.ts`) : deux poses,
  entre lesquelles coudes et genoux sont recalculés. Pour ajouter un exercice, lui donner un `id`
  dans le programme et une entrée du même `id` dans `ANIMATIONS` (un test vérifie l'accord).
- Une charge est enregistrée quand elle change, à la fin de la séance. L'écran Séances affiche
  son évolution pour l'exercice sélectionné.
- Thème sombre unique, défini dans `app/globals.css`. Une couleur par domaine : `--mesures`
  (bleu), `--seances` (vert citron), `--nutrition` (corail). Peu de cartes : les sections sont
  posées sur le fond et séparées par un filet (`components/section.tsx`, `Card plate`).
- Le service worker ne met en cache ni page de l'app, ni réponse `/api` : seulement la page hors
  ligne et les fichiers statiques. Hors ligne, un bandeau s'affiche et les boutons
  d'enregistrement sont désactivés ; la saisie en cours reste à l'écran.
