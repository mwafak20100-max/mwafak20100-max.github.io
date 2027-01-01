/* Link shortener for tools-library.pages.dev
 *
 * Everything lives in this one file: the create API, the short links
 * (/s/xxxx), the ad page on the way to the destination, and the click
 * stats page. Storage is one D1 database (binding name: DB).
 *
 * Privacy: no IP address, no cookie, no user agent is stored. A link row
 * keeps the target URL, when it was made, how many times it was opened,
 * and when it was last opened. Nothing else.
 *
 * Safety: only http/https, no credentials in the URL, no IP literals or
 * private hosts, no other shorteners (so a short link can never hide
 * another short link), and never this site itself. A short link only ever
 * redirects to the URL saved in the database, never to a URL taken from
 * the query string, so there is no open redirect.
 */

const SELF_HOST = "tools-library.pages.dev";
/* The site used to live on mwafak-tools.pages.dev. Every request that still
   arrives on the old host goes to the same path on the new one with a
   permanent redirect, so old links, bookmarks and search results keep working. */
const OLD_HOSTS = new Set(["mwafak-tools.pages.dev"]);
const MAX_URL_LENGTH = 2048;
const MAX_LINKS_PER_DAY = 5000;
const CODE_ALPHABET = "23456789abcdefghijkmnpqrstuvwxyz";
const CODE_LENGTH = 7;
const AD_ZONE_KEY = "fb7d16e1cf41b5620476c60b5db81935";
const AD_ZONE_KEY_MOBILE = "21950d481f07bec2c03ace3a24223dc7";
const AD_ZONE_KEY_BOTTOM = "97fa7f49a6c265852e165461c9ca6adb";
const AD_ON_REDIRECT = false;

/* The site's own programs. The download button on a program page points
   straight at the .exe, so each file gets a short code that resolves to it
   and passes through the same ad page as every other download. */
const PROGRAM_FILES = {
  "p-clickmate": "/clickmate/ClickMate.exe",
  "p-dupfinder": "/dupfinder/DupFinder.exe",
  "p-jpg2pdf": "/jpg2pdf/JPG2PDF.exe",
  "p-imagemate": "/imagemate/ImageMate.exe",
  "p-squeezemate": "/squeezemate/SqueezeMate.exe",
  "p-videosqueeze": "/videosqueeze/VideoSqueeze.exe",
  "p-videotrim": "/videotrim/VideoTrim.exe",
  "p-videogif": "/videogif/VideoGif.exe",
  "p-dupshift": "/dupshift/DupShift.exe",
  "p-audioshift": "/audioshift/AudioShift.exe",
  "p-cueshift": "/cueshift/CueShift.exe",
  "p-nameshift": "/nameshift/NameShift.exe",
  "p-pdftoimages": "/pdftoimages/PdfToImages.exe",
  "p-picstopdf": "/picstopdf/PicsToPdf.exe",
  "p-pdfpages": "/pdfpages/PdfPages.exe",
  "p-pdftarget": "/pdftarget/PdfTarget.exe",
  "p-resizemate": "/resizemate/ResizeMate.exe",
  "p-collagekit": "/collagekit/CollageKit.exe",
  "p-toneclip": "/toneclip/ToneClip.exe",
  "p-gridsplit": "/gridsplit/GridSplit.exe",
  "p-sizefit": "/sizefit/SizeFit.exe",
  "p-shredmate": "/shredmate/ShredMate.exe",
  "p-pdfmate": "/pdfmate/PDFMate.exe",
  "p-pdfslim": "/pdfslim/PdfSlim.exe",
  "p-audiomate": "/audiomate/AudioMate.exe",
  "p-invoicemate": "/invoicemate/InvoiceMate.exe",
};
const PROGRAM_CODE = /^p-[a-z0-9]{2,40}$/;
/* The tools that build a file in the browser and then hand it over through
   this page. The file itself never comes here: the tool keeps it on the
   visitor's device and only the visitor passes through. Each code returns to
   the page that made the file, with dl=1 telling it to finish the download. */
const TOOL_GATE = {
  "t-merge-pdf-ar": "/merge-pdf/ar?dl=1",
  "t-split-pdf-ar": "/split-pdf/ar?dl=1",
  "t-compress-pdf-ar": "/compress-pdf/ar?dl=1",
  "t-images-to-pdf-ar": "/images-to-pdf/ar?dl=1",
  "t-compress-pdf": "/compress-pdf/?dl=1",
};
const TOOL_CODE = /^t-[a-z0-9-]{2,40}$/;

/* Game cheat-code sheets: fixed codes, so every download button goes
   through the same ad page as the rest of the site. */
const GAME_FILES = {
  "g-gta-san-andreas": "/ar/game-codes/pdf/gta-san-andreas.pdf",
  "g-gta-vice-city": "/ar/game-codes/pdf/gta-vice-city.pdf",
  "g-gta-5": "/ar/game-codes/pdf/gta-5.pdf",
  "g-gta-4": "/ar/game-codes/pdf/gta-4.pdf",
  "g-minecraft": "/ar/game-codes/pdf/minecraft.pdf",
  "g-the-sims-4": "/ar/game-codes/pdf/the-sims-4.pdf",
  "g-age-of-empires-2": "/ar/game-codes/pdf/age-of-empires-2.pdf",
  "g-doom": "/ar/game-codes/pdf/doom.pdf",
  "g-warcraft-3": "/ar/game-codes/pdf/warcraft-3.pdf",
  "g-counter-strike-2": "/ar/game-codes/pdf/counter-strike-2.pdf",
  "g-heroes-3": "/ar/game-codes/pdf/heroes-3.pdf",
  "g-skyrim": "/ar/game-codes/pdf/skyrim.pdf",
  "g-gta-3": "/ar/game-codes/pdf/gta-3.pdf",
  "g-age-of-mythology": "/ar/game-codes/pdf/age-of-mythology.pdf",
  "g-age-of-empires-1": "/ar/game-codes/pdf/age-of-empires-1.pdf",
  "g-starcraft": "/ar/game-codes/pdf/starcraft.pdf",
  "g-warcraft-2": "/ar/game-codes/pdf/warcraft-2.pdf",
  "g-warcraft-1": "/ar/game-codes/pdf/warcraft-1.pdf",
  "g-simcity-4": "/ar/game-codes/pdf/simcity-4.pdf",
  "g-the-sims-3": "/ar/game-codes/pdf/the-sims-3.pdf",
};
const GAME_CODE = /^g-[a-z0-9-]{2,40}$/;


const SHORTENER_HOSTS = [
  "bit.ly", "bitly.com", "tinyurl.com", "t.co", "goo.gl", "is.gd", "v.gd",
  "cutt.ly", "rb.gy", "shorturl.at", "rebrand.ly", "ow.ly", "buff.ly",
  "tiny.cc", "s.id", "t.ly", "shrtco.de", "bl.ink", "snip.ly", "lnkd.in",
  "tr.im", "clck.ru", "cutt.us", "short.io", "trib.al", "x.gd", "shorte.st",
  "adf.ly", "ouo.io", "bc.vc", "soo.gd", "za.gl", "u.to", "t.cn", "dlvr.it",
  "ift.tt", "po.st", "tiny.one", "vzt.link", "surl.li", "shorturl.ae",
  "tinu.be", "cl.gy", "link.sb", "spoo.me", "urlz.fr", "1link.club"
];

const BLOCKED_HOSTS = [
  "localhost", "localhost.localdomain", "ip6-localhost",
  "metadata.google.internal"
];

const PRIVATE_HOST_SUFFIXES = [
  ".localhost", ".local", ".localdomain", ".internal", ".intranet",
  ".home", ".lan", ".corp", ".private", ".test", ".invalid", ".onion"
];

/* ---------- small helpers ------------------------------------------- */

function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: Object.assign({
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
      "x-content-type-options": "nosniff"
    }, headers)
  });
}

function htmlPage(markup, status = 200, headers = {}) {
  return new Response(markup, {
    status,
    headers: Object.assign({
      "content-type": "text/html; charset=utf-8",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer"
    }, headers)
  });
}

function pickLang(request) {
  const header = (request.headers.get("accept-language") || "").toLowerCase();
  return header.startsWith("ar") ? "ar" : "en";
}

function randomCode() {
  const bytes = new Uint8Array(CODE_LENGTH);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

function randomKey() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, "0");
  return out;
}

function isIpLiteral(host) {
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return true;
  if (host.startsWith("[") || host.includes(":")) return true;
  if (/^0x[0-9a-f]+$/i.test(host)) return true;
  if (/^\d+$/.test(host)) return true;
  return false;
}

/* ---------- URL checking -------------------------------------------- */

