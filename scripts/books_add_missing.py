#!/usr/bin/env python3
"""Add the eight books that were in the library but missing from the catalog grid.

Their absence is why the page title said 621 while the category chips added up
to 613. Each one is filed under the category it belongs to, so the chips and the
title agree. No existing card is touched.
"""

import html
import json
import re

PAGE = "books/index.html"
CATS = {
    "zg5zjvu": "أطفال وناشئة",   # Alice's Adventures in Wonderland
    "9ippx5w": "روايات وأدب",    # Frankenstein
    "5p4uydh": "مسرح",           # Hamlet
    "bjvybd3": "مسرح",           # King Lear (first edition listed)
    "vfqfsdj": "مسرح",           # King Lear (second edition listed)
    "fyxnrzc": "مسرح",           # Life Is a Dream
    "reu3ewe": "روايات وأدب",    # The Adventures of Sherlock Holmes
    "2trjwtv": "رحلات",          # Two Years Before the Mast
}

books = json.load(open("/tmp/eight.json", encoding="utf-8"))
src = open(PAGE, encoding="utf-8").read()


def card(b):
    cat = CATS[b["code"]]
    pages = b["pages"] if b["pages"].isdigit() else "0"
    pages_label = b["pages"] + " صفحة" if b["pages"].isdigit() else ""
    meta = " · ".join(x for x in (pages_label, cat) if x)
    search = (b["title"] + " " + b["author"]).lower()
    search = re.sub(r"\s+", " ", search).strip()
    cover = ('<span class="catcover"><img src="/assets/covers/%s.jpg" alt="" loading="lazy" '
             'width="96" height="150"></span>' % b["gid"])
    return (
        '<div class="bk catcard" data-cat="%s" data-year="" data-pages="%s" data-s="%s">%s'
        '<div class="catinfo"><div class="bkt">%s</div><div class="bka">%s</div>'
        '<div class="bkm">%s</div><a class="btn dl" href="/s/%s" rel="nofollow noopener" '
        'target="_blank">تحميل PDF</a></div></div>'
        % (cat, pages, html.escape(search, quote=True), cover,
           html.escape(b["title"]), html.escape(b["author"]), html.escape(meta), b["code"])
    )


# 1. append the cards at the end of the grid, at the right nesting depth
GRID_OPEN = '<div class="grid catgrid" id="bookgrid">'
start = src.index(GRID_OPEN)
pos = start + len(GRID_OPEN)
depth = 1
while depth and pos < len(src):
    nxt_open = src.find("<div", pos)
    nxt_close = src.find("</div>", pos)
    if nxt_close == -1:
        raise SystemExit("grid never closes")
    if nxt_open != -1 and nxt_open < nxt_close:
        depth += 1
        pos = nxt_open + 4
    else:
        depth -= 1
        pos = nxt_close + len("</div>")
grid_close = pos - len("</div>")
block = "".join(card(b) for b in books)
src = src[:grid_close] + block + src[grid_close:]

# 2. move the chip and title numbers
bump = {}
for b in books:
    bump[CATS[b["code"]]] = bump.get(CATS[b["code"]], 0) + 1

for cat, add in bump.items():
    src = re.sub(r'(data-cat="%s"[^>]*>[^<(]*\()(\d+)(\))' % re.escape(cat),
                 lambda m: m.group(1) + str(int(m.group(2)) + add) + m.group(3), src)

src = re.sub(r'(data-cat=""[^>]*>الكل \()(\d+)(\))',
             lambda m: m.group(1) + str(int(m.group(2)) + len(books)) + m.group(3), src)
# The section title and the "N كتاب" line already carried the true total, so
# they stay as they are: the grid is what was short by eight.

open(PAGE, "w", encoding="utf-8").write(src)
print("added", len(books), "cards; chip bumps:", bump)
