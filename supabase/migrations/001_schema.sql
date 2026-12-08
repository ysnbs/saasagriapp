-- Gestion du troupeau: schema, indexes and RLS.
-- Run once in the Supabase SQL editor (or `supabase db push`).

-- Enums ----------------------------------------------------------------------
do $$ begin
  create type public.sex_t as enum ('M', 'F');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.category_t as enum ('brebis', 'veau');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.etat_t as enum ('nouveau', 'achete', 'vendu', 'enceinte', 'allaitante', 'mort');
exception when duplicate_object then null; end $$;

-- Tables ---------------------------------------------------------------------
create table if not exists public.animals (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  description text not null,
  sex         public.sex_t not null,
  category    public.category_t not null,
  etat        public.etat_t not null default 'nouveau',
  prix_achat  numeric(10, 2) check (prix_achat is null or prix_achat >= 0),
  created_at  timestamptz not null default now(),
  -- enceinte / allaitante only make sense for a female
  constraint animals_female_only_etat check (etat not in ('enceinte', 'allaitante') or sex = 'F')
);

create table if not exists public.naissance (
  id                 bigint generated always as identity primary key,
  id_animal          bigint not null references public.animals (id) on delete cascade,
  date               date not null,
  nombre_descendants int not null default 0 check (nombre_descendants >= 0)
);

create table if not exists public.naissance_detailed (
  id_naissance bigint not null references public.naissance (id) on delete cascade,
  id_fils      bigint not null references public.animals (id) on delete cascade,
  primary key (id_naissance, id_fils)
);

create table if not exists public.vaccination (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date        date not null,
  description text not null
);

create table if not exists public.vaccination_detailed (
  id_vacc   bigint not null references public.vaccination (id) on delete cascade,
  id_animal bigint not null references public.animals (id) on delete cascade,
  primary key (id_vacc, id_animal)
);

create table if not exists public.event (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date        date not null,
  description text not null
);

-- Indexes (FK columns + common filters) --------------------------------------
create index if not exists animals_user_etat_idx           on public.animals (user_id, etat);
create index if not exists naissance_id_animal_idx         on public.naissance (id_animal);
create index if not exists naissance_detailed_id_fils_idx  on public.naissance_detailed (id_fils);
create index if not exists vaccination_user_date_idx       on public.vaccination (user_id, date desc);
create index if not exists vaccination_detailed_animal_idx on public.vaccination_detailed (id_animal);
create index if not exists event_user_date_idx             on public.event (user_id, date desc);

-- Row Level Security (defence in depth; Express also filters by user_id) -----
alter table public.animals              enable row level security;
alter table public.naissance            enable row level security;
alter table public.naissance_detailed   enable row level security;
alter table public.vaccination          enable row level security;
alter table public.vaccination_detailed enable row level security;
alter table public.event                enable row level security;

drop policy if exists animals_owner on public.animals;
create policy animals_owner on public.animals
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists vaccination_owner on public.vaccination;
create policy vaccination_owner on public.vaccination
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists event_owner on public.event;
create policy event_owner on public.event
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- naissance: owned through the mother animal
drop policy if exists naissance_owner on public.naissance;
create policy naissance_owner on public.naissance
  for all to authenticated
  using (exists (select 1 from public.animals a
                 where a.id = naissance.id_animal and a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.animals a
                      where a.id = naissance.id_animal and a.user_id = (select auth.uid())));

-- naissance_detailed: parent naissance's mother and the child must both be owned
drop policy if exists naissance_detailed_owner on public.naissance_detailed;
create policy naissance_detailed_owner on public.naissance_detailed
  for all to authenticated
  using (exists (select 1 from public.naissance n join public.animals a on a.id = n.id_animal
                 where n.id = naissance_detailed.id_naissance and a.user_id = (select auth.uid())))
  with check (
    exists (select 1 from public.naissance n join public.animals a on a.id = n.id_animal
            where n.id = naissance_detailed.id_naissance and a.user_id = (select auth.uid()))
    and exists (select 1 from public.animals c
                where c.id = naissance_detailed.id_fils and c.user_id = (select auth.uid())));

-- vaccination_detailed: vaccination and animal must both be owned
drop policy if exists vaccination_detailed_owner on public.vaccination_detailed;
create policy vaccination_detailed_owner on public.vaccination_detailed
  for all to authenticated
  using (exists (select 1 from public.vaccination v
                 where v.id = vaccination_detailed.id_vacc and v.user_id = (select auth.uid())))
  with check (
    exists (select 1 from public.vaccination v
            where v.id = vaccination_detailed.id_vacc and v.user_id = (select auth.uid()))
    and exists (select 1 from public.animals a
                where a.id = vaccination_detailed.id_animal and a.user_id = (select auth.uid())));
