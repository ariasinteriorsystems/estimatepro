-- EstimatePro Database Schema
-- Run this in the Supabase SQL editor to set up the database.

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- =====================================================
-- profiles
-- =====================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  company_name text,
  email text,
  phone text,
  address text,
  logo_url text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Profiles are viewable by owner" on public.profiles;
create policy "Profiles are viewable by owner"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Profiles are insertable by owner" on public.profiles;
create policy "Profiles are insertable by owner"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Profiles are updatable by owner" on public.profiles;
create policy "Profiles are updatable by owner"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create a profile row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================
-- estimates
-- =====================================================
create table if not exists public.estimates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_name text not null default 'Untitled Project',
  client_name text,
  client_email text,
  client_phone text,
  client_address text,
  status text not null default 'draft' check (status in ('draft', 'sent', 'accepted', 'rejected')),
  plan_urls text[] not null default '{}',
  terms text,
  share_token text not null unique default encode(gen_random_bytes(16), 'hex'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists estimates_user_id_idx on public.estimates(user_id);
create index if not exists estimates_share_token_idx on public.estimates(share_token);

alter table public.estimates enable row level security;

drop policy if exists "Estimates are viewable by owner" on public.estimates;
create policy "Estimates are viewable by owner"
  on public.estimates for select
  using (auth.uid() = user_id);

drop policy if exists "Estimates are insertable by owner" on public.estimates;
create policy "Estimates are insertable by owner"
  on public.estimates for insert
  with check (auth.uid() = user_id);

drop policy if exists "Estimates are updatable by owner" on public.estimates;
create policy "Estimates are updatable by owner"
  on public.estimates for update
  using (auth.uid() = user_id);

drop policy if exists "Estimates are deletable by owner" on public.estimates;
create policy "Estimates are deletable by owner"
  on public.estimates for delete
  using (auth.uid() = user_id);

-- Public read access via share_token is handled through a SECURITY DEFINER RPC below
-- so anonymous clients never get blanket read access.

-- =====================================================
-- line_items
-- =====================================================
create table if not exists public.line_items (
  id uuid primary key default gen_random_uuid(),
  estimate_id uuid not null references public.estimates(id) on delete cascade,
  trade text not null default '',
  description text not null default '',
  quantity numeric not null default 1,
  unit text not null default 'ea',
  unit_price numeric not null default 0,
  sort_order integer not null default 0
);

create index if not exists line_items_estimate_id_idx on public.line_items(estimate_id);

alter table public.line_items enable row level security;

drop policy if exists "Line items are viewable by estimate owner" on public.line_items;
create policy "Line items are viewable by estimate owner"
  on public.line_items for select
  using (
    exists (
      select 1 from public.estimates e
      where e.id = line_items.estimate_id and e.user_id = auth.uid()
    )
  );

drop policy if exists "Line items are insertable by estimate owner" on public.line_items;
create policy "Line items are insertable by estimate owner"
  on public.line_items for insert
  with check (
    exists (
      select 1 from public.estimates e
      where e.id = line_items.estimate_id and e.user_id = auth.uid()
    )
  );

drop policy if exists "Line items are updatable by estimate owner" on public.line_items;
create policy "Line items are updatable by estimate owner"
  on public.line_items for update
  using (
    exists (
      select 1 from public.estimates e
      where e.id = line_items.estimate_id and e.user_id = auth.uid()
    )
  );

drop policy if exists "Line items are deletable by estimate owner" on public.line_items;
create policy "Line items are deletable by estimate owner"
  on public.line_items for delete
  using (
    exists (
      select 1 from public.estimates e
      where e.id = line_items.estimate_id and e.user_id = auth.uid()
    )
  );

-- =====================================================
-- Public proposal access (read-only via share_token)
-- =====================================================
create or replace function public.get_public_proposal(p_share_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estimate public.estimates;
  v_profile public.profiles;
  v_items jsonb;
begin
  select * into v_estimate from public.estimates where share_token = p_share_token;
  if not found then
    return null;
  end if;

  select * into v_profile from public.profiles where id = v_estimate.user_id;

  select coalesce(jsonb_agg(to_jsonb(li) order by li.sort_order), '[]'::jsonb)
    into v_items
  from public.line_items li
  where li.estimate_id = v_estimate.id;

  return jsonb_build_object(
    'estimate', to_jsonb(v_estimate),
    'profile', to_jsonb(v_profile),
    'line_items', v_items
  );
end;
$$;

grant execute on function public.get_public_proposal(text) to anon, authenticated;

create or replace function public.accept_public_proposal(p_share_token text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
begin
  update public.estimates
    set status = 'accepted', updated_at = now()
    where share_token = p_share_token and status in ('draft', 'sent');
  get diagnostics v_count = row_count;
  return v_count > 0;
end;
$$;

grant execute on function public.accept_public_proposal(text) to anon, authenticated;

-- =====================================================
-- Storage bucket for plans and logos
-- =====================================================
insert into storage.buckets (id, name, public)
values ('plans', 'plans', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('logos', 'logos', true)
on conflict (id) do nothing;

-- Allow authenticated users to upload to their own folder (folder name = user id)
drop policy if exists "Authenticated users can upload plans" on storage.objects;
create policy "Authenticated users can upload plans"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'plans'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Anyone can read plans" on storage.objects;
create policy "Anyone can read plans"
  on storage.objects for select
  using (bucket_id = 'plans');

drop policy if exists "Authenticated users can upload logos" on storage.objects;
create policy "Authenticated users can upload logos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'logos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Anyone can read logos" on storage.objects;
create policy "Anyone can read logos"
  on storage.objects for select
  using (bucket_id = 'logos');
