#!/usr/bin/env python3
"""Give the seven /blog/router-* articles a head of their own.

Those pages were cloned from blog/merge-pdf-on-your-phone and kept its head:
og:url, og:title, og:description and the hreflang alternates all pointed at the
PDF article, the file had two </head> tags, and there was no JSON-LD. This
script rebuilds the head from each page's own title, description and canonical,
points the share image at the matching /router/ card, and adds JSON-LD
(BlogPosting + BreadcrumbList). The body is not touched.

Usage:
    python3 scripts/blog_router_heads.py           # rewrite pages that differ
    python3 scripts/blog_router_heads.py --check   # write nothing; exit 1 on drift
"""
import html
import json
import pathlib
import re
import sys

SITE = "https://tools-library.pages.dev"
ROOT = pathlib.Path(__file__).resolve().parent.parent

# article slug -> share card under assets/img/og/
CARD = {
    "router-d-link-not-opening": "router-d-link.png",
    "router-deco-from-the-app": "router-tp-link-deco.png",
    "router-huawei-password-on-sticker": "router-huawei.png",
    "router-stc-default-password": "router-stc.png",
    "router-tenda-find-the-address": "router-tenda.png",
    "router-tp-link-forgot-password": "router-tp-link.png",
    "router-we-no-single-address": "router-we.png",
}


def last(pattern, text, default=""):
    hits = re.findall(pattern, text, re.S)
    return html.unescape(hits[-1].strip()) if hits else default


def build(slug):
    path = ROOT / "blog" / slug / "index.html"
    src = path.read_text(encoding="utf-8")
    body_at = src.find("<body")
    if body_at < 0:
        raise SystemExit(f"{path}: no <body>")
    head_area, body = src[:body_at], src[body_at:]

    title = last(r"<title>(.*?)</title>", head_area)
    description = last(r'<meta name="description" content="(.*?)"', head_area)
    url = last(r'<link rel="canonical" href="([^"]+)"', head_area) or f"{SITE}/blog/{slug}/"
    if not title or not description:
        raise SystemExit(f"{path}: no title/description, refusing to guess")

    links = re.findall(r'<link rel="(?:icon|stylesheet)"[^>]*>', head_area)
    styles = re.findall(r"<style>.*?</style>", head_area, re.S)
    robots = re.search(r'<meta name="robots" content="([^"]*)"', head_area)
    robots = robots.group(1) if robots else "index,follow,max-image-preview:large,max-snippet:-1"

    image = f"{SITE}/assets/img/og/{CARD[slug]}"
    trail = [("الرئيسية", f"{SITE}/"), ("مقالات", f"{SITE}/blog/"), (title.split("|")[0].strip(), url)]

    ld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "BlogPosting",
                "@id": url + "#article",
                "headline": title.split("|")[0].strip(),
                "description": description,
                "url": url,
                "mainEntityOfPage": {"@type": "WebPage", "@id": url},
                "inLanguage": "ar",
                "image": {"@type": "ImageObject", "url": image, "width": 1200, "height": 630},
                "publisher": {
                    "@type": "Organization",
                    "name": "مكتبة تولز",
                    "logo": {"@type": "ImageObject", "url": f"{SITE}/assets/img/icon-64.png"},
                },
                "breadcrumb": {"@id": url + "#breadcrumb"},
            },
            {
                "@type": "BreadcrumbList",
                "@id": url + "#breadcrumb",
                "itemListElement": [
                    {"@type": "ListItem", "position": i + 1, "name": n, "item": u}
                    for i, (n, u) in enumerate(trail)
                ],
            },
        ],
    }

    t, d = html.escape(title, quote=True), html.escape(description, quote=True)
    parts = [
        "<!DOCTYPE html>",
        '<html lang="ar" dir="rtl">',
        "<head>",
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        f"<title>{t}</title>",
        f'<meta name="description" content="{d}">',
    ]
    parts.extend(links or ['<link rel="icon" href="/assets/img/icon-64.png">'])
    parts += [
        f'<meta name="robots" content="{robots}">',
        f'<link rel="canonical" href="{url}">',
        f'<link rel="alternate" hreflang="ar" href="{url}">',
        f'<link rel="alternate" hreflang="x-default" href="{url}">',
        '<meta property="og:type" content="article">',
        '<meta property="og:site_name" content="مكتبة تولز">',
        '<meta property="og:locale" content="ar_AR">',
        f'<meta property="og:url" content="{url}">',
        f'<meta property="og:title" content="{t}">',
        f'<meta property="og:description" content="{d}">',
        f'<meta property="og:image" content="{image}">',
        '<meta property="og:image:type" content="image/png">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{t}">',
        f'<meta name="twitter:description" content="{d}">',
        f'<meta name="twitter:image" content="{image}">',
        f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>',
    ]
    parts.extend(styles)
    parts.append("</head>")
    return path, "\n".join(parts) + "\n" + body, title


def main():
    check = "--check" in sys.argv[1:]
    drift = []
    for slug in CARD:
        path, new, title = build(slug)
        old = path.read_text(encoding="utf-8")
        if new == old:
            continue
        drift.append(str(path.relative_to(ROOT)))
        if not check:
            path.write_text(new, encoding="utf-8")
            print(f"{path.relative_to(ROOT)}  title={len(title)}")
    if check:
        if drift:
            print("head out of date, run: python3 scripts/blog_router_heads.py")
            for d in drift:
                print("  " + d)
            sys.exit(1)
        print(f"all {len(CARD)} router articles carry their own head and JSON-LD")


if __name__ == "__main__":
    main()