function checkTarget(raw) {
  if (typeof raw !== "string") return { error: "missing_url" };
  const value = raw.trim();
  if (!value) return { error: "empty" };
  if (value.length > MAX_URL_LENGTH) return { error: "too_long" };
  if (!/^https?:\/\//i.test(value)) return { error: "scheme" };

  let parsed;
  try {
    parsed = new URL(value);
  } catch (e) {
    return { error: "invalid" };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return { error: "scheme" };
  if (parsed.username || parsed.password) return { error: "credentials" };

  const host = parsed.hostname.toLowerCase();
  if (!host || host.length > 253) return { error: "invalid_host" };
  if (BLOCKED_HOSTS.indexOf(host) !== -1) return { error: "private_host" };
  if (PRIVATE_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))) return { error: "private_host" };
  if (!host.includes(".")) return { error: "invalid_host" };
  if (isIpLiteral(host)) return { error: "ip_host" };
  if (parsed.port && parsed.port !== "80" && parsed.port !== "443") return { error: "port" };
  if (host === SELF_HOST) {
    const own = parsed.pathname;
    const ownPdf = /^\/(?:books|learn)\/files\/[A-Za-z0-9][A-Za-z0-9._-]*\.pdf$/.test(own);
    if (!ownPdf || parsed.search || parsed.hash) return { error: "self" };
  }
  if (SHORTENER_HOSTS.some((d) => host === d || host.endsWith("." + d))) {
    return { error: "shortener_chain" };
  }
  return { url: parsed.toString(), host };
}

/* Google Safe Browsing, only when a key is configured in the project. */
async function looksMalicious(url, env) {
  const key = env.SAFE_BROWSING_KEY;
  if (!key) return false;
  try {
    const response = await fetch(
      "https://safebrowsing.googleapis.com/v4/threatMatches:find?key=" + encodeURIComponent(key),
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          client: { clientId: "tools-library", clientVersion: "1.0" },
          threatInfo: {
            threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
            platformTypes: ["ANY_PLATFORM"],
            threatEntryTypes: ["URL"],
            threatEntries: [{ url }]
          }
        })
      }
    );
    if (!response.ok) return false;
    const data = await response.json();
    return !!(data && data.matches && data.matches.length);
  } catch (e) {
    return false;
  }
}

/* ---------- storage -------------------------------------------------- */

let schemaPromise = null;

function ensureSchema(env) {
  if (!env.DB) return Promise.reject(new Error("no_db"));
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await env.DB.prepare(
        "CREATE TABLE IF NOT EXISTS links (code TEXT PRIMARY KEY, url TEXT NOT NULL, created_at TEXT NOT NULL, clicks INTEGER NOT NULL DEFAULT 0, last_click_at TEXT)"
      ).run();
      await env.DB.prepare(
        "CREATE TABLE IF NOT EXISTS config (k TEXT PRIMARY KEY, v TEXT NOT NULL)"
      ).run();
    })().catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }
  return schemaPromise;
}

/* ---------- create --------------------------------------------------- */

const CREATE_ERRORS = {
  missing_url: ["Paste a link first.", "الصق لينك الأول."],
  empty: ["Paste a link first.", "الصق لينك الأول."],
  too_long: ["That link is longer than 2,048 characters.", "اللينك أطول من ٢٠٤٨ حرف."],
  scheme: ["Only http and https links can be shortened.", "اللينكات اللي بتبدأ بـ http أو https بس."],
  invalid: ["That does not look like a link.", "ده مش شكله لينك."],
  credentials: ["A link with a username or password inside it is refused.", "لينك فيه اسم مستخدم أو كلمة سر جوّاه مرفوض."],
  invalid_host: ["That link has no usable domain.", "اللينك مالوش دومين صالح."],
  private_host: ["Links to local or private addresses are refused.", "اللينكات للعناوين المحلية أو الخاصة مرفوضة."],
  ip_host: ["Links to a raw IP address are refused.", "اللينكات لعنوان IP مباشر مرفوضة."],
  port: ["Only the normal web ports are allowed.", "بورتات الويب العادية بس."],
  self: ["That link already points at this site.", "اللينك ده بيشاور على الموقع نفسه."],
  shortener_chain: ["Links to another shortener are refused, so a short link cannot hide another one.", "اللينك لمختصر تاني مرفوض، عشان المختصر ما يخفّيش مختصر تاني."],
  blocked: ["That link was refused by the safety check.", "اللينك اترفض من فحص الأمان."],
  daily_limit: ["The daily limit for new links has been reached. Try again tomorrow.", "وصلنا الحد اليومي للينكات الجديدة. جرّب بكرة."],
  rate: ["Too many new links from this connection just now. Try again in a few minutes.", "لينكات كتير من نفس الاتصال في وقت قصير. جرّب تاني بعد شوية."],
  storage: ["Storage is not ready yet.", "التخزين لسه مش جاهز."]
};

function createError(code, status) {
  const pair = CREATE_ERRORS[code] || ["That link was refused.", "اللينك اترفض."];
  return json({ ok: false, error: code, message_en: pair[0], message_ar: pair[1] }, status || 400);
}

/* Creating a short link costs nothing and needs no account, so the endpoint is
   an easy target for a script that wants to fill the table or burn the daily
   cap before real visitors get there. Two guards, and neither stores anything
   about the visitor: a POST that a browser sends from another site is refused
   (a page on this site always sends its own Origin), and each instance keeps a
   small counter per address that disappears when the instance does. The site
   still stores no IP address and no cookie, see the page's own privacy note. */
const CREATE_WINDOW_MS = 10 * 60 * 1000;
const CREATE_PER_WINDOW = 20;
const createCounts = new Map();

function createAllowed(request) {
  const origin = request.headers.get("origin");
  if (origin) {
    let host = "";
    try { host = new URL(origin).hostname.toLowerCase(); } catch (e) { return false; }
    if (host !== SELF_HOST && !OLD_HOSTS.has(host)) return false;
  }
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const now = Date.now();
  const entry = createCounts.get(ip);
  if (!entry || now - entry.start > CREATE_WINDOW_MS) {
    if (createCounts.size > 5000) createCounts.clear(); /* a flood must not grow the map forever */
    createCounts.set(ip, { start: now, n: 1 });
    return true;
  }
  if (entry.n >= CREATE_PER_WINDOW) return false;
  entry.n += 1;
  return true;
}

async function handleCreate(request, env) {
  if (request.method !== "POST") {
    return json({ ok: false, error: "method" }, 405, { allow: "POST" });
  }
  if (!env.DB) return createError("storage", 503);
  if (!createAllowed(request)) return createError("rate", 429);

  const length = Number(request.headers.get("content-length") || "0");
  if (length > 8192) return createError("too_long", 413);

  let payload;
  try {
    payload = await request.json();
  } catch (e) {
    return createError("invalid", 400);
  }
  const checked = checkTarget(payload && payload.url);
  if (checked.error) return createError(checked.error, 400);

  const url = checked.url;
  await ensureSchema(env);

  if (await looksMalicious(url, env)) return createError("blocked", 400);

  const existing = await env.DB.prepare("SELECT code FROM links WHERE url = ? LIMIT 1").bind(url).first();
  if (existing && existing.code) {
    return json({
      ok: true,
      existing: true,
      code: existing.code,
      short: "https://" + SELF_HOST + "/s/" + existing.code
    });
  }

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const counted = await env.DB.prepare("SELECT COUNT(*) AS n FROM links WHERE created_at >= ?").bind(since).first();
  if (counted && counted.n >= MAX_LINKS_PER_DAY) return createError("daily_limit", 429);

  const createdAt = new Date().toISOString();
  for (let attempt = 0; attempt < 6; attempt++) {
    const code = randomCode();
    try {
      await env.DB.prepare(
        "INSERT INTO links (code, url, created_at, clicks, last_click_at) VALUES (?, ?, ?, 0, NULL)"
      ).bind(code, url, createdAt).run();
      return json({
        ok: true,
        code,
        short: "https://" + SELF_HOST + "/s/" + code,
        host: checked.host
      });
    } catch (error) {
      const message = String((error && error.message) || error);
      if (!/UNIQUE|constraint/i.test(message)) {
        return json({ ok: false, error: "storage" }, 503);
      }
    }
  }
  return json({ ok: false, error: "storage" }, 503);
}

/* ---------- shared page shell --------------------------------------- */

