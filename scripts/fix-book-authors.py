#!/usr/bin/env python3
"""Put the right author on a book page.

The book pages are built outside this repository and published as bundles (see
publish-books.yml), so a bad lookup in that builder lands here as a page whose
author is a different person: a book about the Philippine Islands credited to
Friedrich Engels, the Poetic Edda to Goethe. The bundle builder is not in this
repository, so the correction happens where the pages land: this script reads
Project Gutenberg's own catalogue, matches each book page to its catalogue row,
and rewrites the author when the page names someone the catalogue does not.

Run it after publishing a bundle, or by hand:

    python3 scripts/fix-book-authors.py --dry-run
    python3 scripts/fix-book-authors.py

It only changes a page when the catalogue gives one clear answer, and it never
touches a page whose author is unknown: "unknown" is incomplete, not wrong.
"""

import argparse
import collections
import csv
import html
import os
import pathlib
import re
import sys
import unicodedata
import urllib.request

CATALOG_URL = "https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv"
CATALOG_CACHE = os.environ.get("PG_CATALOG", "/tmp/pg_catalog.csv")
UA = "tools-library-builder/1.0 (+https://tools-library.pages.dev)"


def norm(text):
    text = html.unescape(text or "").lower()
    text = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = re.sub(r"[^0-9a-z\u0600-\u06ff]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def slugify(text):
    text = unicodedata.normalize("NFKD", text or "")
    text = "".join(c for c in text if not unicodedata.combining(c)).lower()
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")


def load_catalog():
    path = pathlib.Path(CATALOG_CACHE)
    if not path.exists() or path.stat().st_size < 1000000:
        req = urllib.request.Request(CATALOG_URL, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=180) as r, open(path, "wb") as f:
            f.write(r.read())
    rows = collections.defaultdict(set)
    with open(path, encoding="utf-8") as f:
        for row in csv.DictReader(f):
            title = norm(row.get("Title"))
            authors = (row.get("Authors") or "").strip()
            if title and authors:
                rows[title].add(authors)
    return rows


def clean_part(part):
    part = re.sub(r"\[[^\]]*\]", " ", part)
    part = re.sub(r"\([^)]*\)", " ", part)
    part = re.sub(r"\b\d{3,4}\s*-?\s*\d{0,4}\b", " ", part)
    part = re.sub(r"\b(Translator|Editor|Compiler|Illustrator|Author of)\b", " ", part)
    return re.sub(r"\s+", " ", part).strip(" ,.")


def display_name(authors):
    """'Dostoyevsky, Fyodor, 1821-1881; Garnett, Constance' -> 'Fyodor Dostoyevsky'."""
    first = authors.split(";")[0]
    parts = [clean_part(p) for p in first.split(",")]
    parts = [p for p in parts if p]
    if len(parts) >= 2:
        return " ".join([parts[1]] + parts[2:] + [parts[0]]).strip()
    return parts[0] if parts else ""


def surnames(authors):
    out = set()
    for one in authors.split(";"):
        first = one.split(",")[0].strip().lower()
        if first:
            out.add(first)
    return out


def close(a, b):
    """Two spellings of one name: Dostoevsky and Dostoyevsky are the same man."""
    if a == b:
        return True
    if abs(len(a) - len(b)) > 2:
        return False
    return sum(1 for x, y in zip(a, b) if x != y) <= 2 and len(a) > 4


def same_person(page_author, catalog_authors):
    words = [w.lower() for w in re.split(r"[^\w\u0600-\u06ff]+", page_author) if w]
    for one in catalog_authors.split(";"):
        parts = [w.lower() for w in re.split(r"[^\w\u0600-\u06ff]+", one.split(",")[0]) if w]
        if parts and all(any(close(p, w) for w in words) for p in parts):
            return True
    return False


def catalog_author(page_title, rows):
    """The catalogue's answer for one page title, or '' when it is not clear."""
    key = norm(re.sub(r"\s+\d{2,6}$", "", page_title))
    if not key:
        return ""
    candidates = set(rows.get(key) or [])
    if len(candidates) != 1:
        return ""
    return candidates.pop()


def rewrite_page(path, old_author, new_author, drop_number):
    text = path.read_text(encoding="utf-8")
    before = text
    for variant in {old_author, html.escape(old_author), html.escape(old_author, quote=False)}:
        text = text.replace(variant, new_author)
    if drop_number:
        # the bundle builder sometimes leaves its own counter on the title
        text = re.sub(r"(\b" + re.escape(drop_number) + r")(?=\s*[\"<])", "", text, count=0)
    if text != before:
        path.write_text(text, encoding="utf-8")
        return True
    return False


def main():
    ap = argparse.ArgumentParser(description="Correct a book page's author from the Gutenberg catalogue.")
    ap.add_argument("--root", default=".", help="repository root")
    ap.add_argument("--dry-run", action="store_true", help="list the pages that would change")
    args = ap.parse_args()

    root = pathlib.Path(args.root)
    rows = load_catalog()
    changed, skipped = [], []
    for page in sorted(root.glob("books/*/index.html")):
        text = page.read_text(encoding="utf-8", errors="ignore")
        name = re.search(r'"@type":\s*"Book".{0,400}?"name":\s*"([^"]*)"', text, re.S)
        author = re.search(r'"author":\s*\{[^}]*?"name":\s*"([^"]*)"', text)
        if not name or not author:
            continue
        page_title = html.unescape(name.group(1))
        page_author = author.group(1)
        if norm(page_author) in ("", "unknown", "غير معروف", "مؤلف غير معروف", "مجهول"):
            skipped.append((str(page.parent.name), "author is unknown, not wrong"))
            continue
        truth = catalog_author(page_title, rows)
        if not truth:
            skipped.append((str(page.parent.name), "no single catalogue match"))
            continue
        if same_person(page_author, truth):
            continue
        fixed = display_name(truth)
        if not fixed:
            skipped.append((str(page.parent.name), "catalogue row has no usable name"))
            continue
        stray = re.search(r"\s+(\d{2,6})$", page_title)
        print("%-55s %-28s -> %s" % (page.parent.name[:55], page_author[:28], fixed))
        if not args.dry_run:
            rewrite_page(page, page_author, fixed, stray.group(1) if stray else "")
        changed.append((str(page.parent.name), page_author, fixed))

    for slug, why in skipped:
        if why != "no single catalogue match":
            print("left %-45s %s" % (slug[:45], why))
    print("%d page(s) %s" % (len(changed), "would change" if args.dry_run else "changed"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
