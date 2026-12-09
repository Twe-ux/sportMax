-- Tests pgTAP : RLS vérifiée par des requêtes faites avec un autre utilisateur.
-- Lancer avec « supabase test db » (ou pg_prove sur une base où pgtap est installé).
begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(25);

-- Deux comptes : le propriétaire des données et un autre utilisateur.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'proprietaire@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'autre@example.test');

-- ------------------------------------------------------------------ propriétaire
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);

select lives_ok($$ select public.initialiser_compte() $$, 'première connexion : initialisation');
select is((select count(*) from reglages), 1::bigint, 'une ligne de réglages par défaut');
select is((select objectif_kcal from reglages), 2150, 'objectif calorique par défaut');
select is(
  (select poids_kg from mesures where date = '2026-12-07'), 73.4::numeric,
  'mesure de départ : 73,4 kg le 7 décembre 2026'
);
select lives_ok($$ select public.initialiser_compte() $$, 'initialisation rejouable sans erreur');
select is((select count(*) from mesures), 1::bigint, 'la mesure de départ n''est pas dupliquée');

insert into seances (date, type) values ('2026-12-07', 'A');
insert into charges (exercice_id, date, charge_kg) values ('squat-barre', '2026-12-07', 60);
insert into repas (date, moment, description, kcal, proteines_g, source)
  values ('2026-12-07', 'dejeuner', 'Poulet, riz', 600, 45, 'manuel');
insert into plans_repas (date_debut, nb_jours, contenu) values ('2026-12-08', 3, '{"jours":[]}');
insert into courses (nom, source) values ('Skyr', 'manuel');
insert into appels_claude (date, type) values ('2026-12-07', 'estimation');

select is(
  (select count(*) from public.inventaire_ajouter(
    '[{"nom":"Riz basmati","quantite":"1 kg","emplacement":"placard"},
      {"nom":"Œuf","quantite":"6","emplacement":"frigo"}]'::jsonb)),
  2::bigint, 'ajout de deux produits à l''inventaire'
);
update inventaire set en_stock = false where nom = 'Riz basmati';
select is(
  (select count(*) from public.inventaire_ajouter(
    '[{"nom":"riz BASMATI","quantite":"500 g","emplacement":"placard"}]'::jsonb)),
  1::bigint, 'un produit déjà connu est mis à jour'
);
select is((select count(*) from inventaire), 2::bigint, 'pas de doublon dans l''inventaire (casse ignorée)');
select is(
  (select en_stock from inventaire where lower(nom) = 'riz basmati'), true,
  'le produit épuisé repasse en stock'
);

select throws_ok(
  $$ insert into mesures (date) values ('2026-12-08') $$,
  '23514', null, 'une mesure sans aucune valeur est refusée'
);
select throws_ok(
  $$ insert into seances (date, type) values ('2026-12-07', 'B') $$,
  '23505', null, 'une seule séance par jour'
);
select throws_ok(
  $$ insert into plans_repas (date_debut, nb_jours, contenu) values ('2026-12-09', 5, '{}') $$,
  '23505', null, 'un seul plan actif à la fois'
);

select lives_ok(
  $$ insert into aliments_exclus (nom, allergie, jusqu_au) values ('Arachides', true, null), ('Poisson', false, '2027-01-15') $$,
  'le propriétaire enregistre ses aliments exclus'
);
select throws_ok(
  $$ insert into aliments_exclus (nom) values ('   ') $$,
  '23514', null, 'un aliment exclu sans nom est refusé'
);

-- ------------------------------------------------------------------ autre utilisateur
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);

select is(
  (select count(*) from reglages) + (select count(*) from mesures) + (select count(*) from seances)
  + (select count(*) from charges) + (select count(*) from repas) + (select count(*) from inventaire)
  + (select count(*) from plans_repas) + (select count(*) from courses) + (select count(*) from appels_claude)
  + (select count(*) from aliments_exclus),
  0::bigint, 'un autre utilisateur ne lit aucune ligne, dans aucune table'
);

with modifiees as (update mesures set poids_kg = 1 returning 1)
select is((select count(*) from modifiees), 0::bigint, 'un autre utilisateur ne modifie aucune mesure');

with supprimees as (delete from repas returning 1)
select is((select count(*) from supprimees), 0::bigint, 'un autre utilisateur ne supprime aucun repas');

select throws_ok(
  $$ insert into repas (user_id, date, moment, description, kcal, proteines_g, source)
     values ('00000000-0000-0000-0000-00000000000a', '2026-12-07', 'diner', 'Intrusion', 1, 1, 'manuel') $$,
  '42501', null, 'impossible d''écrire au nom d''un autre utilisateur'
);

select lives_ok(
  $$ insert into mesures (date, poids_kg) values ('2026-12-07', 80) $$,
  'chaque utilisateur a sa propre mesure du jour'
);

-- ------------------------------------------------------------------ sans session
set local role anon;
select set_config('request.jwt.claims', '', true);

select throws_ok($$ select count(*) from mesures $$, '42501', null, 'sans session : aucune lecture des mesures');
select throws_ok($$ select count(*) from repas $$, '42501', null, 'sans session : aucune lecture des repas');
select throws_ok($$ select count(*) from inventaire $$, '42501', null, 'sans session : aucune lecture de l''inventaire');
select throws_ok($$ select public.initialiser_compte() $$, '42501', null, 'sans session : aucune fonction');

-- ------------------------------------------------------------------ propriétaire, de nouveau
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);

select is(
  (select poids_kg from mesures where date = '2026-12-07'), 73.4::numeric,
  'les données du propriétaire sont intactes'
);

select * from finish();
rollback;
