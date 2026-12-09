# SAFARIO – cloud sync setup

The cloud database schema is in `supabase/schema.sql`.

## Supabase project setup

1. Create a Supabase project in your own account.
2. Open **SQL Editor** in the Supabase dashboard.
3. Open `supabase/schema.sql` from this repository, copy its full contents, paste into SQL Editor, and run it.
4. Open **Project Settings → API** (or **Data API**) and copy:
   - Project URL
   - Publishable key (or legacy anon/public key)
5. Do not share or put the `service_role` / secret key in the app. It bypasses row-level security.

## Security model

The `public.safario_data` table stores one JSON document per authenticated user. Row Level Security is enabled and policies restrict reads and writes to the row whose `user_id` equals `auth.uid()`.

## Important migration note

Existing SAFARIO data is currently stored locally in each browser/device. Do not uninstall the Android app or clear browser data before exporting a SAFARIO backup. The cloud sync integration must import local data into the signed-in user's cloud row before replacing local state.