function shell(options) {
  const lang = options.lang === "ar" ? "ar" : "en";
  const dir = lang === "ar" ? "rtl" : "ltr";
  const title = esc(options.title);
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
${options.description ? `<meta name="description" content="${esc(options.description)}">` : ""}
${options.canonical ? `<link rel="canonical" href="${esc(options.canonical)}">` : ""}
<meta name="robots" content="${options.robots || "index,follow"}">
<link rel="icon" href="/assets/img/icon-64-v2.png">
<link rel="stylesheet" href="/assets/style.css">
${options.head || ""}
</head>
<body>
<div class="wrap">
  <header>
    <div class="brand"><img src="/assets/img/icon-64-v2.png" alt="${lang === "ar" ? "مكتبة تولز" : "Tools Library"}">${lang === "ar" ? "مكتبة تولز" : "Tools Library"}</div>
    ${options.langSwitch || ""}
  </header>
${options.body}
  <footer>
    <span>${lang === "ar"
      ? 'أدوات مجانية. <a href="/privacy-ar">الخصوصية</a>'
      : 'Tools Library · <a href="/privacy">Privacy</a>'}</span>
  </footer>
</div>
${options.scripts || ""}
</body>
</html>`;
}

/* ---------- the tool page -------------------------------------------- */

const COPY = {
  en: {
    title: "Shorten a link — one ad page on the way | Tools Library",
    description: "Paste a link and get a short link on this domain. The short link opens a small page that shows where it goes and one ad, then sends the visitor on.",
    h1: "A short link, and one ad page on the way.",
    lead: "Paste a link and get a short one on this domain. When someone opens the short link, they see a small page that says where they are going and shows one ad, then they land on your link. That ad is what keeps this free.",
    label: "The link you want to shorten",
    placeholder: "https://example.com/a/long/link",
    button: "Shorten",
    working: "Working…",
    resultTitle: "Your short link",
    copy: "Copy",
    copied: "Copied",
    existing: "This link was shortened before, so you get the same short link.",
    open: "Open it",
    rulesTitle: "What it accepts",
    rules: [
      "http and https only, up to 2,048 characters.",
      "No other shorteners: a short link must not hide another short link.",
      "No raw IP addresses, no local or private addresses, no link that points back at this site.",
      "Links that a malware check flags are refused when that check is turned on."
    ],
    privacyTitle: "What is stored",
    privacy: "For each link: the address, when it was made, how many times it was opened and when it was last opened. No IP address, no cookie, no browser fingerprint. The visitor sees the destination before the ad, and the ad page is marked noindex.",
    stats: "Click stats",
    note: "This site counts visits anonymously with Cloudflare Web Analytics. It uses no cookies and stores no personal data.",
  },
  ar: {
    title: "مختصر اللينكات — صفحة إعلان واحدة في الطريق | مكتبة تولز",
    description: "الصق لينك وهات لينك قصير على نفس الدومين. اللينك القصير بيفتح صفحة صغيرة بتقول رايح فين وفيها إعلان واحد، وبعدها بيوصل للينك الأصلي.",
    h1: "لينك قصير، وصفحة إعلان واحدة في الطريق.",
    lead: "الصق لينك وهات لينك قصير على نفس الدومين. اللي يفتح اللينك القصير بيشوف صفحة صغيرة بتقول رايح فين وفيها إعلان واحد، وبعدها بيوصل للينك بتاعك. الإعلان ده هو اللي مخلي الخدمة مجانية.",
    label: "اللينك اللي عايز تقصّره",
    placeholder: "https://example.com/a/long/link",
    button: "قصّر",
    working: "لحظة…",
    resultTitle: "اللينك القصير بتاعك",
    copy: "انسخ",
    copied: "اتنسخ",
    existing: "اللينك ده اتقصّر قبل كده، فهتاخد نفس اللينك القصير.",
    open: "افتحه",
    rulesTitle: "بياخد إيه",
    rules: [
      "http و https بس، لحد ٢٠٤٨ حرف.",
      "مفيش مختصرات تانية: المختصر ما يخفّيش مختصر تاني.",
      "مفيش عناوين IP مباشرة، ولا عناوين محلية أو خاصة، ولا لينك بيرجع على الموقع ده.",
      "اللينكات اللي فحص البرمجيات الضارة بيعلّم عليها بتترفض لما الفحص يكون شغال."
    ],
    privacyTitle: "بيتخزن إيه",
    privacy: "لكل لينك: العنوان، وقت إنشائه، عدد مرات الفتح، وآخر مرة اتفتح. مفيش IP ولا كوكيز ولا بصمة متصفح. اللي بيفتح بيشوف الوجهة قبل الإعلان، وصفحة الإعلان معمولها noindex.",
    stats: "إحصائيات الضغطات",
    note: "الموقع بيعدّ الزيارات بشكل مجهول باستخدام Cloudflare Web Analytics، من غير كوكيز أو تخزين بيانات شخصية.",
  }
};

function toolPage(lang) {
  const t = COPY[lang];
  const other = lang === "ar" ? "en" : "ar";
  const body = `
  <main>
    <h1>${esc(t.h1)}</h1>
    <p class="lead">${esc(t.lead)}</p>

    <form class="card" id="shorten-form" novalidate>
      <label class="f" for="target" style="margin-bottom:10px">${esc(t.label)}</label>
      <input id="target" name="url" type="url" dir="ltr" autocomplete="off" spellcheck="false"
             placeholder="${esc(t.placeholder)}" maxlength="2048"
             style="width:100%;padding:11px 12px;border:1px solid var(--line);border-radius:10px;font:inherit;background:#fff">
      <div class="row" style="margin-top:14px">
        <button class="btn" type="submit" id="go">${esc(t.button)}</button>
      </div>
      <p class="warn" id="error" style="display:none;margin:16px 0 0"></p>
    </form>

    <section class="card out" id="result" aria-live="polite">
      <h2 style="font-size:18px;margin:0 0 4px">${esc(t.resultTitle)}</h2>
      <p class="lead" id="result-note" style="margin:6px 0 0;display:none">${esc(t.existing)}</p>
      <input class="linkfield" id="short" type="text" readonly dir="ltr">
      <div class="row">
        <button class="btn" type="button" id="copy">${esc(t.copy)}</button>
        <a class="btn ghost" id="open" href="#" target="_blank" rel="noopener">${esc(t.open)}</a>
      </div>
    </section>

    <section class="faq">
      <h2>${esc(t.rulesTitle)}</h2>
      <ul class="lead" style="margin:0 0 0 18px;padding:0">
        ${t.rules.map((line) => `<li style="margin:6px 0">${esc(line)}</li>`).join("\n        ")}
      </ul>
      <h2 style="margin-top:24px">${esc(t.privacyTitle)}</h2>
      <p class="lead">${esc(t.privacy)}</p>
      <p class="lead">${esc(t.note)}</p>
    </section>
  </main>`;

  const scripts = `
<script>
(function () {
  var form = document.getElementById("shorten-form");
  var input = document.getElementById("target");
  var button = document.getElementById("go");
  var errorBox = document.getElementById("error");
  var result = document.getElementById("result");
  var shortField = document.getElementById("short");
  var openLink = document.getElementById("open");
  var copyButton = document.getElementById("copy");
  var note = document.getElementById("result-note");
  var lang = ${JSON.stringify(lang)};
  var labels = { button: ${JSON.stringify(t.button)}, working: ${JSON.stringify(t.working)},
                 copy: ${JSON.stringify(t.copy)}, copied: ${JSON.stringify(t.copied)} };

  function fail(message) {
    errorBox.textContent = message;
    errorBox.style.display = "block";
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    errorBox.style.display = "none";
    result.classList.remove("on");
    var value = (input.value || "").trim();
    if (!value) { fail(lang === "ar" ? "الصق لينك الأول." : "Paste a link first."); return; }
    button.disabled = true;
    button.textContent = labels.working;
    fetch("/api/links", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: value })
    }).then(function (response) {
      return response.json().then(function (data) { return { ok: response.ok, data: data }; });
    }).then(function (out) {
      if (!out.ok || !out.data.ok) {
        var message = (lang === "ar" ? out.data.message_ar : out.data.message_en) ||
          (lang === "ar" ? "حصلت مشكلة." : "Something went wrong.");
        fail(message);
        return;
      }
      shortField.value = out.data.short;
      openLink.href = out.data.short;
      note.style.display = out.data.existing ? "block" : "none";
      result.classList.add("on");
      shortField.focus();
      shortField.select();
    }).catch(function () {
      fail(lang === "ar" ? "مش قادر أوصل للسيرفر." : "Could not reach the server.");
    }).then(function () {
      button.disabled = false;
      button.textContent = labels.button;
    });
  });

  copyButton.addEventListener("click", function () {
    var text = shortField.value;
    function done() {
      copyButton.textContent = labels.copied;
      setTimeout(function () { copyButton.textContent = labels.copy; }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { shortField.select(); done(); });
    } else {
      shortField.select();
      try { document.execCommand("copy"); } catch (e) {}
      done();
    }
  });
})();
</script>`;

  return shell({
    lang,
    title: t.title,
    description: t.description,
    canonical: "https://" + SELF_HOST + (lang === "ar" ? "/shortener/ar" : "/shortener"),
    /* The shortener is a working tool, not an article: it should not sit in
       the index next to the real pages. The ad page on the way is already
       noindex; this makes the tool page itself consistent with it. */
    robots: "noindex,follow",
    langSwitch: `<a class="langbtn" href="/shortener${other === "ar" ? "/ar" : ""}" hreflang="${other}" lang="${other}">${other === "ar" ? "العربية" : "English"}</a>`,
    body,
    scripts
  });
}

/* ---------- the ad page on the way ---------------------------------- */

function fileInfo(parsed) {
  var base = parsed.pathname.split("/").pop() || parsed.hostname;
  try { base = decodeURIComponent(base); } catch (e) {}
  var dot = base.lastIndexOf(".");
  var ext = dot > 0 ? base.slice(dot + 1).toLowerCase() : "";
  var kinds = { pdf: "PDF", exe: "Windows app", docx: "Word", doc: "Word", xlsx: "Excel", xls: "Excel", pptx: "PowerPoint", zip: "ZIP archive", rar: "RAR archive", epub: "EPUB", mp3: "Audio", wav: "Audio", mp4: "Video", png: "Image", jpg: "Image", jpeg: "Image", gif: "Image" };
  return { name: base, kind: kinds[ext] || (ext ? ext.toUpperCase() + " file" : "File") };
}

async function fileMeta(target) {
  try {
    var res = await fetch(target, { method: "HEAD", cf: { cacheTtl: 600 } });
    if (!res || !res.ok) return null;
    var len = Number(res.headers.get("content-length") || 0);
    return { bytes: len > 0 ? len : 0 };
  } catch (e) { return null; }
}

function prettyBytes(n) {
  if (!n || n <= 0) return "";
  if (n >= 1048576) return (n / 1048576).toFixed(n >= 10485760 ? 0 : 1) + " MB";
  if (n >= 1024) return Math.round(n / 1024) + " KB";
  return n + " B";
}

/* A short block of real content on the download page: what the file is and
   how to open it. The page used to be a heading, a button and an ad, which is
   the "screen without publisher content" AdSense rejects. */
function downloadNotes(ar, file, host, isTool) {
  var name = String((file && file.name) || "");
  var dot = name.lastIndexOf(".");
  var ext = dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
  var kind = "book";
  if (isTool) kind = "tool";
  else if (ext === "exe" || ext === "msi") kind = "program";
  else if (ext === "docx" || ext === "xlsx" || ext === "pptx") kind = "template";
  else if (ext === "pdf" && /game-codes/i.test(host + "/" + name)) kind = "sheet";
  else if (ext !== "pdf") kind = "other";

  var T = {
    book: {
      ar: [["إيه الملف ده", "نسخة PDF كاملة من الكتاب، جاهزة للقراءة أوفلاين على الموبايل أو الكمبيوتر. النص كامل من المصدر المكتوب في صفحة الكتاب، مش ملخص ولا مقتطفات."],
           ["إزاي تفتحه", "نزّله الأول، وبعدها افتحه من مجلد التحميلات بأي قارئ PDF، أو من المتصفح على طول. على الموبايل كبّر بصباعين، وأغلب القُرّاء فيها خلفية ليل مريحة للعين."]],
      en: [["What this file is", "The complete PDF of the book, ready to read offline on a phone or a computer. It is the full text from the source named on the book page, not a summary or an excerpt."],
           ["How to open it", "Save it first, then open it from your Downloads folder with any PDF reader, or straight in the browser. On a phone, pinch to zoom; most readers also offer a night background."]]
    },
    program: {
      ar: [["إيه الملف ده", "برنامج ويندوز محمول في ملف واحد، من غير تثبيت: نزّله في أي فولدر وافتحه من هناك، ومش محتاج صلاحيات أدمن."],
           ["قبل ما تفتحه", "الملف مش موقّع رقميًا، فوندوز ممكن يعرض تحذير SmartScreen أول مرة: دوس More info وبعدها Run anyway. البرنامج بيشتغل من غير إنترنت."]],
      en: [["What this file is", "A portable Windows program in a single file, no installer: save it to any folder and run it from there. It does not need admin rights."],
           ["Before you run it", "The file is not code-signed, so Windows may show the SmartScreen warning once: choose More info, then Run anyway. The program works without an internet connection."]]
    },
    template: {
      ar: [["إيه الملف ده", "قالب جاهز تقدر تعدّل فيه على طول: افتحه في Word أو Google Docs، غيّر البيانات اللي محتاجها، وصدّره PDF لو هتبعته."],
           ["قبل ما تبعته", "اقرا القالب كله وشيل أي سطر مش مناسب ليك، واتأكد من الاسم والتواريخ والأرقام قبل الإرسال."]],
      en: [["What this file is", "A ready template you can edit straight away: open it in Word or Google Docs, change the fields you need, and export a PDF if you are sending it on."],
           ["Before you send it", "Read the whole template, delete any line that does not apply to you, and check names, dates and numbers before sending."]]
    },
    sheet: {
      ar: [["إيه الملف ده", "ورقة أكواد اللعبة بصيغة PDF، الأكواد مرتّبة ومكتوبة بحجم يتقري على الموبايل."],
           ["إزاي تستخدمها", "افتح اللعبة، سيب الورقة جانبها، واكتب الكود في الشات أو في شاشة الأكواد حسب اللعبة."]],
      en: [["What this file is", "The game's cheat-code sheet as a PDF, with the codes grouped and set in a size that reads on a phone."],
           ["How to use it", "Open the game, keep the sheet beside it, and type the code in chat or on the game's code screen."]]
    },
    tool: {
      ar: [["الملف فين", "الملف اللي الأداة عملته محفوظ على جهازك، والصفحة دي مش بتستقبله ولا بتشوفه. اللي بيحصل هنا إنك بتعدّي على صفحة التحميل وخلاص."],
           ["لو التحميل مظهرش", "لو المتصفح سألك إذن التحميل اقبله، وبعدها هتلاقي الملف في مجلد التحميلات. لو لسه مش نازل، ارجع لصفحة الأداة ودوس تنزيل تاني."]],
      en: [["Where the file is", "The file your tool made is on your device; this page never receives it and never sees it. All that happens here is that you pass the download page."],
           ["If the download did not start", "Accept the download prompt if the browser shows one, then look in your Downloads folder. If nothing arrived, go back to the tool page and press download again."]]
    },
    other: {
      ar: [["إيه الملف ده", "ملف جاهز للتحميل من مكتبة الموقع، والنوع والحجم مكتوبين فوق."],
           ["إزاي تفتحه", "نزّله الأول، وبعدها افتحه بالبرنامج المناسب لنوعه على جهازك."]],
      en: [["What this file is", "A file from the site's library; its type and size are shown above."],
           ["How to open it", "Save it first, then open it with the program that handles its type on your device."]]
    }
  };
  var items = (T[kind] || T.other)[ar ? "ar" : "en"];
  var out = "";
  for (var i = 0; i < items.length; i++) {
    out += '<h2 style="font-size:19px;margin:22px 0 8px">' + items[i][0] + "</h2>\n" +
           '<p style="margin:0 0 10px;line-height:1.8">' + items[i][1] + "</p>\n";
  }
  return out;
}

async function redirectPage(lang, target, code, kind) {
  const ar = lang === "ar";
  const isTool = kind === "tool";
  const parsed = new URL(target);
  const host = parsed.hostname;
  const prettyTarget = target.length > 120 ? target.slice(0, 117) + "…" : target;
  const file = fileInfo(parsed);
  const meta = await fileMeta(target);
  const fileLine = [file.kind, prettyBytes(meta && meta.bytes)].filter(Boolean).join(" · ");
  const body = `
  <main>
    ${AD_ON_REDIRECT ? `<div class="adbox" id="adbox" role="complementary" aria-label="${ar ? "إعلان" : "Advertisement"}" style="display:none">
      <div class="adtag">${ar ? "إعلان" : "AD"}</div>
      <div class="adslot" id="ad-slot"></div>
    </div>` : ""}
    <h1>${isTool
      ? (ar ? "لحظة واحدة، والملف ينزل" : "One moment, and your file downloads")
      : (ar ? "لحظة واحدة قبل ما تكمل" : "One moment before you go")}</h1>
    <p class="lead">${isTool
      ? (ar ? "الملف اللي عملته محفوظ على جهازك، مش مرفوع على أي سيرفر." : "The file you made is on your device. It was not uploaded anywhere.")
      : (ar ? "اللينك ده بيوديك على:" : "This short link takes you to:")}</p>
    <div class="card" style="margin-top:6px">
      ${isTool ? "" : `<p style="margin:0;font-weight:700;font-size:19px;word-break:break-word" dir="ltr">${esc(file.name)}</p>
      <p style="margin:6px 0 0;color:var(--muted);font-size:14px" dir="ltr">${esc(fileLine)}</p>
      <p style="margin:10px 0 0;color:var(--muted);font-size:13px" dir="ltr">${esc(host)}</p>`}
      <p class="lead" style="margin:${isTool ? "0" : "14px"} 0 0">${ar
        ? (isTool ? "دوس كمّل والملف هينزل." : "دوس كمّل واللينك هيفتح.")
        : (isTool ? "Press continue and the file downloads." : "Press continue and the link opens.")}</p>
    </div>
    ${downloadNotes(ar, file, host, isTool)}
    <div class="row" style="margin-top:18px">
      <a class="btn" id="continue" href="${esc(target)}" rel="noopener noreferrer" style="display:block;width:100%;box-sizing:border-box;text-align:center;font-size:18px;font-weight:700;padding:16px 18px">${ar
        ? (isTool ? "كمّل ونزّل الملف" : "كمّل دلوقتي") : (isTool ? "Continue and download" : "Continue to download")}</a>
    </div>
    <p class="lead" style="margin-top:22px;font-size:14px">${isTool
      ? (ar ? "صفحة التحميل على tools-library.pages.dev" : "Download page on tools-library.pages.dev")
      : (ar ? `لينك قصير <code>${esc(code)}</code> على tools-library.pages.dev`
            : `Short link <code>${esc(code)}</code> on tools-library.pages.dev`)}</p>
  </main>`;

  const adBlock = AD_ON_REDIRECT ? `
  var narrow = window.innerWidth < 780;
  var realWrite = document.write;
  var realWriteln = document.writeln;
  var activeSlot = null;
  document.write = document.writeln = function (html) {
    if (activeSlot) activeSlot.insertAdjacentHTML("beforeend", String(html));
  };
  function restoreWrite() {
    document.write = realWrite;
    document.writeln = realWriteln;
  }
  function mountAd(slotId, boxId, zoneKey, width, height) {
    var slot = document.getElementById(slotId);
    var adBox = document.getElementById(boxId);
    if (!slot || !adBox) return;
    activeSlot = slot;
    var conf = document.createElement("script");
    conf.type = "text/javascript";
    conf.text = 'atOptions = {"key":"' + zoneKey + '","format":"iframe","height":' + height + ',"width":' + width + ',"params":{}};';
    slot.appendChild(conf);
    var tag = document.createElement("script");
    tag.type = "text/javascript";
    tag.setAttribute("data-cfasync", "false");
    tag.src = "https://bauval.org/22/" + zoneKey;
    slot.appendChild(tag);
    function landed() {
      var nested = slot.querySelector("iframe");
      if (nested && nested.getBoundingClientRect().height > 10) return true;
      return !!(slot.querySelector("img, ins, object, embed"));
    }
    var checks = 0;
    var timer = setInterval(function () {
      checks += 1;
      if (landed()) {
        clearInterval(timer);
        adBox.style.display = "";
        return;
      }
      if (checks >= 9) {
        clearInterval(timer);
        if (adBox.parentNode) adBox.parentNode.removeChild(adBox);
      }
    }, 700);
  }
  mountAd("ad-slot", "adbox", narrow ? ${JSON.stringify(AD_ZONE_KEY_MOBILE)} : ${JSON.stringify(AD_ZONE_KEY)}, narrow ? 320 : 728, narrow ? 50 : 90);
  /* One box is the whole ad load of this page. The second unit that used to
     sit under the continue button is gone: two ads between a visitor and the
     file they came for is the pattern that makes a free site feel like a trap. */
  setTimeout(restoreWrite, 5000);
