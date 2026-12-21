#!/usr/bin/env python3
"""Build /sport/today/ (today's matches) from the PitchAPI free plan.

Runs from GitHub Actions (.github/workflows/sport-today.yml) three times a day.
Writes sport/today/index.html and sport/today/today.json, keeps the sport hub,
the site nav and both sitemaps in step, and exits non-zero without touching the
page when the API cannot be reached, so the last good page stays live.

The competition list and the broadcaster map live in sport/today/channels.json,
so a channel can be corrected by hand without touching this script.

Env: PITCH_API_KEY (required).
"""

import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "sport", "today")
MAP_FILE = os.path.join(OUT_DIR, "channels.json")
PAGE_FILE = os.path.join(OUT_DIR, "index.html")
JSON_FILE = os.path.join(OUT_DIR, "today.json")
NAV_PARTIAL = os.path.join(ROOT, "_partials", "sitenav.html")
HUB_PAGE = os.path.join(ROOT, "sport", "index.html")
SITEMAPS = [os.path.join(ROOT, "sitemap-sport.xml"), os.path.join(ROOT, "sitemap.xml")]

SITE = "https://tools-library.pages.dev"
API = "https://api.pitchapi.dev"
TZ = ZoneInfo("Africa/Cairo")
UA = "tools-library-sport-today/1.0 (+https://tools-library.pages.dev/sport/today/)"

MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
          "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]

STYLE = """<style>
.updated{font-size:14px;color:#6b7280;margin:6px 0 8px}
.trust{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 0}
.trust span{background:#fff;border:1px solid var(--line);border-radius:10px;padding:8px 12px;font-size:14px;color:var(--muted)}
.trust b{color:var(--ink)}
.tw{overflow-x:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--line);border-radius:12px;background:#fff;margin:14px 0 6px}
.tw table{width:100%;border-collapse:collapse;font-size:14.5px;min-width:520px}
.tw th,.tw td{padding:10px 12px;border-bottom:1px solid var(--line);text-align:right;vertical-align:top}
.tw th{background:#f7f8fa;font-weight:700;font-size:13.5px;color:#374151;white-space:nowrap}
.tw td.num{white-space:nowrap;font-variant-numeric:tabular-nums}
.t{display:inline-block;white-space:nowrap}
.v{display:inline-block}
.tw tr:last-child td{border-bottom:0}
.note{background:#fffaeb;border:1px solid #f0b429;border-radius:10px;padding:12px 14px;font-size:15px;margin:14px 0}
.src{margin:8px 0 0;padding-inline-start:20px;font-size:14.5px;line-height:1.8}
.src li{margin:6px 0}
.footline{color:var(--muted);font-size:12.5px;margin-top:26px;line-height:1.7}
@media (max-width:480px){
  h1{font-size:23px}
  .lead{font-size:15.5px}
}
@media (max-width:560px){
  .tw{border:0;background:transparent;overflow:visible}
  .tw table{display:block;min-width:0;width:100%;font-size:14.5px}
  .tw thead{display:none}
  .tw tbody{display:block}
  .tw tr{display:block;background:#fff;border:1px solid var(--line);border-radius:12px;margin:0 0 10px;padding:6px 4px}
  .tw td{display:flex;justify-content:space-between;gap:12px;border:0;padding:6px 12px;text-align:right}
  .tw td:before{content:attr(data-label);color:#6b7280;font-size:13px;flex:0 0 auto}
  .tw td{white-space:nowrap}
  .tw td[data-label="الماتش"]{white-space:normal}
}
</style>"""


FOOTER = ('  <footer>\n    <span>قسم الدش والقنوات الرياضية بيشرح الترددات الرسمية وضبط الريسيفر '
          'والقنوات المفتوحة والقنوات الناقلة الرسمية بس. مفيش أكواد تشفير ولا شيرنج ولا سيرفرات مدفوعة. '
          'كل صفحة مكتوب فيها تاريخ آخر تحقق ومصدرها. <a href="/sport/">قسم الرياضة</a> · '
          '<a href="/books/">مكتبة الكتب</a> · <a href="/privacy-ar">الخصوصية</a></span>\n  </footer>')


def ar_digits(text):
    return str(text).translate(str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩"))


def ar_date(dt):
    return "%s %s %s" % (ar_digits(dt.day), MONTHS[dt.month - 1], ar_digits(dt.year))


def ar_clock(dt):
    hour = dt.hour % 12 or 12
    suffix = "ص" if dt.hour < 12 else "م"
    # no space between the digits and the ص/م suffix: the mobile card layout
    # must never break the time across two lines
    return "%s:%s%s" % (ar_digits(hour), ar_digits("%02d" % dt.minute), suffix)


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def write_if_changed(path, content):
    old = read(path) if os.path.exists(path) else None
    if old == content:
        return False
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(content)
    return True


def api_get(path, key, tries=3):
    url = API + path
    last = None
    for attempt in range(tries):
        req = urllib.request.Request(url, headers={
            "X-API-KEY": key,
            "User-Agent": UA,
            "Accept": "application/json",
        })
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode("utf-8"))
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, json.JSONDecodeError) as exc:
            last = exc
            time.sleep(2 * (attempt + 1))
    raise RuntimeError("GET %s failed: %s" % (path, last))


