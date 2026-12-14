-- eToro Demo credentials: encrypted at the Edge Function before storage.
create table if not exists public.etoro_credentials (
  user_id uuid primary key references auth.users(id) on delete cascade,
  credentials_ciphertext text not null,
  credentials_iv text not null,
  environment text not null default 'demo' check (environment = 'demo'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.etoro_credentials enable row level security;
-- Deliberately create no client-facing policies. Only the Edge Function's
-- service-role client may read/write this table. Never expose service role key.
revoke all on public.etoro_credentials from anon, authenticated;
grant all on public.etoro_credentials to service_role;