` : "";

  const scripts = `
<script>
(function () {
${adBlock}
})();
</script>`;

  return shell({
    lang,
    title: ar ? "صفحة تحويل" : "Redirecting",
    robots: "noindex,nofollow,noarchive",
    body,
    scripts
  });
}

/* ---------- 404 for a short link ------------------------------------ */

function missingPage(lang) {
  const ar = lang === "ar";
  return shell({
    lang,
    title: ar ? "اللينك مش موجود" : "That short link does not exist",
    robots: "noindex",
    body: `
  <main>
    <h1>${ar ? "اللينك مش موجود" : "That short link does not exist"}</h1>
    <p class="lead">${ar
      ? 'اللينك القصير ده مش موجود، أو اتشال. <a href="/shortener/ar">اعمل واحد جديد</a> أو <a href="/">ارجع للفهرس</a>.'
      : 'This short link does not exist, or it was removed. <a href="/shortener">Make a new one</a> or <a href="/">go back to the index</a>.'}</p>
  </main>`
  });
}

/* ---------- stats --------------------------------------------------- */

async function adminKey(env) {
  const row = await env.DB.prepare("SELECT v FROM config WHERE k = 'admin_key'").first();
  if (row && row.v) return row.v;
  const fresh = randomKey();
  try {
    await env.DB.prepare("INSERT INTO config (k, v) VALUES ('admin_key', ?)").bind(fresh).run();
    return fresh;
  } catch (e) {
    const again = await env.DB.prepare("SELECT v FROM config WHERE k = 'admin_key'").first();
    return again && again.v ? again.v : null;
  }
}

function sameKey(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function shortenUrl(value) {
  if (value.length <= 60) return value;
  return value.slice(0, 57) + "…";
}

function fmtTime(iso) {
  if (!iso) return "—";
  return iso.replace("T", " ").replace(/\.\d+Z$/, "").replace(/Z$/, "");
}

async function handleStats(request, url, env) {
  if (!env.DB) {
    return htmlPage(shell({
      lang: "en",
      title: "Storage not ready",
      robots: "noindex",
      body: `<main><h1>Storage not ready</h1><p class="lead">The database binding is missing, so there are no stats to show yet.</p></main>`
    }), 503);
  }
  await ensureSchema(env);
  const stored = await adminKey(env);
  if (!stored) {
    return htmlPage(shell({
      lang: "en", title: "Stats", robots: "noindex",
      body: `<main><h1>Stats</h1><p class="lead">The stats key could not be created.</p></main>`
    }), 503);
  }

  const given = url.searchParams.get("key");
  if (!given || !sameKey(given, stored)) {
    const lang = pickLang(request);
    return htmlPage(shell({
      lang, title: lang === "ar" ? "صفحة خاصة" : "Private page", robots: "noindex",
      body: `<main><h1>${lang === "ar" ? "صفحة خاصة" : "Private page"}</h1>
      <p class="lead">${lang === "ar" ? "الصفحة دي للمالك بس. لو معاك مفتاح الإحصائيات ضيفه للعنوان." : "This page is for the owner. If you have the stats key, add it to the address."}</p>
      <p class="lead"><a href="/shortener">${lang === "ar" ? "رجوع للمختصر" : "Back to the shortener"}</a></p></main>`
    }), 200, { "cache-control": "no-store" });
  }

  const rows = await env.DB.prepare(
    "SELECT code, url, created_at, clicks, last_click_at FROM links ORDER BY created_at DESC LIMIT 500"
  ).all();
  const list = (rows && rows.results) || [];
  const totalClicks = list.reduce((sum, row) => sum + (row.clicks || 0), 0);

  const body = `
  <main>
    <h1>Click stats</h1>
    <p class="lead">Every short link on this site, how many times it was opened, and when it was last opened. No IP address, no cookie, no visitor data is kept.</p>
    <div class="card">
      <div class="row" style="margin:0;gap:28px">
        <div><div class="lead" style="margin:0;font-size:13px">Links</div><div style="font-size:26px;font-weight:600">${list.length}</div></div>
        <div><div class="lead" style="margin:0;font-size:13px">Clicks</div><div style="font-size:26px;font-weight:600">${totalClicks}</div></div>
      </div>
    </div>
    ${list.length === 0 ? `<p class="lead">No links yet. <a href="/shortener">Make the first one</a>.</p>` : `
    <div class="card" style="padding:6px 14px;overflow-x:auto">
      <table>
        <thead><tr><th>Short link</th><th>Goes to</th><th>Clicks</th><th>Last click</th><th>Made</th><th></th></tr></thead>
        <tbody>
        ${list.map((row) => `
          <tr>
            <td><a href="/s/${esc(row.code)}" dir="ltr">/s/${esc(row.code)}</a></td>
            <td dir="ltr" style="word-break:break-all;max-width:280px"><span title="${esc(row.url)}">${esc(shortenUrl(row.url))}</span></td>
            <td><b>${row.clicks || 0}</b></td>
            <td>${row.last_click_at ? esc(fmtTime(row.last_click_at)) : "—"}</td>
            <td>${esc(fmtTime(row.created_at))}</td>
            <td><button class="btn ghost" style="padding:6px 10px;font-size:13px" data-code="${esc(row.code)}">Delete</button></td>
          </tr>`).join("")}
        </tbody>
      </table>
    </div>`}
    <p class="lead" style="font-size:14px">Times are UTC.</p>
  </main>`;

  const scripts = `
