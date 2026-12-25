#!/usr/bin/env python3
"""Rebuild the <head> of every /router/ page from one template.

Why this exists: the router pages kept losing their SEO tags whenever the
pages were regenerated, because each page carried its own hand-written head.
This script is the single source of truth for the head of router/index.html
and router/*/index.html. Run it after editing any router page:

    python3 scripts/router_pages.py

It keeps the page body exactly as it is and rewrites the head so every page
has: canonical, og:title / og:description / og:image / og:url, twitter:card,
and JSON-LD (WebPage + BreadcrumbList). Any other JSON-LD block already on the
page (e.g. HowTo) is preserved. Safe to run repeatedly.
"""
import html
import json
import pathlib
import re
import sys

SITE = "https://tools-library.pages.dev"
ROOT = pathlib.Path(__file__).resolve().parent.parent
OG_DIR = "assets/img/og"

# slug -> (brand shown on the share card, card file)
CARDS = {
    "": ("ضبط الراوتر", "router.png"),
    "tp-link": ("TP-Link", "router-tp-link.png"),
    "d-link": ("D-Link", "router-d-link.png"),
    "huawei": ("Huawei", "router-huawei.png"),
    "tp-link-deco": ("TP-Link Deco", "router-tp-link-deco.png"),
    "tenda": ("Tenda", "router-tenda.png"),
    "stc": ("STC", "router-stc.png"),
    "we": ("WE", "router-we.png"),
}


def page_path(slug):
    return ROOT / "router" / slug / "index.html" if slug else ROOT / "router" / "index.html"


def page_url(slug):
    return f"{SITE}/router/{slug}/" if slug else f"{SITE}/router/"


def one(pattern, text, default=""):
    m = re.search(pattern, text, re.S)
    return html.unescape(m.group(1).strip()) if m else default


def crumbs_from_body(body):
    """Read the visible breadcrumb line into [(name, url_or_None), ...]."""
    m = re.search(r'<p class="crumbs">(.*?)</p>', body, re.S)
    if not m:
        return []
    out = []
    for tok in re.finditer(r'<a href="([^"]*)"[^>]*>(.*?)</a>|<span>(.*?)</span>', m.group(1), re.S):
        if tok.group(1) is not None:
            out.append((re.sub(r"<[^>]+>", "", tok.group(2)).strip(), tok.group(1)))
        else:
            out.append((re.sub(r"<[^>]+>", "", tok.group(3)).strip(), None))
    return [c for c in out if c[0]]


def head_for(slug, title, description, links, styles, keep_ld):
    url = page_url(slug)
    _, card = CARDS.get(slug, ("", "router.png"))
    image = f"{SITE}/{OG_DIR}/{card}"
    alt = f"ضبط الراوتر — {CARDS.get(slug, ('', ''))[0]}" if slug else "ضبط الراوتر لكل ماركة"
    trail = [("الرئيسية", f"{SITE}/"), ("ضبط الراوتر", f"{SITE}/router/")]
    if slug:
        trail.append((title.split(":")[0], url))
    ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebPage",
                "@id": url + "#webpage",
                "url": url,
                "name": title,
                "description": description,
                "inLanguage": "ar",
                "isPartOf": {"@type": "WebSite", "@id": f"{SITE}/#website", "name": "مكتبة تولز", "url": f"{SITE}/"},
                "primaryImageOfPage": {"@type": "ImageObject", "url": image, "width": 1200, "height": 630},
                "breadcrumb": {"@id": url + "#breadcrumb"},
            },
            {
                "@type": "BreadcrumbList",
                "@id": url + "#breadcrumb",
                "itemListElement": [
                    {"@type": "ListItem", "position": i + 1, "name": name, "item": href}
                    for i, (name, href) in enumerate(trail)
                ],
            },
        ],
    }
    t = html.escape(title, quote=True)
    d = html.escape(description, quote=True)
    parts = [
        '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        f"<title>{t}</title>",
        f'<meta name="description" content="{d}">',
    ]
    # Reuse whatever icon/stylesheet links the page already carries, so another
    # script bumping a cache-busting version is not undone here.
    parts.extend(links or ['<link rel="icon" href="/assets/img/icon-64.png">',
                           '<link rel="stylesheet" href="/assets/style.css?v=2">'])
    parts += [
        f'<link rel="canonical" href="{url}">',
        f'<meta property="og:type" content="article">',
        '<meta property="og:site_name" content="مكتبة تولز">',
        '<meta property="og:locale" content="ar_AR">',
        f'<meta property="og:url" content="{url}">',
        f'<meta property="og:title" content="{t}">',
        f'<meta property="og:description" content="{d}">',
        f'<meta property="og:image" content="{image}">',
        '<meta property="og:image:type" content="image/png">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        f'<meta property="og:image:alt" content="{html.escape(alt, quote=True)}">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{t}">',
        f'<meta name="twitter:description" content="{d}">',
        f'<meta name="twitter:image" content="{image}">',
        f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>',
    ]
    parts.extend(styles)
    parts.extend(keep_ld)
    return "\n".join(parts) + "\n</head>"


def rebuild(slug):
    path = page_path(slug)
    src = path.read_text(encoding="utf-8")
    title = one(r"<title>(.*?)</title>", src)
    description = one(r'<meta name="description" content="(.*?)"', src)
    if not title or not description:
        raise SystemExit(f"{path}: no title/description, refusing to guess")
    head_end = src.find("</head>")
    links = re.findall(r'<link rel="(?:icon|stylesheet)"[^>]*>', src[:head_end] if head_end > 0 else src)
    styles = re.findall(r"<style>.*?</style>", src, re.S)
    keep_ld = [
        f'<script type="application/ld+json">{b}</script>'
        for b in re.findall(r'<script type="application/ld\+json">(.*?)</script>', src, re.S)
        if '"WebPage"' not in b and '"BreadcrumbList"' not in b
    ]
    i = src.find("<body")
    if i < 0:
        raise SystemExit(f"{path}: no <body>")
    new = head_for(slug, title, description, links, styles, keep_ld) + src[i:]
    return path, new, title, description


def main():
    args = [a for a in sys.argv[1:] if a != "--check"]
    check = "--check" in sys.argv[1:]
    only = args or list(CARDS)
    drift = []
    for slug in only:
        path, new, title, description = rebuild(slug)
        old = path.read_text(encoding="utf-8")
        if check:
            if new != old:
                drift.append(str(path.relative_to(ROOT)))
            continue
        if new != old:
            path.write_text(new, encoding="utf-8")
        print(f"{path.relative_to(ROOT)}  title={len(title)}  desc={len(description)}")
    if check:
        if drift:
            print("head out of date, run: python3 scripts/router_pages.py")
            for d in drift:
                print("  " + d)
            sys.exit(1)
        print(f"all {len(only)} router pages carry canonical, og:*, twitter:card, JSON-LD")


if __name__ == "__main__":
    main()
