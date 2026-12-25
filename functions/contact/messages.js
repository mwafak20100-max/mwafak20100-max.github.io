/* قراءة الطلبات المحفوظة (GET /contact/messages) وحذف طلب واحد (DELETE /contact/messages?id=..).
   المسار مقفول بمفتاح سري في متغير البيئة MSG_KEY. لو المتغير مش مضبوط، المسار مايشتغلش خالص. */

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

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

function keyFrom(request) {
  const u = new URL(request.url);
  return request.headers.get("x-msg-key") || u.searchParams.get("key") || "";
}

async function guard(context) {
  const { request, env } = context;
  const secret = env.MSG_KEY;
  if (!secret) return json({ ok: false, error: "not_configured" }, 503);
  if (!safeEqual(keyFrom(request), secret)) return json({ ok: false, error: "auth" }, 401);
  if (!env.DB) return json({ ok: false, error: "storage" }, 503);
  return null;
}

export async function onRequestGet(context) {
  const blocked = await guard(context);
  if (blocked) return blocked;
  const { request, env } = context;
  const u = new URL(request.url);

  let limit = parseInt(u.searchParams.get("limit") || "50", 10);
  if (!Number.isFinite(limit) || limit < 1) limit = 50;
  if (limit > 200) limit = 200;
  const after = parseInt(u.searchParams.get("after") || "0", 10) || 0;

  try {
    const stmt = after
      ? env.DB.prepare("SELECT id, type, body, email, ua, created_at FROM messages WHERE id > ? ORDER BY id DESC LIMIT ?").bind(after, limit)
      : env.DB.prepare("SELECT id, type, body, email, ua, created_at FROM messages ORDER BY id DESC LIMIT ?").bind(limit);
    const res = await stmt.all();
    const rows = (res && res.results) || [];
    return json({ ok: true, count: rows.length, messages: rows });
  } catch (e) {
    return json({ ok: false, error: "query" }, 500);
  }
}

export async function onRequestDelete(context) {
  const blocked = await guard(context);
  if (blocked) return blocked;
  const { request, env } = context;
  const u = new URL(request.url);
  const id = parseInt(u.searchParams.get("id") || "0", 10);
  if (!id) return json({ ok: false, error: "id" }, 400);
  try {
    const r = await env.DB.prepare("DELETE FROM messages WHERE id = ?").bind(id).run();
    return json({ ok: true, id: id, changes: (r.meta && r.meta.changes) || 0 });
  } catch (e) {
    return json({ ok: false, error: "query" }, 500);
  }
}

export async function onRequestPost() {
  return json({ ok: false, error: "method" }, 405);
}