def load_map():
    data = json.loads(read(MAP_FILE))
    return [lg for lg in data["leagues"]]


def league_id_of(row):
    league = row.get("league")
    if isinstance(league, dict):
        return league.get("id") or league.get("league_id")
    if isinstance(league, str):
        return league
    return row.get("league_id") or row.get("leagueId")


def team_name(row, side):
    for key in (side + "_team", side + "Team", side):
        value = row.get(key)
        if isinstance(value, dict):
            name = value.get("name") or value.get("short_name")
            if name:
                return name
        elif isinstance(value, str) and value:
            return value
    return ""


def collect(leagues, key, today):
    """Every fixture of every tracked competition whose Cairo date is today.

    One request per UTC day covers the whole catalogue, so the map only has to
    translate a league id into the label and the channel we show.
    """
    by_id = {lg["id"]: lg for lg in leagues if lg.get("id")}
    dates = [today - timedelta(days=1), today, today + timedelta(days=1)]
    matches, failed = {}, []
    for day in dates:
        try:
            payload = api_get("/v1/date/%s?status=all" % day.isoformat(), key)
        except RuntimeError as exc:
            print("warn: %s" % exc)
            failed.append(day.isoformat())
            continue
        for row in (payload.get("data") or {}).get("matches") or []:
            league = by_id.get(league_id_of(row))
            if not league:
                continue
            kickoff = row.get("time_utc") or row.get("kickoff_utc")
            if not kickoff:
                continue
            local = datetime.fromisoformat(kickoff.replace("Z", "+00:00")).astimezone(TZ)
            if local.date() != today:
                continue
            matches[row.get("id")] = {
                "league": league["key"],
                "label": league["label"],
                "home": team_name(row, "home"),
                "away": team_name(row, "away"),
                "kickoff_utc": kickoff,
                "kickoff_local": local.strftime("%H:%M"),
                "status": row.get("status") or "",
                "score": score_of(row),
                "channel": league.get("channel") or "",
                "page": league.get("page") or "",
            }
    ordered = sorted(matches.values(), key=lambda m: (m["kickoff_utc"], m["label"]))
    return ordered, failed


def score_of(row):
    home, away = row.get("homeTeamScore"), row.get("awayTeamScore")
    if home is None or away is None:
        return ""
    return "%s - %s" % (home, away)


def nav_block(url):
    """Same markup scripts/sync_sitenav.py renders, so the daily run never drifts."""
    links = [(m.group(1), m.group(2).strip())
             for m in re.finditer(r'<a href="([^"]+)"[^>]*>([^<]*)</a>', read(NAV_PARTIAL))]
    best = None
    for href, _ in links:
        if href != "/" and "#" not in href and url.startswith(href):
            if best is None or len(href) > len(best):
                best = href
    lines = ['<nav class="sitenav" aria-label="أقسام الموقع">']
    for href, label in links:
        current = ' aria-current="page"' if href == best else ""
        lines.append('<a href="%s"%s>%s</a>' % (href, current, label))
    lines.append("</nav>")
    return "\n".join(lines)


