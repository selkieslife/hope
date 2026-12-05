// Selkie's Cake Desk media worker.
//
// Called only by the database (pg_net) with {job_id, token}. Every call is
// authorised by a one-time job token that the database checks; nothing else
// is accepted. It never decodes or transforms pixels: images are decoded and
// re-encoded (metadata stripped) by the desk before upload, and the database
// checks each file's header, size and checksum before queueing it here.
//
// Jobs:
//   store_variant  - assemble uploaded chunks, write to the private bucket
//   publish_media  - copy a media item's derivatives to the public bucket
//   verify         - check the public catalogue, the public files and the page
//   import_url     - fetch an https image link safely, hand bytes to the desk

import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

const PRIVATE_BUCKET = "cake-media";
const PUBLIC_BUCKET = "cakes";
const IMPORT_MAX = 15 * 1024 * 1024;
const IMPORT_TYPES = ["image/jpeg", "image/png", "image/webp"];

type Json = Record<string, unknown>;

async function worker(job: string, token: string, op: string, data: Json = {}) {
  const { data: out, error } = await db.rpc("cake_desk_worker", {
    p_job: job, p_token: token, p_op: op, p_data: data,
  });
  if (error) throw new Error(`worker rpc ${op}: ${error.message}`);
  return out as Json;
}

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToB64(bytes: Uint8Array): string {
  let s = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    s += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(s);
}

async function sha256hex(bytes: Uint8Array): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---------------------------------------------------------------- store
async function storeVariant(job: string, token: string, c: Json) {
  const parts = Number(c.parts);
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (let p = 0; p < parts; p++) {
    const r = await worker(job, token, "chunk", { part: p });
    if (!r.ok || typeof r.b64 !== "string") throw new Error(`missing part ${p}`);
    const b = b64ToBytes((r.b64 as string).replace(/\s+/g, ""));
    chunks.push(b);
    total += b.length;
  }
  const all = new Uint8Array(total);
  let off = 0;
  for (const b of chunks) { all.set(b, off); off += b.length; }
  if (total !== Number(c.bytes)) throw new Error("byte count mismatch");
  if ((await sha256hex(all)) !== c.sha256) throw new Error("checksum mismatch");
  const { error } = await db.storage.from(PRIVATE_BUCKET).upload(String(c.path), all, {
    contentType: String(c.mime), upsert: true, cacheControl: "31536000",
  });
  if (error) throw Object.assign(new Error(`storage: ${error.message}`), { retryable: true });
  await worker(job, token, "done", { path: c.path });
}

// -------------------------------------------------------------- publish
async function publishMedia(job: string, token: string, c: Json) {
  const items = (c.items as Json[]) ?? [];
  const pub: Record<string, string> = {};
  for (const it of items) {
    const { data: blob, error } = await db.storage.from(PRIVATE_BUCKET).download(String(it.from));
    if (error || !blob) throw Object.assign(new Error(`download ${it.from}: ${error?.message}`), { retryable: true });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const up = await db.storage.from(PUBLIC_BUCKET).upload(String(it.to), bytes, {
      contentType: String(it.mime), upsert: true, cacheControl: "31536000",
    });
    if (up.error) throw Object.assign(new Error(`upload ${it.to}: ${up.error.message}`), { retryable: true });
    pub[String(it.variant)] = String(it.to);
  }
  await worker(job, token, "done", { public: pub });
}

