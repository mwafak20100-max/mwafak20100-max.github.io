#!/usr/bin/env python3
"""Second pass (Jan 2027): point the tool pages and the homepage at the new
/alternatives/ index page.

Idempotent: anything already carrying the marker is skipped.
"""
import os
import sys

MARK = "<!-- alternatives-index -->"

PAGES = [
    "pdfslim", "pdf-text", "pdf-sign", "images-to-pdf",
    "resizemate", "squeezemate", "image-compress", "image-convert",
    "videogif", "gridsplit", "nameshift", "dupshift", "invoicemate",
]

EN = ("Before paying for a tool, there is a whole section of comparisons: "
      "<a href=\"../alternatives/\">free alternatives to paid PDF and photo tools</a>, "
      "with what each free plan actually allows.")
AR = ("قبل ما تدفع لأي برنامج، فيه قسم كامل للمقارنات: "
      "<a href=\"../alternatives/\">بدائل مجانية لبرامج PDF وتحرير الصور المدفوعة</a>، "
      "ومكتوب فيه كل خطة مجانية بتسمح بإيه فعلًا.")

CARD = """    <div class="card">
      <h2 style="font-size:19px;margin:0 0 6px"><a href="/alternatives/">بدائل مجانية للبرامج المدفوعة</a></h2>
      <p style="margin:0">مقارنات لبرامج PDF وتحرير الصور اللي الناس بتدفع فيها: كل صفحة فيها خمس بدائل، واللي الخطة المجانية بتسمح بيه فعلًا، وسعر المدفوع، ومين يناسبه إيه.</p>
    </div>
"""


def do_page(name):
    p = os.path.join(name, "index.html")
    if not os.path.exists(p):
        return "missing"
    src = open(p, encoding="utf-8").read()
    if MARK in src:
        return "skip"
    if src.count("</main>") < 2:
        return "no-two-mains"
    first = src.index("</main>")
    src = src[:first] + "\n    %s<p>%s</p>\n  " % (MARK, EN) + src[first:]
    last = src.rindex("</main>")
    src = src[:last] + "\n    <p>%s</p>\n  " % AR + src[last:]
    open(p, "w", encoding="utf-8").write(src)
    return "ok"


def do_home():
    p = "index.html"
    src = open(p, encoding="utf-8").read()
    if 'href="/alternatives/"' in src:
        return "skip"
    anchor = '    <div class="card">\n      <h2 style="font-size:19px;margin:0 0 6px"><a href="/bmi-calculator/">'
    if anchor not in src:
        return "anchor-missing"
    src = src.replace(anchor, CARD + anchor, 1)
    open(p, "w", encoding="utf-8").write(src)
    return "ok"


def main():
    bad = []
    for name in PAGES:
        r = do_page(name)
        print("%-16s %s" % (name, r))
        if r not in ("ok", "skip"):
            bad.append(name)
    h = do_home()
    print("index.html       %s" % h)
    if h not in ("ok", "skip"):
        bad.append("index.html")
    if bad:
        print("FAILED:", bad, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
