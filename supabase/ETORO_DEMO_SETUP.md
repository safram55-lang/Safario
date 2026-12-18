# eToro Demo Edge Function – SAFARIO

This is a read-only Demo integration. It does not expose order placement or live-account endpoints.

## Files
- `supabase/migrations/202612140001_etoro_credentials.sql`: private credential table.
- `supabase/migrations/202612180001_safario_backups_realtime.sql`: automatic cloud snapshots (last 30 versions per user) and Realtime publication for cross-device sync.
- `supabase/functions/etoro-demo/index.ts`: authenticated Edge Function.

## Deploy prerequisites
1. Apply both migrations in `supabase/migrations/` in Supabase SQL Editor (credential storage and cloud backups/realtime).
2. In Edge Functions, deploy a function named `etoro-demo` with the source in `supabase/functions/etoro-demo/index.ts`.
3. Configure Edge Function secrets:
   - `SUPABASE_URL` (normally provided by Supabase)
   - `SUPABASE_SERVICE_ROLE_KEY` (server-side only; never in app code)
   - `ETORO_CREDENTIALS_ENCRYPTION_KEY` (32 random bytes, base64 encoded)
4. Keep JWT verification enabled. The function independently validates the caller's Supabase access token.
5. The app calls the function with a logged-in user's Supabase access token.

## API contract
POST JSON:
- `{"action":"connect","apiKey":"…","userKey":"…"}`: validates the keys against the Demo portfolio endpoint, encrypts them with AES-256-GCM, and stores them per authenticated user.
- `{"action":"portfolio"}`: decrypts that user's credentials server-side and returns the Demo portfolio.
- `{"action":"disconnect"}`: deletes that user's saved credentials.

Credentials are never returned by the function, never logged, and never stored in browser storage. The database table has RLS enabled and no client policies; only the service role used by the Edge Function can access it.

## Important
The encryption key must be generated securely and stored only as a Supabase Edge Function secret. Do not commit any real keys or secrets. This first version intentionally supports Demo portfolio reads only. Review eToro's current API terms and permitted use before distributing this integration to other users.
