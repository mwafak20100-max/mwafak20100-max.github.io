/* Shared helpers for the AI tools under /ai/.
 *
 * Privacy rules for this file:
 *   - the visitor's text is never written to the database, a log or a cache;
 *   - the only thing stored is a counter: the UTC day, a salted-per-day hash of
 *     the visitor's IP, and how many runs it has used. The hash cannot be
 *     reversed into an address, and a new day makes yesterday's hash useless.
 *
 * Quota rules:
 *   - Workers AI on this account has a free daily allowance shared by every
 *     project, so the tool has a site-wide daily cap as well as a per-visitor
 *     cap. When either is reached the caller answers with a plain message.
 */

export const MAX_SUMMARY_CHARS = 4000;
export const MAX_TRANSLATE_CHARS = 2000;
/* Each tool has its own daily caps. The summary is cheap, the translation
   runs on a bigger model, so it gets a much smaller share of the account's
   free daily neurons. */
export const LIMITS = {
  summarize: { perVisitor: 10, site: 150 },
  translate: { perVisitor: 5, site: 40 }
};
export const MAX_BODY_BYTES = 24000;

const SITE_HOSTS = ["tools-library.pages.dev", "mwafak-tools.pages.dev"];

/* Two models, cheapest first. The second is only tried when the first fails
   or answers with nothing, so a model retirement does not kill the tool. */
const MODELS = [
  "@cf/openai/gpt-oss-20b",
  "@cf/meta/llama-3.1-8b-instruct",
  "@cf/meta/llama-3.2-3b-instruct"
];

const memCounters = new Map(); /* fallback when the database is unavailable */
let schemaReady = false;

export function reply(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
      "x-content-type-options": "nosniff"
    }
  });
}

export function fail(error, status = 400, message = "") {
  return reply({ ok: false, error: error, message: message }, status);
}

/* Only this site may spend the quota from a browser. A request with no Origin
   header (curl, a monitor, a server) is allowed, because it cannot come from
   another site's page. */
export function originAllowed(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const host = new URL(origin).hostname.toLowerCase();
    return SITE_HOSTS.indexOf(host) >= 0;
  } catch (e) {
    return false;
  }
}

export function clientIp(request) {
  return request.headers.get("cf-connecting-ip") || "";
}

export function dayKey(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

export async function visitorKey(ip, day) {
  const data = new TextEncoder().encode(day + "|ai-tools|" + ip);
  const digest = await crypto.subtle.digest("SHA-256", data);
  const bytes = new Uint8Array(digest).slice(0, 10);
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, "0");
  return out;
}

export function cleanText(value, max) {
  if (typeof value !== "string") return "";
  /* Strip control characters except newline and tab, collapse 3+ blank lines. */
  const text = value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text.length > max ? "" : text;
}

export async function readBody(request) {
  const length = parseInt(request.headers.get("content-length") || "0", 10);
  if (length && length > MAX_BODY_BYTES) return { error: "too_long" };
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return { error: "too_long" };
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return { error: "empty" };
    return { data: data };
  } catch (e) {
    return { error: "empty" };
  }
}

async function ensureSchema(db) {
  if (schemaReady) return;
  await db.prepare(
    "CREATE TABLE IF NOT EXISTS ai_usage (day TEXT NOT NULL, who TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, who))"
  ).run();
  schemaReady = true;
}

async function count(db, day, who) {
  const row = await db.prepare("SELECT n FROM ai_usage WHERE day = ? AND who = ?")
    .bind(day, who).first();
  return row && row.n ? row.n : 0;
}

async function bump(db, day, who) {
  await db.prepare(
    "INSERT INTO ai_usage (day, who, n) VALUES (?, ?, 1) ON CONFLICT(day, who) DO UPDATE SET n = n + 1"
  ).bind(day, who).run();
}

