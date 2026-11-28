-- FUL MULTI SERVICES — Schéma initial (Supabase / PostgreSQL)
-- Toutes les tables privées ont la Row Level Security activée.


-- ========== RÔLES ==========
create type app_role as enum ('client', 'employee', 'admin');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  email text,
  role app_role not null default 'client',
  permissions text[] not null default '{}',   -- ex: {'cases.write','finance.read'}
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Création automatique du profil à l'inscription (rôle client uniquement)
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Fonctions d'aide aux politiques
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and is_active);
$$;
create or replace function is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('admin','employee') and is_active);
$$;
create or replace function has_perm(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin() or exists (select 1 from profiles where id = auth.uid() and role = 'employee' and is_active and p = any(permissions));
$$;

-- Empêche un client de s'auto-promouvoir (rôle, permissions, activation)
create or replace function protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then
    new.role := old.role;
    new.permissions := old.permissions;
    new.is_active := old.is_active;
  end if;
  return new;
end $$;
create trigger trg_protect_profile before update on profiles
  for each row execute function protect_profile_fields();

-- ========== SERVICES ==========
create table service_categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  sort_order int not null default 0
);
create table services (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references service_categories(id),
  name text not null,
  description text,
  indicative_price_xof numeric(14,0),     -- tarif indicatif, rempli par l'admin
  required_documents jsonb not null default '[]',  -- liste configurable
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ========== DEMANDES & DOSSIERS ==========
create sequence case_seq;
create type request_kind as enum
  ('flight','visa','study','housing','vehicle','finance','appointment','other');

create table requests (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references profiles(id),
  service_id uuid references services(id),
  kind request_kind not null,
  form_data jsonb not null default '{}',
  status text not null default 'Nouvelle demande',
  created_at timestamptz not null default now()
);

create table case_statuses (          -- étapes modifiables par l'admin
  id uuid primary key default gen_random_uuid(),
  kind request_kind,                   -- null = valable pour tous
  label text not null,
  sort_order int not null default 0,
  is_final boolean not null default false
);

create table cases (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null
    default ('FUL-' || to_char(now(),'YYYY') || '-' || lpad(nextval('case_seq')::text, 6, '0')),
  request_id uuid unique references requests(id),
  client_id uuid not null references profiles(id),
  assigned_to uuid references profiles(id),
  kind request_kind not null,
  status text not null default 'Nouvelle demande',
  internal_notes text,                 -- jamais visible du client (voir vue client)
  closed_at timestamptz,
  created_at timestamptz not null default now()
);
create index on cases(client_id);
create index on cases(assigned_to);

create table case_history (
  id bigint generated always as identity primary key,
  case_id uuid not null references cases(id) on delete cascade,
  status text not null,
  actor_id uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table case_documents (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references cases(id) on delete cascade,
  owner_id uuid not null references profiles(id),
  doc_type text not null,              -- passeport, diplôme, photo...
  file_name text not null,
  storage_path text not null,          -- bucket PRIVÉ, URLs signées temporaires
  size_bytes int check (size_bytes <= 10485760),
  created_at timestamptz not null default now()
);

-- ========== RENDEZ-VOUS ==========
create table appointments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references profiles(id),
  case_id uuid references cases(id),
  service_id uuid references services(id),
  starts_at timestamptz not null,
  mode text not null check (mode in ('agence','telephone','visio')),
  reason text,
  status text not null default 'en_attente'
    check (status in ('en_attente','accepte','refuse','reprogramme','annule')),
  created_at timestamptz not null default now()
);

-- ========== FINANCE ==========
create table payments (
  id uuid primary key default gen_random_uuid(),
  case_id uuid references cases(id),
  client_id uuid not null references profiles(id),
  amount_due numeric(14,0) not null default 0,
  amount_paid numeric(14,0) not null default 0 check (amount_paid >= 0),
  currency text not null default 'XOF',
  method text,                          -- espèces, mobile money, virement
  reference text,
  status text not null default 'en_attente'
    check (status in ('en_attente','partiel','confirme','rembourse')),
  source text not null default 'manual', -- 'manual' | 'provider' (confirmé par webhook serveur)
  paid_at timestamptz,
  recorded_by uuid references profiles(id),
  created_at timestamptz not null default now()
);
create table expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  amount numeric(14,0) not null check (amount >= 0),
  currency text not null default 'XOF',
  receipt_path text,
  author_id uuid references profiles(id),
  spent_at date not null default current_date
);

