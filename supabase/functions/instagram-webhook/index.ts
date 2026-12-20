// Instagram DMs -> Decorique CRM leads.
//
// Meta calls this URL for every Instagram message sent to the business account. Each message is
// stored in inbox_messages; the first message from someone with no open order becomes a new Lead
// (source Instagram) through public.ingest_instagram() in sql/crm-v3.sql.
//
// Secrets (Supabase > Edge Functions > Secrets):
//   IG_VERIFY_TOKEN   any long random string; paste the same value in the Meta app's webhook settings
//   IG_APP_SECRET     Meta app > App settings > Basic > App secret (used to check every request is from Meta)
//   IG_ACCESS_TOKEN   optional: Instagram user access token, so leads get the sender's name and @handle
//   IG_API_VERSION    optional, default v23.0
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.
//
// Deploy without JWT checks (Meta cannot send one): supabase functions deploy instagram-webhook --no-verify-jwt

import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const VERIFY = Deno.env.get("IG_VERIFY_TOKEN") ?? "";
const SECRET = Deno.env.get("IG_APP_SECRET") ?? "";
const TOKEN = Deno.env.get("IG_ACCESS_TOKEN") ?? "";
const VERSION = Deno.env.get("IG_API_VERSION") ?? "v23.0";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

const enc = new TextEncoder();
async function validSignature(raw: string, header: string | null): Promise<boolean> {
  if (!SECRET || !header?.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey("raw", enc.encode(SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(raw)));
  const hex = Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
  const got = header.slice(7);
  if (got.length !== hex.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ got.charCodeAt(i);
  return diff === 0;
}

const profiles = new Map<string, { name?: string; username?: string }>();
async function profile(id: string) {
  if (!TOKEN) return {};
  if (profiles.has(id)) return profiles.get(id)!;
  try {
    const r = await fetch(`https://graph.instagram.com/${VERSION}/${encodeURIComponent(id)}?fields=name,username&access_token=${encodeURIComponent(TOKEN)}`);
    const p = r.ok ? await r.json() : {};
    profiles.set(id, p);
    return p;
  } catch {
    return {};
  }
}

Deno.serve(async (req) => {
  const url = new URL(req.url);

  // 1. Meta checks the URL once when you save the webhook
  if (req.method === "GET") {
    const ok = url.searchParams.get("hub.mode") === "subscribe" && VERIFY && url.searchParams.get("hub.verify_token") === VERIFY;
    return ok ? new Response(url.searchParams.get("hub.challenge") ?? "", { status: 200 }) : new Response("forbidden", { status: 403 });
  }
  if (req.method !== "POST") return new Response("method not allowed", { status: 405 });

  // 2. every event: check it really came from Meta
  const raw = await req.text();
  if (!(await validSignature(raw, req.headers.get("x-hub-signature-256")))) {
    return new Response("bad signature", { status: 401 });
  }
  let body: any;
  try { body = JSON.parse(raw); } catch { return new Response("bad json", { status: 400 }); }
  if (body?.object !== "instagram") return new Response("ignored", { status: 200 });

  for (const entry of body.entry ?? []) {
    const ownId = String(entry.id ?? "");
    for (const ev of entry.messaging ?? []) {
      const m = ev.message;
      if (!m || m.is_deleted || m.is_unsupported) continue;
      const echo = !!m.is_echo || String(ev.sender?.id) === ownId;   // messages the team sent from the app
      const other = String(echo ? ev.recipient?.id : ev.sender?.id ?? "");
      if (!other) continue;
      const p = echo ? {} : await profile(other);
      const att = (m.attachments ?? [])[0]?.payload?.url ?? null;
      const { error } = await db.rpc("ingest_instagram", {
        p_external_id: m.mid ?? null,
        p_sender_id: other,
        p_sender_name: (p as any).name ?? null,
        p_sender_handle: (p as any).username ?? null,
        p_body: m.text ?? (m.reply_to?.story ? "(replied to a story)" : null),
        p_attachment: att,
        p_direction: echo ? "out" : "in",
        p_at: ev.timestamp ? new Date(Number(ev.timestamp)).toISOString() : null,
      });
      if (error) console.error("ingest failed", error.message);
    }
  }
  // always 200 quickly, or Meta retries and eventually disables the webhook
  return new Response("ok", { status: 200 });
});
