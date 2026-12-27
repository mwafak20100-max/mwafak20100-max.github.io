#!/usr/bin/env python3
"""Keep the site nav in step with one source of truth.

The shared links live in _partials/sitenav.html (Arabic) and
_partials/sitenav-en.html (English). Every page that has a
<nav class="sitenav"> block, or the <!--NAV--> marker, gets every shared link,
in the shared order. Section-only links a page already has (for example
/quran/ on the adhkar pages or /ar/game-codes/ on the codes pages) are kept,
so nothing a page offers today disappears.

A page never keeps the other language's anchors: English pages drop /#tools and
/#programs, Arabic pages drop /en/#tools and /en/#programs.

The current section is marked with aria-current="page".

Usage:
    python3 scripts/sync_sitenav.py           # rewrite pages that differ
    python3 scripts/sync_sitenav.py --check   # write nothing; exit 1 if any differ
"""

import argparse
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PARTIAL_AR = os.path.join(ROOT, "_partials", "sitenav.html")
PARTIAL_EN = os.path.join(ROOT, "_partials", "sitenav-en.html")

NAV_RE = re.compile(r'<nav class="sitenav"[^>]*>.*?</nav>', re.S)
LINK_RE = re.compile(r'<a href="([^"]+)"[^>]*>([^<]*)</a>')
MARKER = "<!--NAV-->"
SKIP_DIRS = {".git", "node_modules", "_partials"}

AR_ONLY_ANCHORS = {"/#tools", "/#programs"}
EN_ONLY_ANCHORS = {"/en/#tools", "/en/#programs"}


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def is_english(html):
    m = re.search(r'<html[^>]*\blang="([^"]+)"', html, re.I)
    return bool(m) and m.group(1).lower().startswith("en")


def page_url(path):
    rel = os.path.relpath(path, ROOT).replace(os.sep, "/")
    if rel.endswith("index.html"):
        rel = rel[: -len("index.html")]
    return "/" + rel


def partial_links(text):
    return [(m.group(1), m.group(2).strip()) for m in LINK_RE.finditer(text)]


def merge(existing, shared, english):
    """Add every shared link the page lacks, at its shared position.

    Links are unique by label. When a page carries its own link with the same
    label as a shared one (an English page with /services/ next to the shared
    /en/services/), the shared link wins and the page's copy is dropped, so no
    page shows the same entry twice.
    """
    wrong = AR_ONLY_ANCHORS if english else EN_ONLY_ANCHORS
    labels = dict(shared)
    shared_labels = {t.strip().casefold() for _, t in shared}
    # a shared link always carries the shared label, so an English page never
    # shows an Arabic label (and the other way round)
    out = []
    seen = set()
    for h, t in existing:
        if h in wrong:
            continue
        lab = labels.get(h, t).strip()
        key = lab.casefold()
        if key in shared_labels or key in seen:
            continue
        seen.add(key)
        out.append((h, lab))
    for idx, (href, label) in enumerate(shared):
        if any(h == href for h, _ in out):
            continue
        pos = 0
        for prev_href, _ in reversed(shared[:idx]):
            hit = next((i for i, (h, _) in enumerate(out) if h == prev_href), None)
            if hit is not None:
                pos = hit + 1
                break
        out.insert(pos, (href, label))
    return out


def render(links, url, aria_label):
    lines = ['<nav class="sitenav" aria-label="%s">' % aria_label]
    best = None
    for href, _ in links:
        if href != "/" and "#" not in href and url.startswith(href):
            if best is None or len(href) > len(best):
                best = href
    for href, label in links:
        current = ' aria-current="page"' if href == best else ""
        lines.append('<a href="%s"%s>%s</a>' % (href, current, label))
    lines.append("</nav>")
    return "\n".join(lines)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="report differences, change nothing")
    args = ap.parse_args()

    shared_ar = partial_links(read(PARTIAL_AR))
    shared_en = partial_links(read(PARTIAL_EN))

    changed = []
    for root, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for name in files:
            if not name.endswith(".html"):
                continue
            path = os.path.join(root, name)
            src = read(path)
            nav_match = NAV_RE.search(src)
            if MARKER not in src and not nav_match:
                continue
            english = is_english(src)
            shared = shared_en if english else shared_ar
            label = "Site sections" if english else "أقسام الموقع"
            existing = partial_links(nav_match.group(0)) if nav_match else []
            links = merge(existing, shared, english)
            nav = render(links, page_url(path), label)
            out = src.replace(MARKER, nav)
            out = NAV_RE.sub(lambda _m: nav, out)
            if out != src:
                changed.append(os.path.relpath(path, ROOT))
                if not args.check:
                    with open(path, "w", encoding="utf-8") as f:
                        f.write(out)

    if args.check:
        if changed:
            print("nav out of sync in %d page(s):" % len(changed))
            for p in changed[:40]:
                print("  " + p)
            if len(changed) > 40:
                print("  ... and %d more" % (len(changed) - 40))
            return 1
        print("nav in sync on every page")
        return 0

    print("nav synced on %d page(s)" % len(changed))
    return 0


if __name__ == "__main__":
    sys.exit(main())