/* Returns { ok: true, left } or { ok: false, error: "rate" | "quota" }. */
export async function takeQuota(env, request, kind = "summarize") {
  const caps = LIMITS[kind] || LIMITS.summarize;
  const day = dayKey();
  const ip = clientIp(request) || "unknown";
  const who = kind + ":" + (await visitorKey(ip, day));
  const siteWho = kind + ":*";
  const db = env && env.DB;

  if (!db) {
    const site = memCounters.get(day + "|" + siteWho) || 0;
    if (site >= caps.site) return { ok: false, error: "quota" };
    const mine = memCounters.get(day + "|" + who) || 0;
    if (mine >= caps.perVisitor) return { ok: false, error: "rate" };
    memCounters.set(day + "|" + siteWho, site + 1);
    memCounters.set(day + "|" + who, mine + 1);
    return { ok: true, left: caps.perVisitor - mine - 1 };
  }

  try {
    await ensureSchema(db);
    const site = await count(db, day, siteWho);
    if (site >= caps.site) return { ok: false, error: "quota" };
    const mine = await count(db, day, who);
    if (mine >= caps.perVisitor) return { ok: false, error: "rate" };
    await bump(db, day, who);
    await bump(db, day, siteWho);
    return { ok: true, left: caps.perVisitor - mine - 1 };
  } catch (e) {
    /* A storage hiccup must not take the tool down: fall back to this
       instance's memory, which is a weaker but working limit. */
    const site = memCounters.get(day + "|" + siteWho) || 0;
    if (site >= caps.site) return { ok: false, error: "quota" };
    const mine = memCounters.get(day + "|" + who) || 0;
    if (mine >= caps.perVisitor) return { ok: false, error: "rate" };
    memCounters.set(day + "|" + siteWho, site + 1);
    memCounters.set(day + "|" + who, mine + 1);
    return { ok: true, left: caps.perVisitor - mine - 1 };
  }
}

function pickText(result) {
  if (!result) return "";
  if (typeof result === "string") return result.trim();
  if (typeof result.response === "string") return result.response.trim();
  if (result.result && typeof result.result.response === "string") return result.result.response.trim();
  if (Array.isArray(result.choices) && result.choices[0]) {
    const message = result.choices[0].message || {};
    if (typeof message.content === "string") return message.content.trim();
    if (typeof result.choices[0].text === "string") return result.choices[0].text.trim();
  }
  return "";
}

function tidy(text) {
  return text
    .replace(/^\s*(summary|translation|الملخص|الترجمة)\s*:\s*/i, "")
    .replace(/^```[a-z]*\n?/i, "")
    .replace(/```$/i, "")
    .trim()
    .slice(0, 4000);
}


/* ---------- countries the model must not invent ---------- *
 *
 * The site is read in Arabic and English and it must not look as if it makes
 * a claim about a country the original text never mentioned. A translation may
 * keep a country the original names, in either language; it may never add one.
 * Each row holds the English and the Arabic forms of one country. A match
 * counts only as a whole word. */