<script>
(function () {
  var key = ${JSON.stringify(stored)};
  var buttons = document.querySelectorAll("button[data-code]");
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener("click", function () {
      var code = this.getAttribute("data-code");
      if (!confirm("Delete /s/" + code + "?")) return;
      fetch("/api/links/delete", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ key: key, code: code })
      }).then(function (response) { return response.json(); }).then(function (data) {
        if (data && data.ok) location.reload();
        else alert("Could not delete that link.");
      }).catch(function () { alert("Could not reach the server."); });
    });
  }
})();
</script>`;

  return htmlPage(shell({
    lang: "en",
    title: "Click stats",
    robots: "noindex,nofollow",
    body,
    scripts
  }), 200, { "cache-control": "no-store", "x-robots-tag": "noindex" });
}

async function handleDelete(request, env) {
  if (request.method !== "POST") return json({ ok: false, error: "method" }, 405, { allow: "POST" });
  if (!env.DB) return json({ ok: false, error: "storage" }, 503);
  await ensureSchema(env);
  let payload;
  try { payload = await request.json(); } catch (e) { return json({ ok: false, error: "invalid" }, 400); }
  const stored = await env.DB.prepare("SELECT v FROM config WHERE k = 'admin_key'").first();
  if (!stored || !sameKey(payload && payload.key, stored.v)) return json({ ok: false, error: "forbidden" }, 403);
  const code = String((payload && payload.code) || "");
  if (!/^[a-z0-9]{4,16}$/i.test(code)) return json({ ok: false, error: "invalid" }, 400);
  await env.DB.prepare("DELETE FROM links WHERE code = ?").bind(code).run();
  return json({ ok: true });
}

/* ---------- router --------------------------------------------------- */

/* Reuse the site's existing Cloudflare Web Analytics beacon only on the requested pages. */
const analyticsBeacon = "<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{\"token\": \"939889a9d0994c92aea3a07f983f42c7\"}'></script><!-- End Cloudflare Web Analytics -->";

function addAnalyticsBeacon(html) {
  if (html.includes("static.cloudflareinsights.com/beacon.min.js")) return html;
  return html.replace(/<\/body>/i, analyticsBeacon + "\n</body>");
}

function downloadTargetKey(raw, baseUrl) {
  let target;
  try {
    target = new URL(raw, baseUrl);
  } catch (e) {
    return null;
  }
  if (target.username || target.password || target.search || target.hash) return null;
  const path = target.pathname;
  const bookRelease = target.hostname === "github.com" &&
    /^\/mwafak20100-max\/mwafak20100-max\.github\.io\/releases\/download\/library-pdfs\/[^/]+\.pdf$/i.test(path);
  const localDownload = target.hostname === SELF_HOST &&
    /^\/(?:books|templates)\/files\/[a-z0-9._-]+\.(?:pdf|docx|xlsx)$/i.test(path);
  // A program installer is served straight from its own page: no short link
  // and no ad page in front of it. The ad script on that page was sending
  // visitors off-site instead of handing them the file.
  return bookRelease || localDownload ? target.href : null;
}



/* A search box in the header of every page. It posts to /search/, which reads
   the prebuilt index and matches in the browser: no external service. */
const searchFormHTML = '<form class="tl-sf" action="/search/" method="get" role="search">' +
  '<input type="search" name="q" aria-label="{L}" placeholder="{P}" autocomplete="off">' +
  '<button type="submit" aria-label="{L}">\u2315</button></form>' +
  '<style>header{flex-wrap:wrap}.tl-sf{flex:1 1 100%;order:9;display:flex;gap:8px;margin:8px 0 0}' +
  '.tl-sf input{flex:1 1 auto;min-width:0;height:40px;border:1px solid #d7dbe3;border-radius:10px;padding:0 12px;font:inherit;font-size:15px;background:#fff;color:#1f2328}' +
  '.tl-sf button{height:40px;width:44px;border:1px solid #d7dbe3;border-radius:10px;background:#f6f7fb;color:#1f2328;font-size:17px;cursor:pointer}</style>';

function injectSearchForm(html) {
  if (html.indexOf('class="tl-sf"') !== -1) return html;
  const ar = /<html[^>]+lang="ar"/i.test(html);
  const block = searchFormHTML
    .replace(/\{L\}/g, ar ? "\u0627\u0628\u062d\u062b \u0641\u064a \u0627\u0644\u0645\u0648\u0642\u0639" : "Search the site")
    .replace(/\{P\}/g, ar ? "\u0627\u0628\u062d\u062b \u0641\u064a \u0627\u0644\u0645\u0648\u0642\u0639" : "Search the site");
  return html.replace(/<\/header>/i, block + '</header>');
}

/* Every content page gets one clear way home and one way to share. The five
   hundred static pages are built by many different workflows, so the control
   is injected here instead of being copied into every file. */
const navShareCSS = "<style>#tl-ns{position:fixed;left:14px;bottom:14px;z-index:2147483000;display:flex;gap:6px;background:#fff;border:1px solid #e5e7eb;border-radius:999px;padding:6px;box-shadow:0 6px 18px rgba(0,0,0,.12)}#tl-ns a,#tl-ns button{min-width:44px;height:44px;padding:0 14px;border:0;border-radius:999px;background:#f6f7fb;color:#1f2328;font:600 13.5px/1 system-ui,-apple-system,\"Segoe UI\",Tahoma,sans-serif;display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;text-decoration:none}#tl-ns a:active,#tl-ns button:active{background:#e8ecf5}#tl-ns-t{position:fixed;left:50%;transform:translateX(-50%);bottom:74px;z-index:2147483001;background:#1f2328;color:#fff;font:600 14px/1.4 system-ui,sans-serif;padding:10px 16px;border-radius:10px;opacity:0;pointer-events:none;transition:opacity .2s}#tl-ns-t.on{opacity:1}</style>";

function injectNavShare(html) {
  const ar = /<html[^>]+lang="ar"/i.test(html);
  const home = ar ? "\u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629" : "Home";
  const share = ar ? "\u0645\u0634\u0627\u0631\u0643\u0629" : "Share";
  const okMsg = ar ? "\u062a\u0645 \u0646\u0633\u062e \u0627\u0644\u0644\u064a\u0646\u0643 \u2713" : "Link copied \u2713";
  const failMsg = ar ? "\u0627\u0646\u0633\u062e \u0627\u0644\u0644\u064a\u0646\u0643 \u0645\u0646 \u0634\u0631\u064a\u0637 \u0627\u0644\u0639\u0646\u0648\u0627\u0646" : "Copy the link from the address bar";
  const block = navShareCSS +
    '<div id="tl-ns"><a href="/" aria-label="' + home + '" title="' + home + '">\u2302 ' + home + '</a>' +
    '<button type="button" id="tl-ns-share" aria-label="' + share + '" title="' + share + '">\u2197 ' + share + '</button></div>' +
    '<p id="tl-ns-t" role="status" aria-live="polite"></p>' +
    '<script>(function(){var b=document.getElementById("tl-ns-share");if(!b)return;' +
    'function toast(m){var t=document.getElementById("tl-ns-t");t.textContent=m;t.classList.add("on");setTimeout(function(){t.classList.remove("on")},2600)}' +
    'function fb(){var a=document.createElement("textarea");a.value=location.href;a.style.position="fixed";a.style.top="-1000px";document.body.appendChild(a);a.select();try{document.execCommand("copy");toast("' + okMsg + '")}catch(e){toast("' + failMsg + '")}document.body.removeChild(a)}' +
    'b.addEventListener("click",function(){var u=location.href;if(navigator.share){navigator.share({title:document.title,url:u}).catch(function(){})}else if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(u).then(function(){toast("' + okMsg + '")}).catch(fb)}else{fb()}})})();<\/script>';
  return html.replace(/<\/body>/i, block + "\n</body>");
}

/* One footer line on every page: who we are, the privacy policy, how to reach
   us, and the full page list. Most of the older pages had no footer at all, so
   a visitor (or an AdSense reviewer) who landed on a book or a research page
   had no way to reach the policy or the contact form. Pages that already carry
   a privacy link keep their own footer and get nothing added. */
function injectFooter(html) {
  const ar = /<html[^>]+lang="ar"/i.test(html);
  const t = ar
    ? { about: "\u0645\u0646 \u0646\u062d\u0646", privacy: "\u0627\u0644\u062e\u0635\u0648\u0635\u064a\u0629", contact: "\u062a\u0648\u0627\u0635\u0644 \u0645\u0639\u0646\u0627", all: "\u0643\u0644 \u0627\u0644\u0635\u0641\u062d\u0627\u062a", home: "\u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629" }
    : { about: "About", privacy: "Privacy", contact: "Contact", all: "All pages", home: "Home" };
  const block = '<style>#tl-foot{margin:40px 0 104px;padding:16px 10px 0;border-top:1px solid rgba(15,81,50,.16);font-size:13.5px;line-height:2.1;color:#5d6b7a;text-align:center}#tl-foot a{color:#0f5132;text-decoration:none;margin:0 9px;white-space:nowrap}#tl-foot a:hover{text-decoration:underline}</style>' +
    '<div id="tl-foot">' +
    '<a href="/">' + t.home + '</a>' +
    '<a href="/about/">' + t.about + '</a>' +
    '<a href="' + (ar ? "/privacy-ar" : "/privacy") + '">' + t.privacy + '</a>' +
    '<a href="/contact/">' + t.contact + '</a>' +
    '<a href="/all/">' + t.all + '</a></div>';
  return html.replace(/<\/body>/i, block + "\n</body>");
}

async function rewriteDownloadLinks(html, baseUrl, db) {
  if (!db) return html;
  const hasDownloads = /href\s*=\s*(["'])(?:https?:\/\/github\.com\/mwafak20100-max\/mwafak20100-max\.github\.io\/releases\/download\/library-pdfs\/[^"']+\.pdf|\/(?:books|templates)\/files\/[^"']+\.(?:pdf|docx|xlsx)|[^"']*\.(?:exe|msi|zip|apk))["']/i.test(html);
  if (!hasDownloads) return html;
  const result = await db.prepare("SELECT code, url FROM links").all();
  const byUrl = new Map();
  for (const row of (result && result.results) || []) {
    if (row && row.code && row.url && !byUrl.has(row.url)) byUrl.set(row.url, row.code);
  }
  const rewritten = html.replace(/(\bhref\s*=\s*)(["'])(.*?)\2/gi, (whole, prefix, quote, raw) => {
    const key = downloadTargetKey(raw.replace(/&amp;/gi, "&"), baseUrl);
    if (!key) return whole;
    const code = byUrl.get(key);
    return code ? `${prefix}${quote}https://${SELF_HOST}/s/${code}${quote}` : whole;
  });
  // A link that now points at the /s/ page must not keep its download
  // attribute: the browser would save that HTML page instead of showing it,
  // and the visitor would never reach the real file behind the button.
  return rewritten.replace(/<a\b[^>]*>/gi, (tag) =>
    /href\s*=\s*["'][^"']*\/s\/[A-Za-z0-9_-]+["']/i.test(tag) && /\sdownload(?:=""|=)?(?=[\s>])/i.test(tag)
      ? tag.replace(/\sdownload(?:=""|=)?(?=[\s>])/i, "")
      : tag);
}

