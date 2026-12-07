-- Suivi forme : schéma initial.
-- Toutes les tables portent user_id (défaut auth.uid()) et created_at, avec une
-- politique RLS unique : lecture et écriture uniquement quand user_id = auth.uid().

-- ---------------------------------------------------------------------------
-- reglages : une ligne par utilisateur
-- ---------------------------------------------------------------------------
create table public.reglages (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  taille_cm int not null default 178,
  cible_poids_min numeric(5,1) not null default 70,
  cible_poids_max numeric(5,1) not null default 72,
  cible_taille_min numeric(5,1) not null default 80,
  cible_taille_max numeric(5,1) not null default 84,
  cible_mg_min numeric(4,1) not null default 12,
  cible_mg_max numeric(4,1) not null default 14,
  objectif_kcal int not null default 2150,
  objectif_proteines_g int not null default 130,
  seances_par_semaine int not null default 3,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- mesures : une ligne par jour, au moins une des trois valeurs renseignée
-- ---------------------------------------------------------------------------
create table public.mesures (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  poids_kg numeric(5,1) check (poids_kg > 0),
  tour_taille_cm numeric(5,1) check (tour_taille_cm > 0),
  masse_grasse_pct numeric(4,1) check (masse_grasse_pct > 0 and masse_grasse_pct < 100),
  created_at timestamptz not null default now(),
  constraint mesures_user_date_unique unique (user_id, date),
  constraint mesures_au_moins_une_valeur
    check (num_nonnulls(poids_kg, tour_taille_cm, masse_grasse_pct) >= 1)
);

-- ---------------------------------------------------------------------------
-- seances : une séance (A, B ou C) par jour
-- ---------------------------------------------------------------------------
create table public.seances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  type text not null check (type in ('A', 'B', 'C')),
  created_at timestamptz not null default now(),
  constraint seances_user_date_unique unique (user_id, date)
);

-- ---------------------------------------------------------------------------
-- charges : historique des charges par exercice
-- ---------------------------------------------------------------------------
create table public.charges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  exercice_id text not null,
  date date not null,
  charge_kg numeric(5,1) not null check (charge_kg >= 0),
  created_at timestamptz not null default now(),
  constraint charges_user_exercice_date_unique unique (user_id, exercice_id, date)
);

-- ---------------------------------------------------------------------------
-- repas
-- ---------------------------------------------------------------------------
create table public.repas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  moment text not null check (moment in ('petit_dejeuner', 'dejeuner', 'collation', 'diner')),
  description text not null check (char_length(description) between 1 and 500),
  kcal int not null check (kcal >= 0),
  proteines_g numeric(5,1) not null check (proteines_g >= 0),
  glucides_g numeric(5,1) check (glucides_g >= 0),
  lipides_g numeric(5,1) check (lipides_g >= 0),
  source text not null check (source in ('claude', 'manuel', 'rapide')),
  created_at timestamptz not null default now()
);

create index repas_user_date_idx on public.repas (user_id, date);

-- ---------------------------------------------------------------------------
-- inventaire : « en stock ou épuisé », sans suivi précis des quantités
-- ---------------------------------------------------------------------------
create table public.inventaire (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nom text not null check (char_length(btrim(nom)) between 1 and 80),
  quantite text check (char_length(quantite) <= 40),
  emplacement text not null check (emplacement in ('placard', 'frigo', 'congelateur')),
  en_stock boolean not null default true,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create unique index inventaire_user_nom_unique on public.inventaire (user_id, lower(nom));

create function public.inventaire_maj_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger inventaire_updated_at
  before update on public.inventaire
  for each row execute function public.inventaire_maj_updated_at();

-- ---------------------------------------------------------------------------
-- plans_repas : un seul plan actif à la fois, les précédents sont archivés
-- ---------------------------------------------------------------------------
create table public.plans_repas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date_debut date not null,
  nb_jours int not null check (nb_jours in (3, 5, 7)),
  contenu jsonb not null,
  actif boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index plans_repas_un_seul_actif on public.plans_repas (user_id) where actif;

-- ---------------------------------------------------------------------------
-- courses
-- ---------------------------------------------------------------------------
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nom text not null check (char_length(btrim(nom)) between 1 and 80),
  quantite text check (char_length(quantite) <= 40),
  rayon text check (rayon in ('fruits et légumes', 'frais', 'épicerie', 'surgelés', 'autre')),
  achete boolean not null default false,
  plan_id uuid references public.plans_repas (id) on delete set null,
  source text not null check (source in ('plan', 'manuel', 'rachat')),
  created_at timestamptz not null default now()
);

