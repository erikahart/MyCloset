-- My Closet — full database setup.
-- Paste this whole file into Supabase → SQL Editor → Run, on a NEW project.
-- Safe to re-run.

create extension if not exists "pgcrypto";

-- =====================================================================
-- profiles
-- The FIRST account created becomes the closet owner. Everyone after that
-- (shoppers who sign in with an email code to reserve/claim) is a shopper.
-- =====================================================================
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  shop_name    text default 'My Closet',
  pickup_info  text,           -- shown on the shop: where/when pickup happens
  home_place   text,           -- e.g. "Columbus, Ohio" — weather fallback
  home_lat     double precision,
  home_lon     double precision,
  is_owner     boolean not null default false,
  created_at   timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  owner_exists boolean;
begin
  select exists(select 1 from public.profiles where is_owner) into owner_exists;
  insert into public.profiles (id, display_name, is_owner)
  values (new.id, new.raw_user_meta_data->>'display_name', not owner_exists)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- closet_items
-- status:
--   closet  = in my closet, available for outfit suggestions
--   resell  = listed for sale on the shop
--   donate  = listed free on the shop
--   sold / donated = gone (kept for history)
-- =====================================================================
do $$ begin
  create type closet_status as enum ('closet', 'resell', 'donate', 'sold', 'donated');
exception when duplicate_object then null; end $$;

create table if not exists public.closet_items (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  title         text not null,
  category      text not null,          -- Tops, Bottoms, Dresses, Outerwear, Shoes, Bags, Accessories, Activewear…
  subcategory   text,                   -- e.g. "Cardigan", "Ankle boots"
  colors        text[] not null default '{}',
  pattern       text,
  material      text,
  brand         text,
  size          text,
  seasons       text[] not null default '{}',   -- spring, summer, fall, winter
  warmth        smallint check (warmth between 1 and 5),     -- 1 = very light, 5 = very warm
  formality     smallint check (formality between 1 and 5),  -- 1 = loungewear, 5 = black tie
  occasions     text[] not null default '{}',
  condition     text,
  notes         text,
  image_path    text,                   -- path in the closet-photos bucket
  status        closet_status not null default 'closet',
  price         numeric(10,2),          -- asking price when status = resell
  shop_description text,
  favorite      boolean not null default false,
  times_worn    integer not null default 0,
  last_worn     date,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists closet_items_user_idx on public.closet_items(user_id, status);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists closet_items_touch on public.closet_items;
create trigger closet_items_touch before update on public.closet_items
  for each row execute function public.touch_updated_at();

-- =====================================================================
-- outfit_log — outfits you actually wore (helps the AI avoid repeats)
-- =====================================================================
create table if not exists public.outfit_log (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  item_ids   uuid[] not null,
  event      text,
  weather    text,
  worn_on    date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists outfit_log_user_idx on public.outfit_log(user_id, worn_on desc);

-- =====================================================================
-- requests — shoppers reserving (resell) or claiming (donate) an item
-- =====================================================================
create table if not exists public.requests (
  id             uuid primary key default gen_random_uuid(),
  item_id        uuid not null references public.closet_items(id) on delete cascade,
  customer_id    uuid not null references auth.users(id) on delete cascade,
  customer_email text,
  customer_name  text,
  note           text,
  kind           text not null check (kind in ('buy', 'claim')),
  status         text not null default 'pending'
                 check (status in ('pending', 'confirmed', 'declined', 'completed')),
  created_at     timestamptz not null default now()
);
create index if not exists requests_item_idx on public.requests(item_id);

-- When a request is completed, mark the item sold / donated automatically.
create or replace function public.finish_request()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'completed' and old.status is distinct from 'completed' then
    update public.closet_items
       set status = (case when new.kind = 'buy' then 'sold' else 'donated' end)::closet_status
     where id = new.item_id;
  end if;
  return new;
end;
$$;

drop trigger if exists requests_finish on public.requests;
create trigger requests_finish after update on public.requests
  for each row execute function public.finish_request();

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.profiles     enable row level security;
alter table public.closet_items enable row level security;
alter table public.outfit_log   enable row level security;
alter table public.requests     enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "own items" on public.closet_items;
create policy "own items" on public.closet_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own outfit log" on public.outfit_log;
create policy "own outfit log" on public.outfit_log
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Is this item on the shop for this kind of request? (security definer so
-- shoppers can check without being able to read the closet table itself)
create or replace function public.item_open_for(p_item uuid, p_kind text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.closet_items i
    where i.id = p_item
      and ((p_kind = 'buy' and i.status = 'resell') or (p_kind = 'claim' and i.status = 'donate'))
  );
$$;

-- Shoppers: create a request only for themselves, only on items that are on the shop.
drop policy if exists "shopper creates request" on public.requests;
create policy "shopper creates request" on public.requests
  for insert with check (
    auth.uid() = customer_id
    and status = 'pending'
    and public.item_open_for(item_id, kind)
  );

drop policy if exists "shopper reads own requests" on public.requests;
create policy "shopper reads own requests" on public.requests
  for select using (auth.uid() = customer_id);

-- Owner: see and manage requests on their own items.
drop policy if exists "owner reads requests" on public.requests;
create policy "owner reads requests" on public.requests
  for select using (exists (select 1 from public.closet_items i where i.id = item_id and i.user_id = auth.uid()));

drop policy if exists "owner updates requests" on public.requests;
create policy "owner updates requests" on public.requests
  for update using (exists (select 1 from public.closet_items i where i.id = item_id and i.user_id = auth.uid()));

-- =====================================================================
-- Storage: closet photos
-- Public bucket so shop photos load for everyone. File names are random
-- UUIDs, so closet photos can't be guessed or browsed.
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('closet-photos', 'closet-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "upload own closet photos" on storage.objects;
create policy "upload own closet photos" on storage.objects
  for insert with check (bucket_id = 'closet-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "update own closet photos" on storage.objects;
create policy "update own closet photos" on storage.objects
  for update using (bucket_id = 'closet-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "delete own closet photos" on storage.objects;
create policy "delete own closet photos" on storage.objects
  for delete using (bucket_id = 'closet-photos' and (storage.foldername(name))[1] = auth.uid()::text);
