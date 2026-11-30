-- My Closet — saved looks for the Outfit Picker. Run once in Supabase → SQL Editor. Safe to re-run.
create table if not exists public.saved_looks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  item_ids   uuid[] not null,
  created_at timestamptz not null default now()
);
create index if not exists saved_looks_user_idx on public.saved_looks(user_id, created_at desc);
alter table public.saved_looks enable row level security;

drop policy if exists "own saved looks" on public.saved_looks;
create policy "own saved looks" on public.saved_looks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant all on public.saved_looks to authenticated, service_role;
