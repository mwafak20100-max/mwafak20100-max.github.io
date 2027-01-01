/* استقبال رسائل صفحة التواصل (POST /contact/send) وتخزينها في D1 (جدول messages).
   حماية: حد أقصى ٣ رسائل في اليوم لكل زائر (بصمة IP مهشّرة)، وخانة مصيدة للسبام. */

const TYPES = ["suggestion", "problem", "complaint"];
const PER_DAY = 3;
const MAX_BODY = 2000;
const MAX_EMAIL = 120;

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex"
    }
  });
}

async function ipHash(ip) {
  const data = new TextEncoder().encode(ip + "|contact-v1");
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.DB) return json({ ok: false, error: "storage" }, 503);

  let d = null;
  try { d = await request.json(); } catch (e) { return json({ ok: false, error: "bad_json" }, 400); }
  if (!d || typeof d !== "object") return json({ ok: false, error: "bad_json" }, 400);

  const type = String(d.type || "").trim();
  const body = String(d.body || "").trim();
  const email = String(d.email || "").trim();
  const honey = String(d.website || "").trim();

  if (honey) return json({ ok: true });                       /* بوت: بنقول تمام ومش بنخزّن */
  if (TYPES.indexOf(type) === -1) return json({ ok: false, error: "type" }, 400);
  if (body.length < 3 || body.length > MAX_BODY) return json({ ok: false, error: "body" }, 400);
  if (email && (email.length > MAX_EMAIL || !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email))) {
    return json({ ok: false, error: "email" }, 400);
  }

  const ip = request.headers.get("cf-connecting-ip") || "";
  const ua = (request.headers.get("user-agent") || "").slice(0, 200);
  const iph = await ipHash(ip || "unknown");

  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS messages (" +
      "id INTEGER PRIMARY KEY AUTOINCREMENT, " +
      "type TEXT NOT NULL, " +
      "body TEXT NOT NULL, " +
      "email TEXT, " +
      "ip_hash TEXT, " +
      "ua TEXT, " +
      "created_at TEXT NOT NULL)"
  ).run();

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const counted = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM messages WHERE ip_hash = ? AND created_at >= ?"
  ).bind(iph, since).first();
  const before = counted && typeof counted.n === "number" ? counted.n : 0;
  if (before >= PER_DAY) return json({ ok: false, error: "rate", limit: PER_DAY }, 429);

  const now = new Date().toISOString();
  const res = await env.DB.prepare(
    "INSERT INTO messages (type, body, email, ip_hash, ua, created_at) VALUES (?, ?, ?, ?, ?, ?)"
  ).bind(type, body, email || null, iph, ua, now).run();

  const again = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM messages WHERE ip_hash = ? AND created_at >= ?"
  ).bind(iph, since).first();

  return json({
    ok: true,
    id: (res.meta && res.meta.last_row_id) || null,
    changes: (res.meta && res.meta.changes) || 0,
    today: again && typeof again.n === "number" ? again.n : null
  });
}

export async function onRequestGet() {
  return json({ ok: false, error: "method" }, 405);
}
