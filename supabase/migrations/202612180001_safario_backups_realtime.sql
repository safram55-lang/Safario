-- SAFARIO cloud safety backups and realtime sync.
-- Apply through Supabase migrations / SQL Editor before relying on cloud restore.

create table if not exists public.safario_backups (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  data jsonb not null,
  saved_at timestamptz not null default now()
);

create index if not exists safario_backups_user_saved_at_idx
  on public.safario_backups (user_id, saved_at desc);

alter table public.safario_backups enable row level security;

drop policy if exists "Users can read their own SAFARIO backups" on public.safario_backups;
create policy "Users can read their own SAFARIO backups"
  on public.safario_backups for select
  to authenticated
  using (auth.uid() = user_id);

revoke all on public.safario_backups from anon, authenticated;
grant select on public.safario_backups to authenticated;
grant all on public.safario_backups to service_role;

create or replace function public.backup_safario_data_before_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.data is distinct from new.data then
    insert into public.safario_backups (user_id, data, saved_at)
    values (old.user_id, old.data, coalesce(old.updated_at, now()));

    delete from public.safario_backups
    where user_id = old.user_id
      and id not in (
        select id
        from public.safario_backups
        where user_id = old.user_id
        order by saved_at desc, id desc
        limit 30
      );
  end if;
  return new;
end;
$$;

drop trigger if exists safario_data_backup_before_update on public.safario_data;
create trigger safario_data_backup_before_update
before update on public.safario_data
for each row execute function public.backup_safario_data_before_update();

-- Realtime subscriptions are used to propagate changes to other signed-in devices.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'safario_data'
     ) then
    alter publication supabase_realtime add table public.safario_data;
  end if;
end $$;