/* ---------- school book requests ------------------------------------ */

/* A student asks for a book that is not on the school pages yet. One small
table, no IP address and no cookie stored, same as the short links. */
async function ensureRequestTable(env) {
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS book_requests (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, stage TEXT, note TEXT, created_at TEXT NOT NULL)"
  ).run();
}

function cleanText(value, max) {
  return String(value == null ? "" : value)
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

async function handleBookRequest(request, env) {
  if (request.method !== "POST") return json({ ok: false, error: "method" }, 405);
  if (!env.DB) return json({ ok: false, error: "storage" }, 503);
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ ok: false, error: "body" }, 400);
  }
  const title = cleanText(body && body.title, 200);
  const stage = cleanText(body && body.stage, 120);
  const note = cleanText(body && body.note, 500);
  if (title.length < 2) return json({ ok: false, error: "title" }, 400);
  try {
    await ensureRequestTable(env);
    const since = new Date(Date.now() - 86400000).toISOString();
    const today = await env.DB.prepare("SELECT COUNT(*) AS n FROM book_requests WHERE created_at >= ?").bind(since).first();
    if (today && today.n > 500) return json({ ok: false, error: "busy" }, 429);
    await env.DB.prepare(
      "INSERT INTO book_requests (title, stage, note, created_at) VALUES (?, ?, ?, ?)"
    ).bind(title, stage, note, new Date().toISOString()).run();
    return json({ ok: true });
  } catch (e) {
    return json({ ok: false, error: "server" }, 500);
  }
}

