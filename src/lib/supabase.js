import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Invalid/missing cloud configuration must never prevent the app UI from loading.
let client = null;
if (url && publishableKey) {
  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:') {
      client = createClient(url, publishableKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
    }
  } catch (error) {
    console.error('SAFARIO: neplatná konfigurace cloudu.', error);
  }
}

export const supabase = client;