// --------------------------------------------------------------- verify
async function verify(job: string, token: string, c: Json) {
  const checks: Json = {};
  let ok = true;
  const env = String(c.env);

  // 1. The catalogue the public page reads includes this cake at this revision.
  const catRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/cake_catalogue`, {
    method: "POST",
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_env: env, p_preview: env === "staging" ? c.preview : null }),
  });
  const cat = catRes.ok ? await catRes.json() : null;
  const list = (cat?.commissions ?? []) as Json[];
  const found = list.find((x) => x.anchor === c.anchor);
  checks.catalogue = { status: catRes.status, revision: cat?.revision ?? null, listed: Boolean(found) };
  if (c.is_live !== false && !found) ok = false;
  if (c.hero) {
    checks.hero = { listed: cat?.hero?.anchor === c.anchor };
    if (cat?.hero?.anchor !== c.anchor) ok = false;
  }

  // 2. Every public file answers 200 through the CDN.
  const files: Json[] = [];
  for (const url of (c.urls as string[]) ?? []) {
    let status = 0;
    for (let attempt = 0; attempt < 3 && status !== 200; attempt++) {
      if (attempt) await new Promise((r) => setTimeout(r, 1500 * attempt));
      try {
        const r = await fetch(url, { method: "HEAD" });
        status = r.status;
      } catch { status = -1; }
    }
    files.push({ url, status });
    if (status !== 200) ok = false;
  }
  checks.files = files;

  // 3. The public page answers and carries the live gallery loader.
  try {
    const pageUrl = String(c.site_url);
    const r = await fetch(pageUrl, { headers: { "user-agent": "SelkiesCakeDesk-verify/1" } });
    const html = r.ok ? await r.text() : "";
    const marker = html.includes("data-cake-catalogue");
    checks.page = { url: pageUrl, status: r.status, loader: marker };
    if (r.status !== 200 || !marker) ok = false;
  } catch (e) {
    checks.page = { error: String(e) };
    ok = false;
  }
  checks.at = new Date().toISOString();
  await worker(job, token, "done", { ok, checks });
}

// --------------------------------------------------------------- import
function isPrivateIp(ip: string): boolean {
  if (ip.includes(":")) {
    const v = ip.toLowerCase();
    return v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80") ||
      v.startsWith("::ffff:") || v.startsWith("64:ff9b") || v.startsWith("2001:db8");
  }
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => Number.isNaN(n))) return true;
  const [a, b] = p;
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19)) || a >= 224;
}

async function assertPublicHost(u: URL) {
  if (u.protocol !== "https:") throw new Error("Only https links can be imported");
  if (u.port && u.port !== "443") throw new Error("Only the standard https port is allowed");
  if (u.username || u.password) throw new Error("Links with credentials are not allowed");
  const host = u.hostname;
  if (/^[\d.]+$/.test(host) || host.includes(":") || host === "localhost" || host.endsWith(".local") ||
      host.endsWith(".internal") || host.endsWith(".supabase.co") || !host.includes(".")) {
    throw new Error("That host cannot be imported from");
  }
  const addrs: string[] = [];
  for (const t of ["A", "AAAA"] as const) {
    try { addrs.push(...(await Deno.resolveDns(host, t))); } catch { /* none */ }
  }
  if (!addrs.length) throw new Error("Could not resolve that host");
  if (addrs.some(isPrivateIp)) throw new Error("That host points at a private address");
}

async function importUrl(job: string, token: string, c: Json) {
  let url = new URL(String(c.url));
  let res: Response | null = null;
  for (let hop = 0; hop < 4; hop++) {
    await assertPublicHost(url);
    res = await fetch(url, { redirect: "manual", headers: { accept: "image/*", "user-agent": "SelkiesCakeDesk/1 (+https://www.selkies.in)" } });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      url = new URL(res.headers.get("location")!, url);
      continue;
    }
    break;
  }
  if (!res || res.status !== 200) throw new Error(`The link answered ${res?.status ?? "nothing"}`);
  const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (!IMPORT_TYPES.includes(type)) throw new Error(`Not a JPEG, PNG or WebP image (${type || "unknown type"})`);
  const reader = res.body!.getReader();
  const parts: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > IMPORT_MAX) throw new Error("Image is over 15 MB");
    parts.push(value);
  }
  const all = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { all.set(p, off); off += p.length; }
  const CH = 500_000;
  for (let i = 0, n = 0; i < all.length; i += CH, n++) {
    await worker(job, token, "put_chunk", { part: n, b64: bytesToB64(all.subarray(i, i + CH)) });
  }
  await worker(job, token, "done", { mime: type, bytes: total });
}

// ---------------------------------------------------------------- serve
Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Not found", { status: 404 });
  let body: Json;
  try { body = await req.json(); } catch { return new Response("Bad request", { status: 400 }); }
  const job = String(body.job_id ?? "");
  const token = String(body.token ?? "");
  if (!/^[0-9a-f-]{36}$/.test(job) || !/^[0-9a-f]{48}$/.test(token)) {
    return new Response("Forbidden", { status: 403 });
  }
  let claim: Json;
  try {
    claim = await worker(job, token, "claim");
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e) }), { status: 500 });
  }
  if (!claim.ok) return new Response(JSON.stringify(claim), { status: 403 });

  try {
    switch (claim.kind) {
      case "store_variant": await storeVariant(job, token, claim); break;
      case "publish_media": await publishMedia(job, token, claim); break;
      case "verify": await verify(job, token, claim); break;
      case "import_url": await importUrl(job, token, claim); break;
      default: throw new Error("unknown job kind");
    }
    return new Response(JSON.stringify({ ok: true }), { headers: { "content-type": "application/json" } });
  } catch (e) {
    const err = e as Error & { retryable?: boolean };
    try { await worker(job, token, "fail", { error: err.message ?? String(e), retryable: Boolean(err.retryable) }); } catch { /* ignore */ }
    return new Response(JSON.stringify({ ok: false, error: err.message }), { status: 500 });
  }
});