async function handleBookRequests(url, env) {
  if (!env.DB) return json({ ok: false, error: "storage" }, 503);
  await ensureSchema(env);
  const stored = await adminKey(env);
  const given = url.searchParams.get("key");
  if (!stored || !given || !sameKey(given, stored)) return json({ ok: false, error: "forbidden" }, 403);
  await ensureRequestTable(env);
  const rows = await env.DB.prepare(
    "SELECT title, stage, note, created_at FROM book_requests ORDER BY created_at DESC LIMIT 200"
  ).all();
  return json({ ok: true, requests: (rows && rows.results) || [] });
}

async function handleRequestList(request, url, env) {
  if (!env.DB) {
    return htmlPage(shell({ lang: "en", title: "Storage not ready", robots: "noindex",
      body: `<main><h1>Storage not ready</h1><p class="lead">The database binding is missing.</p></main>` }), 503);
  }
  await ensureSchema(env);
  const stored = await adminKey(env);
  const given = url.searchParams.get("key");
  if (!stored || !given || !sameKey(given, stored)) {
    return htmlPage(shell({ lang: "en", title: "Private page", robots: "noindex",
      body: `<main><h1>Private page</h1><p class="lead">This page is for the owner. If you have the stats key, add it to the address.</p></main>` }),
      200, { "cache-control": "no-store" });
  }
  await ensureRequestTable(env);
  const rows = await env.DB.prepare(
    "SELECT title, stage, note, created_at FROM book_requests ORDER BY created_at DESC LIMIT 500"
  ).all();
  const list = (rows && rows.results) || [];
  const table = list.length === 0
    ? `<p class="lead">Nothing yet.</p>`
    : `<div class="card" style="padding:6px 14px;overflow-x:auto"><table><thead><tr><th>Book</th><th>Stage</th><th>Note</th><th>When</th></tr></thead><tbody>` +
      list.map((r) => `<tr><td>${esc(r.title)}</td><td>${esc(r.stage || "—")}</td><td>${esc(r.note || "—")}</td><td>${esc(fmtTime(r.created_at))}</td></tr>`).join("") +
      `</tbody></table></div>`;
  const body = `<main><h1>Book requests</h1><p class="lead">What students asked for on the school pages. Newest first. No IP address or cookie is kept.</p>${table}</main>`;
  return htmlPage(shell({ lang: "en", title: "Book requests", robots: "noindex", body }), 200, { "cache-control": "no-store" });
}


