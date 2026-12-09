-- SAFARIO cloud sync schema
-- Run this once in Supabase SQL Editor.
create table if not exists public.safario_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.safario_data enable row level security;

drop policy if exists "Users can read their own SAFARIO data" on public.safario_data;
create policy "Users can read their own SAFARIO data"
  on public.safario_data for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own SAFARIO data" on public.safario_data;
create policy "Users can insert their own SAFARIO data"
  on public.safario_data for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own SAFARIO data" on public.safario_data;
create policy "Users can update their own SAFARIO data"
  on public.safario_data for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create or replace function public.set_safario_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists safario_data_updated_at on public.safario_data;
create trigger safario_data_updated_at
before update on public.safario_data
for each row execute function public.set_safario_updated_at();