const COUNTRY_GROUPS = [
  ["Egypt", "Egyptian", "مصر", "مصري"],
  ["Saudi Arabia", "Saudi", "السعودية", "المملكة العربية السعودية", "سعودي"],
  ["United Arab Emirates", "Emirati", "الإمارات", "الإمارات العربية المتحدة", "إماراتي"],
  ["Qatar", "Qatari", "قطر", "قطري"],
  ["Kuwait", "Kuwaiti", "الكويت", "كويتي"],
  ["Bahrain", "Bahraini", "البحرين", "بحريني"],
  ["Oman", "Omani", "عمان", "سلطنة عمان", "عماني"],
  ["Jordan", "Jordanian", "الأردن", "أردني"],
  ["Lebanon", "Lebanese", "لبنان", "لبناني"],
  ["Syria", "Syrian", "سوريا", "سوري"],
  ["Iraq", "Iraqi", "العراق", "عراقي"],
  ["Turkey", "Turkish", "تركيا", "تركي"],
  ["Iran", "Iranian", "إيران", "إيراني"],
  ["Israel", "Israeli", "إسرائيل", "إسرائيلي"],
  ["Palestine", "Palestinian", "فلسطين", "فلسطيني"],
  ["Libya", "Libyan", "ليبيا", "ليبي"],
  ["Sudan", "Sudanese", "السودان", "سوداني"],
  ["South Sudan", "جنوب السودان"],
  ["Tunisia", "Tunisian", "تونس", "تونسي"],
  ["Algeria", "Algerian", "الجزائر", "جزائري"],
  ["Morocco", "Moroccan", "المغرب", "مغربي"],
  ["Yemen", "Yemeni", "اليمن", "يمني"],
  ["United States", "USA", "America", "American", "الولايات المتحدة", "أمريكا", "أمريكي"],
  ["United Kingdom", "UK", "Britain", "British", "بريطانيا", "بريطاني"],
  ["England", "English", "إنجلترا", "إنجليزي"],
  ["Scotland", "Scottish", "اسكتلندا", "اسكتلندي"],
  ["Ireland", "Irish", "أيرلندا", "أيرلندي"],
  ["France", "French", "فرنسا", "فرنسي"],
  ["Germany", "German", "ألمانيا", "ألماني"],
  ["Italy", "Italian", "إيطاليا", "إيطالي"],
  ["Spain", "Spanish", "إسبانيا", "إسباني"],
  ["Portugal", "Portuguese", "البرتغال", "برتغالي"],
  ["Russia", "Russian", "روسيا", "روسي"],
  ["Ukraine", "Ukrainian", "أوكرانيا", "أوكراني"],
  ["Belarus", "بيلاروسيا"],
  ["Poland", "Polish", "بولندا", "بولندي"],
  ["Czechia", "التشيك"],
  ["Slovakia", "سلوفاكيا"],
  ["Hungary", "Hungarian", "المجر", "هنغاري"],
  ["Romania", "Romanian", "رومانيا", "روماني"],
  ["Bulgaria", "Bulgarian", "بلغاريا", "بلغاري"],
  ["Greece", "Greek", "اليونان", "يوناني"],
  ["Cyprus", "Cypriot", "قبرص", "قبرصي"],
  ["Malta", "مالطا"],
  ["Serbia", "Serbian", "صربيا", "صربي"],
  ["Croatia", "Croatian", "كرواتيا", "كرواتي"],
  ["Bosnia", "البوسنة"],
  ["Albania", "ألبانيا"],
  ["Kosovo", "كوسوفو"],
  ["Netherlands", "Dutch", "هولندا", "هولندي"],
  ["Belgium", "Belgian", "بلجيكا", "بلجيكي"],
  ["Luxembourg", "لوكسمبورج"],
  ["Switzerland", "Swiss", "سويسرا", "سويسري"],
  ["Austria", "Austrian", "النمسا", "نمساوي"],
  ["Sweden", "Swedish", "السويد", "سويدي"],
  ["Norway", "Norwegian", "النرويج", "نرويجي"],
  ["Denmark", "Danish", "الدنمارك", "دنماركي"],
  ["Finland", "Finnish", "فنلندا", "فنلندي"],
  ["Iceland", "أيسلندا"],
  ["China", "Chinese", "الصين", "صيني"],
  ["Japan", "Japanese", "اليابان", "ياباني"],
  ["South Korea", "Korean", "كوريا الجنوبية", "كوريا", "كوري"],
  ["North Korea", "كوريا الشمالية"],
  ["India", "Indian", "الهند", "هندي"],
  ["Pakistan", "Pakistani", "باكستان", "باكستاني"],
  ["Bangladesh", "Bangladeshi", "بنغلاديش", "بنغلاديشي"],
  ["Afghanistan", "Afghan", "أفغانستان", "أفغاني"],
  ["Indonesia", "Indonesian", "إندونيسيا", "إندونيسي"],
  ["Malaysia", "Malaysian", "ماليزيا", "ماليزي"],
  ["Singapore", "سنغافورة"],
  ["Thailand", "Thai", "تايلاند", "تايلاندي"],
  ["Vietnam", "Vietnamese", "فيتنام", "فيتنامي"],
  ["Philippines", "Filipino", "الفلبين", "فلبيني"],
  ["Myanmar", "ميانمار"],
  ["Cambodia", "كمبوديا"],
  ["Nepal", "Nepali", "نيبال", "نيبالي"],
  ["Sri Lanka", "سريلانكا"],
  ["Maldives", "المالديف"],
  ["Mongolia", "منغوليا"],
  ["Kazakhstan", "كازاخستان"],
  ["Uzbekistan", "أوزبكستان"],
  ["Azerbaijan", "أذربيجان"],
  ["Armenia", "أرمينيا"],
  ["Georgia", "جورجيا"],
  ["Australia", "Australian", "أستراليا", "أسترالي"],
  ["New Zealand", "نيوزيلندا"],
  ["Canada", "Canadian", "كندا", "كندي"],
  ["Mexico", "Mexican", "المكسيك", "مكسيكي"],
  ["Brazil", "Brazilian", "البرازيل", "برازيلي"],
  ["Argentina", "Argentine", "الأرجنتين", "أرجنتيني"],
  ["Chile", "Chilean", "تشيلي"],
  ["Peru", "Peruvian", "بيرو", "بيروفي"],
  ["Colombia", "Colombian", "كولومبيا", "كولومبي"],
  ["Venezuela", "فنزويلا"],
  ["Ecuador", "الإكوادور"],
  ["Bolivia", "بوليفيا"],
  ["Paraguay", "باراغواي"],
  ["Uruguay", "أوروغواي"],
  ["Cuba", "Cuban", "كوبا", "كوبي"],
  ["Jamaica", "جامايكا"],
  ["Haiti", "هايتي"],
  ["Panama", "بنما"],
  ["Nigeria", "Nigerian", "نيجيريا", "نيجيري"],
  ["Ghana", "Ghanaian", "غانا", "غاني"],
  ["Kenya", "Kenyan", "كينيا", "كيني"],
  ["Ethiopia", "Ethiopian", "إثيوبيا", "إثيوبي"],
  ["Eritrea", "إريتريا"],
  ["Somalia", "Somali", "الصومال", "صومالي"],
  ["Djibouti", "جيبوتي"],
  ["Tanzania", "Tanzanian", "تنزانيا", "تنزاني"],
  ["Uganda", "Ugandan", "أوغندا", "أوغندي"],
  ["Rwanda", "رواندا"],
  ["Senegal", "السنغال"],
  ["Mali", "مالي"],
  ["Niger", "النيجر"],
  ["Chad", "تشاد"],
  ["Cameroon", "الكاميرون"],
  ["Zimbabwe", "زيمبابوي"],
  ["Zambia", "زامبيا"],
  ["Mozambique", "موزمبيق"],
  ["Angola", "أنغولا"],
  ["Namibia", "ناميبيا"],
  ["Botswana", "بوتسوانا"],
  ["Mauritania", "موريتانيا"],
  ["Comoros", "جزر القمر"],
  ["Mauritius", "موريشيوس"],
  ["Madagascar", "مدغشقر"],
  ["South Africa", "South African", "جنوب أفريقيا"],
  ["Congo", "الكونغو"],
  ["Gabon", "الغابون"],
  ["Benin", "بنين"],
  ["Togo", "توغو"],
  ["Liberia", "ليبيريا"],
  ["Sierra Leone", "سيراليون"],
];

