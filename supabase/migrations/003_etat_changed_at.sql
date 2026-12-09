-- 003: when an animal's etat last changed. Kept up to date by a trigger, so every write path
-- (API, SQL editor, future code) records it. Safe to run more than once.

alter table public.animals
  add column if not exists etat_changed_at timestamptz;

-- Existing animals: the best known date is when they were added.
update public.animals set etat_changed_at = created_at where etat_changed_at is null;

alter table public.animals
  alter column etat_changed_at set default now(),
  alter column etat_changed_at set not null;

create or replace function public.animals_touch_etat_changed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.etat is distinct from old.etat then
    new.etat_changed_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists animals_etat_changed_at on public.animals;
create trigger animals_etat_changed_at
  before update of etat on public.animals
  for each row
  execute function public.animals_touch_etat_changed_at();
