create table if not exists public.car_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  nom text not null check (length(btrim(nom)) between 1 and 200),
  whatsapp text not null check (length(btrim(whatsapp)) between 5 and 30),
  date_debut date not null,
  date_fin date not null,
  type_voiture text not null check (type_voiture in ('Berline', 'SUV', '4x4', 'Mini-bus')),
  lieu text not null check (lieu in ('Cotonou', 'Abomey-Calavi', 'Aéroport')),
  permis text not null check (length(btrim(permis)) between 1 and 100),
  message text not null default '',
  statut text not null default 'nouveau',
  constraint car_requests_dates_check check (date_fin >= date_debut)
);

alter table public.car_requests enable row level security;

revoke all on public.car_requests from public, anon, authenticated;
grant insert (nom, whatsapp, date_debut, date_fin, type_voiture, lieu, permis, message)
  on public.car_requests to anon, authenticated;
grant select on public.car_requests to authenticated;

create policy car_requests_public_insert
  on public.car_requests for insert to anon, authenticated
  with check (statut = 'nouveau');

create policy car_requests_staff_read
  on public.car_requests for select to authenticated
  using (is_staff());
