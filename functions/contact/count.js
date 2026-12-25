/* GET /contact/count — بيرجع عدد الطلبات بس (رقم)، من غير أي بيانات. */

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

export async function onRequestGet(context) {
  const { env } = context;
  if (!env.DB) return json({ ok: false, error: "storage" }, 503);
  try {
    const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM messages").first();
    const n = row && typeof row.n !== "undefined" ? Number(row.n) : 0;
    return json({ ok: true, count: isFinite(n) ? n : 0 });
  } catch (e) {
    return json({ ok: false, error: "db" }, 500);
  }
}