-- ========== CATALOGUES & CONTENUS ==========
create table vehicles (
  id uuid primary key default gen_random_uuid(),
  brand text not null, model text not null, year int,
  vehicle_type text, seats int, daily_rate_xof numeric(14,0),
  conditions text, photos text[] not null default '{}',
  is_active boolean not null default true
);
create table properties (
  id uuid primary key default gen_random_uuid(),
  reference text, city text, area text, description text,
  property_type text, bedrooms int, price_xof numeric(14,0),
  conditions text, photos text[] not null default '{}',
  is_active boolean not null default false  -- publié seulement après validation
);
create table articles (
  id uuid primary key default gen_random_uuid(),
  title text not null, body text, image_url text, category text,
  status text not null default 'brouillon' check (status in ('brouillon','publie')),
  published_at timestamptz
);
create table faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null, answer text not null,
  sort_order int default 0, is_active boolean default true
);
create table testimonials (
  id uuid primary key default gen_random_uuid(),
  author text not null, content text not null, is_published boolean default false
);
create table agency_settings (        -- adresse, téléphone, WhatsApp, horaires : remplis par l'admin
  key text primary key, value text
);

-- ========== NOTIFICATIONS & AUDIT ==========
create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id),
  title text not null, body text,
  channel text not null default 'in_app' check (channel in ('in_app','email','whatsapp')),
  send_status text not null default 'pending',  -- 'sent' seulement si un fournisseur confirme
  dedupe_key text unique,                        -- évite les doublons (n8n)
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create table audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references profiles(id),
  action text not null, object_type text, object_id text,
  details jsonb, created_at timestamptz not null default now()
);

-- ========== RLS ==========
alter table profiles enable row level security;
alter table service_categories enable row level security;
alter table services enable row level security;
alter table requests enable row level security;
alter table case_statuses enable row level security;
alter table cases enable row level security;
alter table case_history enable row level security;
alter table case_documents enable row level security;
alter table appointments enable row level security;
alter table payments enable row level security;
alter table expenses enable row level security;
alter table vehicles enable row level security;
alter table properties enable row level security;
alter table articles enable row level security;
alter table faqs enable row level security;
alter table testimonials enable row level security;
alter table agency_settings enable row level security;
alter table notifications enable row level security;
alter table audit_logs enable row level security;

-- profiles
create policy p_self_read on profiles for select using (id = auth.uid() or is_staff());
create policy p_self_update on profiles for update using (id = auth.uid() or is_admin());
create policy p_admin_all on profiles for all using (is_admin()) with check (is_admin());

-- contenu public en lecture (actif/publié uniquement), écriture admin
create policy pub_read on service_categories for select using (true);
create policy pub_read on services for select using (is_active or is_staff());
create policy pub_read on vehicles for select using (is_active or is_staff());
create policy pub_read on properties for select using (is_active or is_staff());
create policy pub_read on articles for select using (status = 'publie' or is_staff());
create policy pub_read on faqs for select using (is_active or is_staff());
create policy pub_read on testimonials for select using (is_published or is_staff());
create policy pub_read on agency_settings for select using (true);
create policy pub_read on case_statuses for select using (true);
create policy adm_write on service_categories for all using (is_admin()) with check (is_admin());
create policy adm_write on services for all using (is_admin()) with check (is_admin());
create policy adm_write on vehicles for all using (is_admin()) with check (is_admin());
create policy adm_write on properties for all using (is_admin()) with check (is_admin());
create policy adm_write on articles for all using (is_admin()) with check (is_admin());
create policy adm_write on faqs for all using (is_admin()) with check (is_admin());
create policy adm_write on testimonials for all using (is_admin()) with check (is_admin());
create policy adm_write on agency_settings for all using (is_admin()) with check (is_admin());
create policy adm_write on case_statuses for all using (is_admin()) with check (is_admin());

