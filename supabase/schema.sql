-- RightScholar 2.0 — Supabase schema (run in the Supabase SQL editor)
--
-- Security model:
--   * The browser only ever sends the PUBLISHABLE anon key.
--   * Every table has Row Level Security enabled.
--   * A `service_role` key must NEVER be placed in a VITE_ variable or any
--     frontend file. Use it only in trusted server-side jobs.
--   * Admin privileges are granted by `profiles.role = 'admin'`, checked
--     server-side through is_admin(). Client-side role checks are cosmetic.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'student' check (role in ('student', 'admin')),
  created_at timestamptz not null default now()
);

-- New sign-ups get a student profile automatically. The sign-up form stores
-- full_name in auth.users.raw_user_meta_data; promote admins explicitly here.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), 'student')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------ role helper
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ------------------------------------------------------------- user data
-- One JSONB snapshot per user: profile, saved schemes, applications,
-- document metadata, notifications and recently viewed schemes.
-- Attachments are NOT stored here (see the storage policy below).
create table if not exists public.user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- schemes
-- Administrator-managed overrides/additions to the curated local catalogue.
create table if not exists public.schemes (
  id text primary key,
  data jsonb not null,
  archived boolean not null default false,
  verified boolean not null default false,
  source_url text not null default '',
  last_verified_at date,
  updated_at timestamptz not null default now()
);

-- -------------------------------------------------------- support tickets
create table if not exists public.support_tickets (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  reply text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------- audit log
create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor text not null,
  action text not null,
  target text not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.user_data enable row level security;
alter table public.schemes enable row level security;
alter table public.support_tickets enable row level security;
alter table public.audit_log enable row level security;

drop policy if exists "profiles readable by owner or admin" on public.profiles;
create policy "profiles readable by owner or admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles self update (role locked)" on public.profiles;
create policy "profiles self update (role locked)" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));

drop policy if exists "user data owner access" on public.user_data;
create policy "user data owner access" on public.user_data
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "schemes public read" on public.schemes;
create policy "schemes public read" on public.schemes
  for select to authenticated
  using (true);

drop policy if exists "schemes admin write" on public.schemes;
create policy "schemes admin write" on public.schemes
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "tickets owner read" on public.support_tickets;
create policy "tickets owner read" on public.support_tickets
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "tickets owner insert" on public.support_tickets;
create policy "tickets owner insert" on public.support_tickets
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "tickets admin update" on public.support_tickets;
create policy "tickets admin update" on public.support_tickets
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "audit admin read" on public.audit_log;
create policy "audit admin read" on public.audit_log
  for select to authenticated
  using (public.is_admin());

drop policy if exists "audit admin insert" on public.audit_log;
create policy "audit admin insert" on public.audit_log
  for insert to authenticated
  with check (public.is_admin());

-- ------------------------------------------------------- document storage
insert into storage.buckets (id, name, public)
values ('scholarship-documents', 'scholarship-documents', false)
on conflict (id) do nothing;

drop policy if exists "documents owner access" on storage.objects;
create policy "documents owner access" on storage.objects
  for all to authenticated
  using (
    bucket_id = 'scholarship-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'scholarship-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- --------------------------------------------------------- admin promotion
-- Run after the administrator has signed up once:
-- update public.profiles set role = 'admin' where id = (
--   select id from auth.users where email = 'admin@example.com'
-- );
