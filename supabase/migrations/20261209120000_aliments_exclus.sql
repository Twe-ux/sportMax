-- Aliments exclus des recettes : allergies et aliments que l'on ne mange pas,
-- pour toujours ou jusqu'à une date. Les routes Claude (plan de repas,
-- remplacement, idées) les lisent pour écarter les plats concernés.

create table public.aliments_exclus (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nom text not null check (char_length(btrim(nom)) between 1 and 60),
  -- Vrai pour une allergie ou une intolérance, faux pour un simple « je n'en mange pas ».
  allergie boolean not null default false,
  -- Dernier jour de l'exclusion ; null = sans limite.
  jusqu_au date,
  created_at timestamptz not null default now()
);

create index aliments_exclus_user_idx on public.aliments_exclus (user_id);

alter table public.aliments_exclus enable row level security;
alter table public.aliments_exclus force row level security;

create policy aliments_exclus_proprietaire on public.aliments_exclus
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.aliments_exclus from anon;
grant select, insert, update, delete on public.aliments_exclus to authenticated;
