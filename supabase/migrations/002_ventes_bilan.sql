-- 002: sale price/date for sold animals, and a price on events (for the Bilan page).
-- Safe to run more than once.

alter table public.animals
  add column if not exists prix_vente numeric(10, 2),
  add column if not exists date_vente date;

alter table public.event
  add column if not exists prix numeric(10, 2);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'animals_prix_vente_positive') then
    alter table public.animals
      add constraint animals_prix_vente_positive check (prix_vente is null or prix_vente >= 0);
  end if;
  -- A sale price / date only makes sense for an animal that is sold.
  if not exists (select 1 from pg_constraint where conname = 'animals_vente_only_if_vendu') then
    alter table public.animals
      add constraint animals_vente_only_if_vendu
      check (etat = 'vendu' or (prix_vente is null and date_vente is null));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'event_prix_positive') then
    alter table public.event
      add constraint event_prix_positive check (prix is null or prix >= 0);
  end if;
end $$;

-- Bilan filters sales by date.
create index if not exists animals_user_date_vente_idx on public.animals (user_id, date_vente)
  where etat = 'vendu';