create index courses_user_idx on public.courses (user_id);

-- ---------------------------------------------------------------------------
-- appels_claude : sert uniquement à plafonner le nombre d'appels par jour
-- ---------------------------------------------------------------------------
create table public.appels_claude (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  type text not null check (type in ('estimation', 'idee', 'inventaire', 'plan')),
  created_at timestamptz not null default now()
);

create index appels_claude_user_date_idx on public.appels_claude (user_id, date);

-- ---------------------------------------------------------------------------
-- Row Level Security : une politique unique par table
-- ---------------------------------------------------------------------------
do $$
declare
  nom_table text;
begin
  foreach nom_table in array array[
    'reglages', 'mesures', 'seances', 'charges', 'repas',
    'inventaire', 'plans_repas', 'courses', 'appels_claude'
  ]
  loop
    execute format('alter table public.%I enable row level security', nom_table);
    execute format('alter table public.%I force row level security', nom_table);
    execute format(
      'create policy %I on public.%I for all to authenticated '
      'using (user_id = (select auth.uid())) '
      'with check (user_id = (select auth.uid()))',
      nom_table || '_proprietaire', nom_table
    );
    execute format('revoke all on public.%I from anon', nom_table);
    execute format(
      'grant select, insert, update, delete on public.%I to authenticated', nom_table
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Première connexion : réglages par défaut et mesure de départ (73,4 kg le
-- 7 décembre 2026). Ne fait rien si le compte est déjà initialisé, donc la
-- mesure de départ ne réapparaît pas si elle est supprimée plus tard.
-- ---------------------------------------------------------------------------
create function public.initialiser_compte()
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  insert into public.reglages (user_id)
  values ((select auth.uid()))
  on conflict (user_id) do nothing;

  if found then
    insert into public.mesures (user_id, date, poids_kg)
    values ((select auth.uid()), date '2026-12-07', 73.4)
    on conflict (user_id, date) do nothing;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Ajout à l'inventaire : un produit déjà connu (même épuisé, casse ignorée)
-- repasse en stock au lieu d'être dupliqué.
-- produits : [{ "nom": "...", "quantite": "..." | null, "emplacement": "..." }]
-- ---------------------------------------------------------------------------
create function public.inventaire_ajouter(produits jsonb)
returns setof public.inventaire
language sql
security invoker
set search_path = ''
as $$
  insert into public.inventaire (user_id, nom, quantite, emplacement, en_stock)
  select distinct on (lower(btrim(p ->> 'nom')))
    (select auth.uid()),
    btrim(p ->> 'nom'),
    nullif(btrim(p ->> 'quantite'), ''),
    p ->> 'emplacement',
    true
  from jsonb_array_elements(produits) as p
  where btrim(coalesce(p ->> 'nom', '')) <> ''
  order by lower(btrim(p ->> 'nom'))
  on conflict (user_id, lower(nom)) do update
    set quantite = excluded.quantite,
        emplacement = excluded.emplacement,
        en_stock = true
  returning *;
$$;

revoke all on function public.initialiser_compte() from public, anon;
revoke all on function public.inventaire_ajouter(jsonb) from public, anon;
grant execute on function public.initialiser_compte() to authenticated;
grant execute on function public.inventaire_ajouter(jsonb) to authenticated;
