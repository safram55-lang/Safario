import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

function fromBase64(value: string): Uint8Array {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}
function toBase64(value: Uint8Array): string {
  let binary = "";
  value.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
}
async function encryptionKey(): Promise<CryptoKey> {
  const raw = Deno.env.get("ETORO_CREDENTIALS_ENCRYPTION_KEY");
  if (!raw) throw new Error("Missing encryption configuration");
  const bytes = fromBase64(raw);
  if (bytes.length !== 32) throw new Error("Encryption key must be 32 bytes");
  return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
}
async function encryptCredentials(apiKey: string, userKey: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify({ apiKey, userKey }));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await encryptionKey(), plaintext);
  return { credentials_ciphertext: toBase64(new Uint8Array(encrypted)), credentials_iv: toBase64(iv) };
}
async function decryptCredentials(ciphertext: string, iv: string) {
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(iv) },
    await encryptionKey(),
    fromBase64(ciphertext),
  );
  return JSON.parse(new TextDecoder().decode(decrypted)) as { apiKey: string; userKey: string };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Přihlášení je povinné." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) return json({ error: "Server není nakonfigurován." }, 500);

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const token = authHeader.slice("Bearer ".length);
    const { data: userData, error: userError } = await admin.auth.getUser(token);
    if (userError || !userData.user) return json({ error: "Neplatné přihlášení." }, 401);
    const userId = userData.user.id;

    const body = await req.json().catch(() => ({}));
    const action = body?.action;

    if (action === "status") {
      const { data: row, error: readError } = await admin
        .from("etoro_credentials")
        .select("user_id")
        .eq("user_id", userId)
        .maybeSingle();
      if (readError) throw new Error("Credential lookup failed");
      return json({ connected: Boolean(row), environment: "demo" });
    }

    if (action === "connect") {
      const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
      const userKey = typeof body.userKey === "string" ? body.userKey.trim() : "";
      if (!apiKey || !userKey || apiKey.length > 500 || userKey.length > 500) {
        return json({ error: "Doplňte platný eToro API Key a User Key." }, 400);
      }

      // Validate against the read-only Demo portfolio endpoint before storing.
      const check = await fetch("https://public-api.etoro.com/api/v1/trading/info/demo/portfolio", {
        method: "GET",
        headers: {
          "x-api-key": apiKey,
          "x-user-key": userKey,
          "x-request-id": crypto.randomUUID(),
          "Accept": "application/json",
        },
      });
      if (!check.ok) {
        // Do not return provider response bodies that might contain sensitive data.
        return json({ error: check.status === 401 || check.status === 403
          ? "eToro klíče nebyly přijaty. Ověř Demo prostředí a oprávnění Read."
          : `eToro vrátilo chybu (${check.status}). Zkus to později.` }, 400);
      }
      const encrypted = await encryptCredentials(apiKey, userKey);
      const { error: saveError } = await admin.from("etoro_credentials").upsert({
        user_id: userId,
        ...encrypted,
        environment: "demo",
        updated_at: new Date().toISOString(),
      });
      if (saveError) {
        console.error("eToro credential save failed:", saveError.message);
        return json({ error: "Ověření proběhlo, ale bezpečné uložení se nezdařilo." }, 500);
      }
      return json({ connected: true, environment: "demo", message: "eToro Demo účet byl ověřen a bezpečně uložen." });
    }

    if (action === "portfolio") {
      const { data: row, error: readError } = await admin
        .from("etoro_credentials")
        .select("credentials_ciphertext, credentials_iv")
        .eq("user_id", userId)
        .maybeSingle();
      if (readError) throw new Error("Credential lookup failed");
      if (!row) return json({ error: "eToro účet zatím není propojen." }, 404);

      const credentials = await decryptCredentials(row.credentials_ciphertext, row.credentials_iv);
      const response = await fetch("https://public-api.etoro.com/api/v1/trading/info/demo/portfolio", {
        method: "GET",
        headers: {
          "x-api-key": credentials.apiKey,
          "x-user-key": credentials.userKey,
          "x-request-id": crypto.randomUUID(),
          "Accept": "application/json",
        },
      });
      if (!response.ok) return json({ error: `Načtení eToro Demo portfolia selhalo (${response.status}).` }, 502);
      const portfolio = await response.json();

      // Read the account P&L separately: the official guide defines equity,
      // available cash and invested capital from this endpoint's fields.
      const pnlResponse = await fetch("https://public-api.etoro.com/api/v1/trading/info/demo/pnl", {
        method: "GET",
        headers: {
          "x-api-key": credentials.apiKey,
          "x-user-key": credentials.userKey,
          "x-request-id": crypto.randomUUID(),
          "Accept": "application/json",
        },
      });
      if (!pnlResponse.ok) {
        return json({ error: `Načtení eToro Demo P&L selhalo (${pnlResponse.status}).` }, 502);
      }
      const pnl = await pnlResponse.json();
      return json({ connected: true, environment: "demo", portfolio, pnl, fetchedAt: new Date().toISOString() });
    }

    if (action === "disconnect") {
      const { error } = await admin.from("etoro_credentials").delete().eq("user_id", userId);
      if (error) throw new Error("Credential deletion failed");
      return json({ connected: false, message: "eToro účet byl odpojen." });
    }

    return json({ error: "Neznámá akce." }, 400);
  } catch (error) {
    console.error("eToro Edge Function error:", error instanceof Error ? error.message : "unknown");
    return json({ error: "Interní chyba propojení eToro." }, 500);
  }
});