def render(matches, leagues, generated, failed):
    today = generated.date()
    stamp = "%s، %s" % (ar_date(generated), ar_clock(generated))
    title = "ماتشات النهاردة: المواعيد والقناة الناقلة | مكتبة تولز"
    desc = ("جدول ماتشات النهاردة في البطولات اللي بنتابعها، بتوقيت القاهرة، ومع كل ماتش القناة الناقلة "
            "الرسمية لو معروفة. الجدول بيتحدّث لوحده كل يوم من مصدر بيانات.")
    canonical = SITE + "/sport/today/"

    groups = []
    for league in leagues:
        rows = [m for m in matches if m["league"] == league["key"]]
        if rows:
            groups.append((league, rows))

    parts = []
    if groups:
        for league, rows in groups:
            body = []
            for m in rows:
                when = ar_clock(datetime.fromisoformat(m["kickoff_utc"].replace("Z", "+00:00")).astimezone(TZ))
                teams = '<span class="ltr">%s</span> × <span class="ltr">%s</span>' % (m["home"], m["away"])
                if m["score"]:
                    teams += ' <b class="ltr">(%s)</b>' % m["score"]
                channel = m["channel"] or "—"
                body.append('<tr><td class="num" data-label="الوقت"><span class="t">%s</span></td>'
                            '<td data-label="الماتش"><span class="v">%s</span></td>'
                            '<td data-label="القناة">%s</td></tr>' % (when, teams, channel))
            link = ('<p style="margin:0 0 8px"><a href="%s">صفحة %s: القناة الناقلة الرسمية</a></p>'
                    % (league["page"], league["label"])) if league.get("page") else ""
            parts.append(
                '<div class="card">\n<h2 style="font-size:19px;margin:0 0 8px">%s</h2>\n%s\n'
                '<div class="tw"><table>\n<thead><tr><th>الوقت</th><th>الماتش</th><th>القناة الناقلة</th></tr></thead>\n'
                '<tbody>\n%s\n</tbody></table></div>\n</div>' % (league["label"], link, "\n".join(body)))
    else:
        parts.append('<div class="card">\n<h2 style="font-size:19px;margin:0 0 8px">مفيش ماتشات النهاردة</h2>\n'
                     '<p style="margin:0">مفيش ماتشات في البطولات اللي بنتابعها بتاريخ %s. '
                     'شوف <a href="/sport/match-schedule/">صفحة مواعيد الماتشات</a> لبقية الجدول.</p>\n</div>'
                     % ar_date(today))

    if failed:
        parts.append('<div class="note">مصدر البيانات مردّش على: %s. لو الماتشات ناقصة، '
                     'الصفحة دي هتتحدّث تاني في التشغيل الجاي.</div>' % "، ".join(failed))

    faq = [
        ("المواعيد بتوقيت إيه؟", "كل المواعيد في الجدول بتوقيت القاهرة، ومكتوب جنبها ص (صباحًا) أو م (مساءً)."),
        ("الصفحة بتتحدّث إمتى؟",
         "الجدول بيتولّد تلقائيًا من مصدر البيانات ٣ مرات في اليوم. لو الماتش اتأجل أو اتغيّر، بيتصحّح في التحديث الجاي."),
        ("ليه بطولة مش ظاهرة في الجدول؟", "لأن مفيش ماتشات فيها النهاردة. البطولات اللي بنتابعها ثابتة في الجدول."),
        ("القناة مكتوب جنبها شرطة (—) ليه؟",
         "معناها إن القناة الرسمية مش ثابتة، وبتتعلن من البطولة نفسها لكل سوق على حدة. افتح صفحة البطولة من الجدول."),
    ]
    faq_html = "".join('<h3 style="font-size:17px;margin:16px 0 4px">%s</h3><p style="margin:0">%s</p>' % q for q in faq)

    sources = ('<ul class="src"><li>بيانات الماتشات والمواعيد: <a href="https://pitchapi.dev/" rel="nofollow noopener" '
               'target="_blank">PitchAPI</a> — آخر تحديث %s</li>'
               '<li>القنوات الناقلة: صفحات البطولات في القسم دي، وكل صفحة فيها مصدرها الرسمي وتاريخ التحقق.</li></ul>'
               % stamp)

    ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Article",
                "@id": canonical + "#article",
                "headline": "ماتشات النهاردة: المواعيد والقناة الناقلة",
                "description": desc,
                "inLanguage": "ar",
                "datePublished": today.isoformat(),
                "dateModified": today.isoformat(),
                "isPartOf": {"@id": SITE + "/#website"},
                "mainEntityOfPage": {"@id": canonical},
                "author": {"@type": "Organization", "name": "مكتبة تولز"},
                "publisher": {"@type": "Organization", "name": "مكتبة تولز"},
            },
            {
                "@type": "FAQPage",
                "@id": canonical + "#faq",
                "mainEntity": [
                    {"@type": "Question", "name": q,
                     "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq
                ],
            },
        ],
    }

    return """<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="icon" href="/assets/img/icon-64.png">
<link rel="stylesheet" href="/assets/style.css?v=2">
<link rel="stylesheet" href="/assets/nav.css?v=2">
{style}
<link rel="canonical" href="{canonical}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<meta property="og:type" content="article">
<meta property="og:site_name" content="مكتبة تولز">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{site}/assets/img/og/index.png">
<meta property="og:locale" content="ar_EG">
<meta name="twitter:card" content="summary">
<script type="application/ld+json">
{ld}
</script>
</head>
<body class="reading wide">
<div class="wrap">
  <header>
    <div class="brand"><img src="/assets/img/icon-64.png" alt="">مكتبة تولز</div>
    <a class="langbtn" href="/">الرئيسية</a>
  </header>
<div class="sitebar">{nav}</div>
<p class="crumbs"><a href="/">الرئيسية</a> / <a href="/sport/">الرياضة</a> / ماتشات النهاردة</p>

<h1>ماتشات النهاردة: المواعيد والقناة الناقلة</h1>
<p class="lead">جدول ماتشات النهاردة في البطولات اللي بنتابعها، بتوقيت القاهرة، ومع كل ماتش القناة الناقلة الرسمية لو معروفة. الجدول بيتحدّث لوحده كل يوم.</p>
<p class="updated">آخر تحديث: {stamp} · عدد الماتشات: {count}</p>
<div class="trust"><span><b>تحديث تلقائي</b></span><span><b>توقيت القاهرة</b></span><span><b>مصدر بيانات</b></span><span><b>مفيش لينكات بث</b></span></div>

{parts}

<div class="card faq"><h2>أسئلة بتتكرر</h2>{faq}</div>
<div class="card">
<h2 style="font-size:19px;margin:0 0 8px">المصادر</h2>
{sources}
<p class="footline">المواعيد ممكن تتغير قبل الماتش. الجدول بيتحدّث تلقائيًا، ولو حصل تغيير في القناة الناقلة بيتعدّل في صفحة البطولة الأول.</p>
</div>

{footer}
</div>
</body>
</html>
""".format(title=title, desc=desc, canonical=canonical, site=SITE,
           ld=json.dumps(ld, ensure_ascii=False, indent=1), nav=nav_block("/sport/today/"),
           style=STYLE, stamp=stamp, count=ar_digits(len(matches)), parts="\n\n".join(parts),
           faq=faq_html, sources=sources, footer=FOOTER)


