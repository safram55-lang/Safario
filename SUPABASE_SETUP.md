# SAFARIO – Supabase cloud connection

The app is being prepared to use Supabase Auth and the per-user `public.safario_data` row.

## Required one-time setup

1. Create a Supabase project in the owner's account.
2. Run `supabase/schema.sql` in Supabase SQL Editor.
3. Copy the Project URL and publishable key (legacy anon/public key is also supported).
4. Add these GitHub Actions repository secrets:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Use the same values as build environment variables for local builds.

Never use the `service_role` key in a browser/mobile app and never commit real credentials.

## Data migration

Existing app data is stored locally. Export a SAFARIO backup from every device before migration. On a user's first login, their local data can be uploaded to their cloud row. If a cloud row already exists, it should be loaded rather than overwritten. RLS in `supabase/schema.sql` restricts each account to its own row.

Cloud sync is not active until a Supabase project is created, the schema is run, and the two public configuration values are added to the build environment.