-- requests : le client crée et lit les siennes
create policy r_client_read on requests for select using (client_id = auth.uid() or is_staff());
create policy r_client_insert on requests for insert with check (client_id = auth.uid());
create policy r_staff_update on requests for update using (is_staff());

-- cases : client en lecture seule ; staff selon affectation/permission
create policy c_read on cases for select using
  (client_id = auth.uid() or is_admin() or assigned_to = auth.uid() or has_perm('cases.read_all'));
create policy c_write on cases for all using
  (is_admin() or (is_staff() and assigned_to = auth.uid()) or has_perm('cases.write'))
  with check (is_admin() or is_staff());
-- Vue client sans notes internes
create view client_cases with (security_invoker = true) as
  select id, reference, kind, status, created_at, closed_at, assigned_to is not null as has_agent
  from cases where client_id = auth.uid();

create policy ch_read on case_history for select using
  (exists (select 1 from cases c where c.id = case_id and (c.client_id = auth.uid() or is_staff())));
create policy ch_write on case_history for insert with check (is_staff());

-- documents : propriétaire + staff autorisé
create policy d_read on case_documents for select using
  (owner_id = auth.uid() or is_admin() or exists
    (select 1 from cases c where c.id = case_id and c.assigned_to = auth.uid()));
create policy d_insert on case_documents for insert with check
  (owner_id = auth.uid() and exists (select 1 from cases c where c.id = case_id and c.client_id = auth.uid()));
create policy d_staff_delete on case_documents for delete using (is_admin());

-- rendez-vous
create policy a_read on appointments for select using (client_id = auth.uid() or is_staff());
create policy a_insert on appointments for insert with check (client_id = auth.uid() and status = 'en_attente');
create policy a_staff on appointments for update using (is_staff());

-- paiements : le client lit les siens ; seuls admin / permission finance écrivent
create policy pay_read on payments for select using (client_id = auth.uid() or has_perm('finance.read'));
create policy pay_write on payments for all using (has_perm('finance.write')) with check (has_perm('finance.write'));
create policy exp_all on expenses for all using (has_perm('finance.write')) with check (has_perm('finance.write'));

-- notifications : chacun les siennes
create policy n_read on notifications for select using (user_id = auth.uid());
create policy n_update on notifications for update using (user_id = auth.uid());
create policy n_staff_insert on notifications for insert with check (is_staff());

-- audit : lecture admin seulement ; écriture via fonctions serveur
create policy audit_read on audit_logs for select using (is_admin());

-- ========== STOCKAGE PRIVÉ ==========
insert into storage.buckets (id, name, public) values ('case-documents','case-documents', false)
  on conflict do nothing;
create policy "docs owner read" on storage.objects for select
  using (bucket_id = 'case-documents' and ((storage.foldername(name))[1] = auth.uid()::text or is_admin()));
create policy "docs owner upload" on storage.objects for insert
  with check (bucket_id = 'case-documents' and (storage.foldername(name))[1] = auth.uid()::text);

-- ========== DONNÉES DE DÉPART (sans faux contenus) ==========
insert into case_statuses (label, sort_order, is_final) values
  ('Demande reçue',1,false),('Documents à compléter',2,false),('Documents en vérification',3,false),
  ('Dossier en préparation',4,false),('Dossier en traitement',5,false),
  ('Rendez-vous programmé',6,false),('Terminé',7,true);