export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const path = url.pathname;

  /* Search-engine ownership files must stay reachable on the old host with a
     200, so the old property can still be re-verified after the move. */
  const verifyName = path.replace(/^\/+/, "");
  const isVerifyFile = /^google[0-9a-z_-]*\.html$/i.test(verifyName) ||
    verifyName === "BingSiteAuth.xml" || /^yandex_[0-9a-z]+\.html$/i.test(verifyName) ||
    /^[0-9a-f]{12,}\.html$/i.test(verifyName);
  if (OLD_HOSTS.has(url.hostname.toLowerCase()) && !isVerifyFile) {
    return new Response(null, {
      status: 301,
      headers: {
        location: "https://" + SELF_HOST + path + url.search,
        "cache-control": "no-store"
      }
    });
  }

  try {
    if (path === "/api/book-request") return await handleBookRequest(request, env);
    if (path === "/api/book-requests") return await handleBookRequests(url, env);
    if (path === "/book-requests" || path === "/book-requests/") return await handleRequestList(request, url, env);
    if (path === "/api/links") return await handleCreate(request, env);
    if (path === "/api/links/delete") return await handleDelete(request, env);
    if (path.startsWith("/api/")) return json({ ok: false, error: "not_found" }, 404);

    if (path === "/s" || path === "/s/") {
      return new Response(null, { status: 302, headers: { location: "/shortener", "cache-control": "no-store" } });
    }
    if (path.startsWith("/s/")) {
      const code = path.slice(3).replace(/\/+$/, "");
      const lang = pickLang(request);
      if (!/^[a-z0-9-]{4,40}$/i.test(code)) {
        return htmlPage(missingPage(lang), 404, { "cache-control": "no-store", "x-robots-tag": "noindex" });
      }
      if (!env.DB) {
        return htmlPage(shell({
          lang,
          title: lang === "ar" ? "التخزين مش جاهز" : "Storage not ready",
          robots: "noindex",
          body: `<main><h1>${lang === "ar" ? "التخزين مش جاهز" : "Storage not ready"}</h1><p class="lead">${lang === "ar" ? "قاعدة البيانات مش مربوطة لسه." : "The database binding is missing."}</p></main>`
        }), 503, { "cache-control": "no-store" });
      }
      const isToolGate = TOOL_CODE.test(code) && !!TOOL_GATE[code];
      if (isToolGate ||
          (PROGRAM_CODE.test(code) && PROGRAM_FILES[code]) ||
          (GAME_CODE.test(code) && GAME_FILES[code])) {
        const target = "https://" + SELF_HOST +
          (isToolGate ? TOOL_GATE[code] : (PROGRAM_FILES[code] || GAME_FILES[code]));
        try {
          await ensureSchema(env);
          await env.DB.prepare(
            "INSERT OR IGNORE INTO links (code, url, created_at, clicks, last_click_at) VALUES (?, ?, ?, 0, NULL)"
          ).bind(code, target, new Date().toISOString()).run();
          const programCounted = env.DB.prepare(
            "UPDATE links SET clicks = clicks + 1, last_click_at = ? WHERE code = ?"
          ).bind(new Date().toISOString(), code).run().catch(() => {});
          if (context.waitUntil) context.waitUntil(programCounted);
        } catch (e) {}
        return htmlPage(await redirectPage(lang, target, code, isToolGate ? "tool" : "link"), 200, {
          "cache-control": "no-store",
          "x-robots-tag": "noindex,nofollow,noarchive",
          "referrer-policy": "strict-origin-when-cross-origin",
          "vary": "Accept-Language"
        });
      }

      await ensureSchema(env);
      const row = await env.DB.prepare("SELECT url FROM links WHERE code = ?").bind(code).first();
      if (!row || !row.url) {
        return htmlPage(missingPage(lang), 404, { "cache-control": "no-store", "x-robots-tag": "noindex" });
      }
      const counted = env.DB.prepare(
        "UPDATE links SET clicks = clicks + 1, last_click_at = ? WHERE code = ?"
      ).bind(new Date().toISOString(), code).run().catch(() => {});
      if (context.waitUntil) context.waitUntil(counted);
      return htmlPage(await redirectPage(lang, row.url, code), 200, {
        "cache-control": "no-store",
        "x-robots-tag": "noindex,nofollow,noarchive",
        "referrer-policy": "strict-origin-when-cross-origin",
        "vary": "Accept-Language"
      });
    }

    if (path === "/links" || path === "/links/") return await handleStats(request, url, env);

    if (path === "/shortener" || path === "/shortener/" || path === "/shortener.html") {
      return htmlPage(addAnalyticsBeacon(toolPage("en")), 200, { "cache-control": "public, max-age=0, must-revalidate" });
    }
    if (path === "/shortener/ar" || path === "/shortener/ar/") {
      return htmlPage(addAnalyticsBeacon(toolPage("ar")), 200, { "cache-control": "public, max-age=0, must-revalidate" });
    }
  } catch (error) {
    return json({ ok: false, error: "server", detail: String((error && error.message) || error).slice(0, 120) }, 500);
  }

  /* Static content pages keep their existing ad and canonical handling. The
     requested folders also receive the site's existing analytics beacon. */
  const response = await next();
  try {
    if (request.method !== "GET") return response;
    if (!response || response.status !== 200) return response;
    const staticContentPath = /^\/(books|learn|research|templates|school|ar\/game-codes)\//.test(path);
    const downloadContentPath = /^\/(books|templates)\//.test(path);
    const analyticsPath = /^\/(books|learn|spin|shortener|ar\/game-codes)\//.test(path);
    const programPath = /^\/[a-z0-9-]+\/?$/.test(path);
    /* Religious pages carry the one small banner too, so they get the script
       injected even though they are not program or static-content pages. */
    const religiousPath = /^\/(quran|prayer-times|islamic|islamic-books)(\/|$)/.test(path) || /^\/audio\/quran(\/|$)/.test(path);
    /* The sport section is a content section: same banner as the other pages. */
    const sportPath = /^\/sport(\/|$)/.test(path);
    /* The router guides are content pages too: same one banner under the title. */
    const routerPath = /^\/router(\/|$)/.test(path);
    /* The gift guide is a content page like the books and the router pages,
       so it carries the same one ad script. */
    const giftGuidePath = /^\/gift-guide(\/|$)/.test(path);
    /* The home page carries its own static ad tag, so without this it kept
       an old ?v= of adslot.js and never got the fixes. */
    const homePath = path === "/" || path === "/en" || path === "/en/";
    const type = response.headers.get("content-type") || "";
    if (type.indexOf("text/html") === -1) return response;
    const relevantPath = staticContentPath || analyticsPath || downloadContentPath || programPath || religiousPath || sportPath || routerPath || homePath;
    let patched = await response.text();
    /* The AdSense publisher snippet is added further down, once the ad loader
       is settled: a page that builds no ad box does not pay for the ad code,
       and the Quran and religious pages never get it. */
    /* The shared scripts were referenced with no version, so a browser could
       keep an old copy after a change. They are pinned to the current version
       here, before any early return, so every HTML page gets them. */
    patched = patched.replace(/(["'])((?:[^"']*\/)?assets\/common\.js)(["'])/g, function (m, q1, src, q2) {
      return q1 + src + "?v=2" + q2;
    });
    patched = patched.replace(/(["'])((?:[^"']*\/)?assets\/pdf-compress\.js)(["'])/g, function (m, q1, src, q2) {
      return q1 + src + "?v=3" + q2;
    });
    /* The oldest static pages still carry a beacon for a retired analytics
       token next to the live one Cloudflare injects itself, so those pages
       were counted twice. The stale copy is removed here and each page keeps
       exactly one beacon. */
    if (patched.indexOf("b7903adb534d43debfe998e05844c17d") !== -1) {
      patched = patched.replace(/<script\b[^>]*beacon\.min\.js[^>]*b7903adb534d43debfe998e05844c17d[^>]*>\s*<\/script>\s*/g, "");
    }
    /* Mondiad site-ownership check. One meta tag in the head of every page:
       no script, no network call, nothing else. Deleting these lines removes it. */
    if (patched.indexOf('name="mnd-ver"') === -1) {
      patched = patched.replace(/<\/head>/i, '<meta name="mnd-ver" content="nllsvyfdjfdk8lfm1mgla">\n</head>');
    }
    /* Microsoft Clarity: free session recordings and heatmaps. One script in the
       head of every HTML page; input and sensitive text are masked by default.
       Project id 101p5xrn9kk. Deleting this block removes Clarity completely. */
    const noClarityPath = /^\/(islamic|islamic-books|quran|prayer-times|adhkar)(\/|$)/.test(path);
    /* Every "alternatives" page states the same true thing about this site's own
       tools, once, right above the first section: free, no account, nothing
       renews, and the file is handled on the visitor's device. */
    if (/^\/alternatives\//.test(path) && patched.indexOf('id="tl-free-line"') === -1) {
      const freeLine = '<p id="tl-free-line" style="margin:20px 0;padding:12px 14px;border-left:3px solid #0f5132;background:#f3f8f4;border-radius:0 8px 8px 0;font-size:15.5px;line-height:1.85">Every tool on this site is free and runs in your browser: no account, no subscription, nothing renews automatically, and your file is processed on your own device, not on a server.</p>';
      patched = patched.replace(/<h2/i, freeLine + '<h2');
    }
    if (!noClarityPath && patched.indexOf("clarity.ms/tag") === -1) {
      patched = patched.replace(/<\/head>/i,
        '<script type="text/javascript">(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","101p5xrn9kk");</script>\n</head>');
    }
    /* Some page generators rewrite the header and drop the nav stylesheet, so
       the bar renders unstyled. Put the one line back: only where a sitenav
       exists, only when the page does not already ask for nav.css, and never
       twice. */
    if (patched.indexOf('class="sitenav"') !== -1 && patched.indexOf('nav.css') === -1) {
      patched = patched.replace(/<\/head>/i, '<link rel="stylesheet" href="/assets/nav.css?v=1">\n</head>');
    }
    /* One way home and one way to share on every content page. The Quran reader
       carries its own controls in its top bar, so it is left alone. */
    if (!/^\/s\//.test(path)) patched = injectSearchForm(patched);
    if (!/^\/s\//.test(path) && !/^\/quran(\/|$)/.test(path) && patched.indexOf('id="tl-ns"') === -1) {
      patched = injectNavShare(patched);
    }
    /* The bar is fixed at the bottom of the screen, so the last line of the
       page must not slide under it. Pages that already carry their own copy
       of the bar get the same room as the injected one. */
    if (patched.indexOf('id="tl-ns"') !== -1 && patched.indexOf("padding-bottom:80px") === -1) {
      patched = patched.replace("</body>", "<style>body{padding-bottom:80px}</style>\n</body>");
    }
    /* The footer line, on every HTML page, whatever its section. */
    if (!/^\/s\//.test(path) && patched.indexOf('id="tl-foot"') === -1 && !/href="[^"]*privacy/i.test(patched)) {
      patched = injectFooter(patched);
    }
    if (!relevantPath) {
      const plainHeaders = new Headers(response.headers);
      plainHeaders.delete("content-length");
      return new Response(patched, { status: response.status, headers: plainHeaders });
    }
    if ((downloadContentPath || programPath) && env.DB) patched = await rewriteDownloadLinks(patched, url.href, env.DB);
    if (staticContentPath && patched.indexOf('rel="canonical"') === -1) {
      const canonical = "https://" + SELF_HOST + (path.endsWith("/") ? path : path + "/");
      patched = patched.replace("</head>", '<link rel="canonical" href="' + canonical + '">\n</head>');
    }
    /* The ad script version is the page's own: an older ?v= is bumped to the
       current one, and a page that already asks for this version or a newer
       one keeps exactly what it asked for. */
    if (religiousPath) {
      /* Religious pages carry no ad at all. The loader is taken out of the
         page rather than hidden with CSS, and it is never added to them. */
      patched = patched.replace(/<script[^>]*\/assets\/adslot\.js[^>]*>\s*<\/script>\s*/g, "");
    } else {
      patched = patched.replace(/\/assets\/adslot\.js\?v=(\d+)/g, function (m, n) {
        return parseInt(n, 10) < 33 ? "/assets/adslot.js?v=33" : m;
      });
      if ((staticContentPath || sportPath || routerPath || giftGuidePath) && patched.indexOf("/assets/adslot.js") === -1) {
        patched = patched.replace("</body>", '<script src="/assets/adslot.js?v=33"></script>\n</body>');
      }
    }
    /* AdSense publisher snippet: only on a page that actually loads the ad
       loader, and never on the Quran or the other religious pages. Ad units
       still come from the AdSense account and from AD_ENABLED in adslot.js. */
    if (!religiousPath && patched.indexOf("/assets/adslot.js") !== -1 &&
        patched.indexOf("pagead2.googlesyndication.com") === -1 && patched.indexOf("</head>") !== -1) {
      patched = patched.replace("</head>", '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4106676698992986" crossorigin="anonymous"></script>\n</head>');
    }
    /* Cloudflare Pages injects the Web Analytics beacon on static pages, so the
       middleware only adds it to the pages this function renders itself. */
    if (path.indexOf("/shortener") === 0) patched = addAnalyticsBeacon(patched);
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    return new Response(patched, { status: response.status, headers });
  } catch (e) {
    return response;
  }
}