def ensure_nav():
    src = read(NAV_PARTIAL)
    if 'href="/sport/today/"' in src:
        return False
    new = src.replace('<a href="/sport/">الرياضة</a>',
                      '<a href="/sport/">الرياضة</a>\n<a href="/sport/today/">ماتشات النهاردة</a>', 1)
    if new == src:
        raise RuntimeError("nav partial: /sport/ link not found")
    write_if_changed(NAV_PARTIAL, new)
    return True


def ensure_hub():
    src = read(HUB_PAGE)
    if 'href="/sport/today/"' in src:
        return False
    card = ('<div class="bx">\n'
            '<div class="bxt"><a href="/sport/today/" style="color:inherit;text-decoration:none">ماتشات النهاردة</a></div>\n'
            '<div class="bxd">جدول ماتشات اليوم في البطولات اللي بنتابعها، بتوقيت القاهرة، ومع كل ماتش القناة الناقلة.</div>\n'
            '<div class="bxm">بيتحدّث لوحده كل يوم</div>\n'
            '<a class="btn" href="/sport/today/">افتح الصفحة</a>\n'
            '</div>\n')
    marker = '<div class="grid">\n'
    if marker not in src:
        raise RuntimeError("sport hub: grid not found")
    write_if_changed(HUB_PAGE, src.replace(marker, marker + card, 1))
    return True


def ensure_sitemap(path, today):
    src = read(path)
    block = ('  <url>\n'
             '    <loc>%s/sport/today/</loc>\n'
             '    <lastmod>%s</lastmod>\n'
             '    <changefreq>daily</changefreq>\n'
             '    <priority>0.8</priority>\n'
             '  </url>\n') % (SITE, today.isoformat())
    cleaned = re.sub(r'  <url>\s*<loc>%s/sport/today/</loc>.*?</url>\n' % re.escape(SITE), "", src, flags=re.S)
    if "</urlset>" not in cleaned:
        raise RuntimeError("%s: urlset not found" % path)
    write_if_changed(path, cleaned.replace("</urlset>", block + "</urlset>", 1))
    return True


def main():
    key = os.environ.get("PITCH_API_KEY", "").strip()
    if not key:
        print("error: PITCH_API_KEY is not set", file=sys.stderr)
        return 2

    # The nav, the hub card and the sitemaps go in first: the page's own nav is
    # rendered from the partial, and scripts/sync_sitenav.py marks the longest
    # matching link as the current page, so the order matters.
    ensure_nav()
    ensure_hub()

    leagues = load_map()
    now = datetime.now(TZ)
    for path in SITEMAPS:
        ensure_sitemap(path, now.date())

    matches, failed = collect(leagues, key, now.date())
    if failed:
        print("error: the API did not answer for %s, keeping the last page" % failed, file=sys.stderr)
        return 1

    write_if_changed(PAGE_FILE, render(matches, leagues, now, failed))
    write_if_changed(JSON_FILE, json.dumps({
        "generated_at": now.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "date": now.date().isoformat(),
        "timezone": "Africa/Cairo",
        "count": len(matches),
        "failed_leagues": failed,
        "matches": matches,
    }, ensure_ascii=False, indent=1) + "\n")

    print("matches: %d | leagues with matches: %d | failed: %s"
          % (len(matches), len({m["league"] for m in matches}), failed or "none"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
