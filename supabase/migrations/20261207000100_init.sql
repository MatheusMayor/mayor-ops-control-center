-- Dashboard Mayor DEV OPS — esquema inicial (fatia 1)
-- Ver docs/arquitetura.md §3 e §4. Todas as tabelas com RLS.

create extension if not exists pgcrypto;

create type public.app_role as enum ('admin', 'operador', 'leitura');
create type public.http_status as enum ('AGUARDANDO', 'ONLINE', 'DEGRADADO', 'OFFLINE');
create type public.crm_status as enum ('NAO_CONFIGURADO', 'AGUARDANDO', 'ATIVA', 'SEM_ENVIOS', 'FALHA');
create type public.incident_kind as enum ('HTTP', 'CRM');
create type public.block_kind as enum ('EMAIL', 'IP');
create type public.alert_kind as enum ('FALHAS', 'BLOQUEIO');

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- Perfis ------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  role public.app_role not null default 'leitura',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Todo usuário criado (só por convite) nasce com papel "leitura".
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Papel do usuário atual. security definer evita recursão no RLS de profiles.
create or replace function public.current_app_role() returns public.app_role
language sql stable security definer set search_path = '' as $$
  select p.role from public.profiles p where p.id = auth.uid() and p.active
$$;

-- Exige sessão com MFA (aal2) além do papel.
create or replace function public.has_role(roles public.app_role[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
     and public.current_app_role() = any (roles)
$$;

revoke all on function public.current_app_role() from public, anon;
revoke all on function public.has_role(public.app_role[]) from public, anon;
grant execute on function public.current_app_role() to authenticated;
grant execute on function public.has_role(public.app_role[]) to authenticated;

-- Catálogo -----------------------------------------------------------------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index clients_name_key on public.clients (lower(name));
create trigger clients_updated_at before update on public.clients
  for each row execute function public.set_updated_at();

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id),
  name text not null check (char_length(name) between 2 and 120),
  url text not null check (url ~ '^https://'),
  clint_origin_id uuid unique,
  expected_window_hours int not null default 24 check (expected_window_hours between 1 and 720),
  latency_threshold_ms int not null default 3000 check (latency_threshold_ms between 500 and 10000),
  is_demo boolean not null default false,
  active boolean not null default true,
  http_status public.http_status not null default 'AGUARDANDO',
  http_status_since timestamptz not null default now(),
  crm_status public.crm_status not null default 'NAO_CONFIGURADO',
  crm_status_since timestamptz not null default now(),
  last_status_code int,
  last_latency_ms int,
  last_checked_at timestamptz,
  last_confirmed_submission_at timestamptz,
  consecutive_http_failures int not null default 0,
  consecutive_crm_failures int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index pages_url_key on public.pages (lower(url));
create index pages_client_idx on public.pages (client_id);
create trigger pages_updated_at before update on public.pages
  for each row execute function public.set_updated_at();

-- Monitoramento (escrito só pela service role, nas Edge Functions da fatia 2) --
create table public.http_checks (
  id bigint generated always as identity primary key,
  page_id uuid not null references public.pages (id) on delete cascade,
  checked_at timestamptz not null default now(),
  status_code int,
  latency_ms int,
  error_kind text check (error_kind in ('timeout', 'dns', 'tls', 'http', 'network', 'blocked')),
  ok boolean not null
);
create index http_checks_page_time_idx on public.http_checks (page_id, checked_at desc);

create table public.integration_checks (
  id bigint generated always as identity primary key,
  page_id uuid not null references public.pages (id) on delete cascade,
  checked_at timestamptz not null default now(),
  source text not null check (source in ('clint_api', 'ingest')),
  ok boolean not null,
  deal_count int not null default 0,
  last_deal_created_at timestamptz,
  api_status_code int,
  error_kind text
);
create index integration_checks_page_time_idx on public.integration_checks (page_id, checked_at desc);

create table public.incidents (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages (id) on delete cascade,
  kind public.incident_kind not null,
  opened_at timestamptz not null default now(),
  resolved_at timestamptz,
  summary text not null,
  acknowledged_by uuid references public.profiles (id),
  acknowledged_at timestamptz,
  ack_note text check (char_length(ack_note) <= 280)
);
create index incidents_page_idx on public.incidents (page_id, opened_at desc);
create index incidents_open_idx on public.incidents (opened_at desc) where resolved_at is null;

create table public.scheduler_runs (
  id bigint generated always as identity primary key,
  job text not null check (job in ('monitor-http', 'clint-sync')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  pages int not null default 0,
  errors int not null default 0
);

-- Auditoria e segurança (lidas só por admin; escritas só pela service role) ----
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id),
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_time_idx on public.audit_log (created_at desc);

create table public.login_attempts (
  id bigint generated always as identity primary key,
  email_hash text not null check (char_length(email_hash) = 64),
  ip inet,
  success boolean not null,
  created_at timestamptz not null default now()
);
create index login_attempts_email_idx on public.login_attempts (email_hash, created_at desc);
create index login_attempts_ip_idx on public.login_attempts (ip, created_at desc);

create table public.login_blocks (
  id uuid primary key default gen_random_uuid(),
  kind public.block_kind not null,
  key text not null,
  label text not null,
  blocked_until timestamptz not null,
  unblocked_by uuid references public.profiles (id),
  unblocked_at timestamptz,
  created_at timestamptz not null default now()
);
create index login_blocks_active_idx on public.login_blocks (kind, key, blocked_until desc);

create table public.security_alerts (
  id uuid primary key default gen_random_uuid(),
  kind public.alert_kind not null,
  email_masked text not null,
  ip inet,
  attempts int not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index security_alerts_time_idx on public.security_alerts (created_at desc);

-- RLS -----------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.pages enable row level security;
alter table public.http_checks enable row level security;
alter table public.integration_checks enable row level security;
alter table public.incidents enable row level security;
alter table public.scheduler_runs enable row level security;
alter table public.audit_log enable row level security;
alter table public.login_attempts enable row level security;
alter table public.login_blocks enable row level security;
alter table public.security_alerts enable row level security;

-- Leitura geral para qualquer papel com MFA
create policy "ler perfil próprio ou admin" on public.profiles for select to authenticated
  using ((id = auth.uid() and coalesce(auth.jwt() ->> 'aal', '') = 'aal2') or public.has_role('{admin}'));
create policy "admin altera perfis" on public.profiles for update to authenticated
  using (public.has_role('{admin}')) with check (public.has_role('{admin}'));

create policy "ler clientes" on public.clients for select to authenticated
  using (public.has_role('{admin,operador,leitura}'));
create policy "admin cria clientes" on public.clients for insert to authenticated
  with check (public.has_role('{admin}'));
create policy "admin altera clientes" on public.clients for update to authenticated
  using (public.has_role('{admin}')) with check (public.has_role('{admin}'));

create policy "ler páginas" on public.pages for select to authenticated
  using (public.has_role('{admin,operador,leitura}'));
create policy "admin cria páginas" on public.pages for insert to authenticated
  with check (public.has_role('{admin}'));
create policy "admin altera páginas" on public.pages for update to authenticated
  using (public.has_role('{admin}')) with check (public.has_role('{admin}'));

create policy "ler verificações http" on public.http_checks for select to authenticated
  using (public.has_role('{admin,operador,leitura}'));
create policy "ler verificações crm" on public.integration_checks for select to authenticated
  using (public.has_role('{admin,operador,leitura}'));
create policy "ler execuções" on public.scheduler_runs for select to authenticated
  using (public.has_role('{admin,operador,leitura}'));

create policy "ler incidentes" on public.incidents for select to authenticated
  using (public.has_role('{admin,operador,leitura}'));
create policy "operador reconhece incidente" on public.incidents for update to authenticated
  using (public.has_role('{admin,operador}')) with check (public.has_role('{admin,operador}'));

create policy "admin lê auditoria" on public.audit_log for select to authenticated
  using (public.has_role('{admin}'));
create policy "admin lê bloqueios" on public.login_blocks for select to authenticated
  using (public.has_role('{admin}'));
create policy "admin lê alertas" on public.security_alerts for select to authenticated
  using (public.has_role('{admin}'));
-- login_attempts: nenhuma política; só a service role acessa.

-- Operador só pode alterar as colunas de reconhecimento do incidente.
revoke update on public.incidents from authenticated;
grant update (acknowledged_by, acknowledged_at, ack_note) on public.incidents to authenticated;

-- Admin altera papel e situação de perfis, nunca o id.
revoke update on public.profiles from authenticated;
grant update (full_name, role, active) on public.profiles to authenticated;

-- Nada de exclusão física pela API (páginas e clientes são desativados).
revoke delete on all tables in schema public from anon, authenticated;
revoke all on all tables in schema public from anon;