function escapeTerm(term) {
  return term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasTerm(text, term) {
  try {
    var pattern = new RegExp("(?<![\\p{L}\\p{N}])" + escapeTerm(term) + "(?![\\p{L}\\p{N}])", "iu");
    return pattern.test(text);
  } catch (e) {
    return text.toLowerCase().indexOf(term.toLowerCase()) >= 0;
  }
}

/* Country names and nationalities the output has and the original does not,
   in either language. An empty list means the translation added nothing of
   that kind. */
export function addedPlaces(source, output) {
  var found = [];
  for (var i = 0; i < COUNTRY_GROUPS.length; i++) {
    var group = COUNTRY_GROUPS[i];
    var inOutput = false;
    var inSource = false;
    for (var j = 0; j < group.length; j++) {
      if (!inOutput && hasTerm(output, group[j])) inOutput = true;
      if (!inSource && hasTerm(source, group[j])) inSource = true;
    }
    if (inOutput && !inSource) found.push(group[0]);
  }
  return found;
}

/* Returns { text } or { error, detail }. */
export async function runModel(env, messages, maxTokens, models = MODELS) {
  if (!env || !env.AI) return { error: "no_binding" };
  let detail = "";
  for (let i = 0; i < models.length; i++) {
    try {
      const result = await env.AI.run(models[i], {
        messages: messages,
        max_tokens: maxTokens,
        temperature: 0.25
      });
      const text = tidy(pickText(result));
      if (text) return { text: text, model: models[i] };
      detail = "empty answer";
    } catch (e) {
      const message = String((e && e.message) || e).slice(0, 300);
      detail = message;
      /* Out of capacity: retrying another model right away rarely helps,
         but the loop's second model is cheap enough to try once. */
      if (/capacity|rate limit|429|quota/i.test(message)) detail = "busy: " + message;
    }
  }
  return { error: "ai", detail: detail };
}

export function aiFailure(result) {
  if (result.error === "no_binding") return fail("ai", 503, "The AI binding is not configured.");
  if (/^busy/i.test(result.detail || "")) return fail("busy", 503, "The model is busy.");
  return fail("ai", 502, "The model did not answer.");
}
