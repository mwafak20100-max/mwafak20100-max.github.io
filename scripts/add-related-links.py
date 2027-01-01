#!/usr/bin/env python3
"""Add contextual internal links from indexed tool pages to the newer sections.

One-off maintenance script (Jan 2027). Inserts a short, in-context paragraph
before the closing </main> of each page below: English block first, Arabic
block second, matching the two-language layout those pages use.

Idempotent: a page that already contains the marker is skipped.
"""
import os
import re
import sys

MARK = "<!-- related-links -->"

PAGES = {
    "pdfslim": (
        "Working with PDFs all day? The site also keeps a free library of "
        "public-domain PDF books (<a href=\"../books/\">browse the books</a>) and "
        "ready-made research topics with their sources "
        "(<a href=\"../research/\">research topics</a>). If you are paying for a "
        "PDF editor, compare the free route first: "
        "<a href=\"../alternatives/smallpdf/\">free alternatives to Smallpdf</a>.",
        "بتشتغل على PDF كتير؟ الموقع فيه كمان مكتبة كتب PDF مجانية "
        "(<a href=\"../books/\">تصفح الكتب</a>) ومواضيع أبحاث جاهزة بمصادرها "
        "(<a href=\"../research/\">مواضيع الأبحاث</a>). ولو بتدفع لبرنامج PDF، "
        "شوف البديل المجاني الأول: "
        "<a href=\"../alternatives/smallpdf/\">بدائل Smallpdf</a>.",
    ),
    "pdf-text": (
        "Pulling text out of a PDF is usually step one. Step two is often a book "
        "or a paper: the site has a free PDF book library "
        "(<a href=\"../books/\">books</a>) and research topics with sources "
        "(<a href=\"../research/\">research</a>). Paying for a PDF suite? See the "
        "<a href=\"../alternatives/ilovepdf/\">free alternatives to iLovePDF</a>.",
        "استخراج النص من PDF غالبًا أول خطوة. الخطوة اللي بعدها كتاب أو بحث: "
        "الموقع فيه مكتبة كتب PDF مجانية (<a href=\"../books/\">الكتب</a>) "
        "ومواضيع أبحاث بمصادرها (<a href=\"../research/\">الأبحاث</a>). "
        "وبتدفع لبرنامج PDF؟ شوف "
        "<a href=\"../alternatives/ilovepdf/\">بدائل iLovePDF</a>.",
    ),
    "pdf-sign": (
        "Signing a PDF is usually the last step before sending it. The site also "
        "has a free PDF book library (<a href=\"../books/\">books</a>) and "
        "research topics with sources (<a href=\"../research/\">research</a>). "
        "Comparing paid PDF tools? See "
        "<a href=\"../alternatives/pdf24/\">free alternatives to PDF24</a>.",
        "التوقيع على PDF غالبًا آخر خطوة قبل الإرسال. الموقع فيه كمان مكتبة كتب "
        "PDF مجانية (<a href=\"../books/\">الكتب</a>) ومواضيع أبحاث بمصادرها "
        "(<a href=\"../research/\">الأبحاث</a>). وبتقارن برامج PDF المدفوعة؟ شوف "
        "<a href=\"../alternatives/pdf24/\">بدائل PDF24</a>.",
    ),
    "images-to-pdf": (
        "Turning photos into one PDF is handy for study material. The site also "
        "has a free PDF book library (<a href=\"../books/\">books</a>) and "
        "research topics with sources (<a href=\"../research/\">research</a>). "
        "Paying for a PDF suite? See "
        "<a href=\"../alternatives/ilovepdf/\">free alternatives to iLovePDF</a>.",
        "تحويل الصور لملف PDF واحد مفيد لمواد الدراسة. الموقع فيه كمان مكتبة كتب "
        "PDF مجانية (<a href=\"../books/\">الكتب</a>) ومواضيع أبحاث بمصادرها "
        "(<a href=\"../research/\">الأبحاث</a>). وبتدفع لبرنامج PDF؟ شوف "
        "<a href=\"../alternatives/ilovepdf/\">بدائل iLovePDF</a>.",
    ),
    "resizemate": (
        "Shrinking photos for a form or a profile? The site also makes "
        "480x640 ID photos (<a href=\"../id-photo/\">ID photo tool</a>). Paying "
        "for an image compressor? See "
        "<a href=\"../alternatives/tinypng/\">free alternatives to TinyPNG</a>.",
        "بتصغّر صور لفورم أو بروفايل؟ الموقع بيعمل كمان صورة هوية 480×640 "
        "(<a href=\"../id-photo/\">أداة صورة الهوية</a>). وبتدفع لضغط الصور؟ شوف "
        "<a href=\"../alternatives/tinypng/\">بدائل TinyPNG</a>.",
    ),
    "squeezemate": (
        "Making a folder of photos smaller is usually about upload limits. The "
        "site also makes 480x640 ID photos (<a href=\"../id-photo/\">ID photo "
        "tool</a>). Paying for an image compressor? See "
        "<a href=\"../alternatives/tinypng/\">free alternatives to TinyPNG</a>.",
        "تصغير مجلد صور غالبًا بسبب حد الرفع. الموقع بيعمل كمان صورة هوية 480×640 "
        "(<a href=\"../id-photo/\">أداة صورة الهوية</a>). وبتدفع لضغط الصور؟ شوف "
        "<a href=\"../alternatives/tinypng/\">بدائل TinyPNG</a>.",
    ),
    "image-compress": (
        "Compressing in the browser is the quick route. For a whole folder at "
        "once there is a Windows program on this site, and if you are paying for "
        "a compressor, see "
        "<a href=\"../alternatives/tinypng/\">free alternatives to TinyPNG</a>. "
        "Need a 480x640 photo for a form? "
        "<a href=\"../id-photo/\">ID photo tool</a>.",
        "الضغط في المتصفح أسرع طريق. لمجلد كامل مرة واحدة فيه برنامج ويندوز على "
        "الموقع، ولو بتدفع لضغط الصور شوف "
        "<a href=\"../alternatives/tinypng/\">بدائل TinyPNG</a>. ومحتاج صورة "
        "480×640 لفورم؟ <a href=\"../id-photo/\">أداة صورة الهوية</a>.",
    ),
    "image-convert": (
        "Converting HEIC or WebP is the usual first step before uploading "
        "anywhere. If you normally reach for a paid editor, see "
        "<a href=\"../alternatives/photopea/\">free alternatives to Photopea</a> "
        "and the <a href=\"../id-photo/\">480x640 ID photo tool</a>.",
        "تحويل HEIC أو WebP غالبًا أول خطوة قبل الرفع. ولو بتستخدم محرر مدفوع، شوف "
        "<a href=\"../alternatives/photopea/\">بدائل Photopea</a> و"
        "<a href=\"../id-photo/\">أداة صورة الهوية 480×640</a>.",
    ),
    "videogif": (
        "Short clips for a post are usually made in an editor. If you are paying "
        "for one, see <a href=\"../alternatives/canva/\">free alternatives to "
        "Canva</a>, and the <a href=\"../alternatives/photopea/\">Photopea "
        "alternatives</a> for the still frames.",
        "المقاطع القصيرة للبوستات بتتعمل في محرر. ولو بتدفع لمحرر، شوف "
        "<a href=\"../alternatives/canva/\">بدائل Canva</a>، و"
        "<a href=\"../alternatives/photopea/\">بدائل Photopea</a> للصور الثابتة.",
    ),
    "gridsplit": (
        "Splitting one picture into tiles is for grids and carousels. Related: "
        "the <a href=\"../id-photo/\">480x640 ID photo tool</a> and "
        "<a href=\"../alternatives/photoshop/\">free alternatives to "
        "Photoshop</a>.",
        "تقسيم صورة إلى مربعات للجريد والكاروسيل. ذات صلة: "
        "<a href=\"../id-photo/\">أداة صورة الهوية 480×640</a> و"
        "<a href=\"../alternatives/photoshop/\">بدائل Photoshop</a>.",
    ),
    "nameshift": (
        "Renaming files is usually part of tidying up a Windows machine. Two "
        "related guides on this site: installing printer and graphics drivers "
        "(<a href=\"../drivers/\">drivers</a>) and getting into the router admin "
        "page (<a href=\"../router/\">router setup</a>).",
        "تغيير أسماء الملفات غالبًا جزء من ترتيب جهاز ويندوز. دليلين مرتبطين على "
        "الموقع: تعريفات الطابعات وكروت الشاشة (<a href=\"../drivers/\">التعريفات</a>) "
        "والدخول على صفحة الراوتر (<a href=\"../router/\">ضبط الراوتر</a>).",
    ),
    "dupshift": (
        "Finding duplicate files is usually about a full disk. Related guides on "
        "this site: printer and graphics drivers "
        "(<a href=\"../drivers/\">drivers</a>) and the router admin page "
        "(<a href=\"../router/\">router setup</a>).",
        "البحث عن الملفات المكررة غالبًا بسبب قرص مليان. أدلة مرتبطة على الموقع: "
        "التعريفات (<a href=\"../drivers/\">drivers</a>) وصفحة الراوتر "
        "(<a href=\"../router/\">ضبط الراوتر</a>).",
    ),
    "invoicemate": (
        "Invoices and receipts are usually part of running a small business on a "
        "Windows machine. Related: the <a href=\"../drivers/\">drivers guide</a> "
        "for printers, and <a href=\"../alternatives/canva/\">free alternatives "
        "to Canva</a> for the design side.",
        "الفواتير والإيصالات غالبًا جزء من شغل مشروع صغير على ويندوز. ذات صلة: "
        "<a href=\"../drivers/\">دليل التعريفات</a> للطابعات، و"
        "<a href=\"../alternatives/canva/\">بدائل Canva</a> لناحية التصميم.",
    ),
}


HOMEPAGE_CARD = """    <div class="card">
      <h2 style="font-size:19px;margin:0 0 6px"><a href="/islamic/">أذكار وأدعية وأسماء الله الحسنى</a></h2>
      <p style="margin:0">أذكار الصباح والمساء وحصن المسلم وأسماء الله الحسنى وأدعية من الكتاب والسنة، في صفحات خفيفة تشتغل على الموبايل من غير تطبيق ومن غير حساب.</p>
    </div>
"""


def patch_homepage():
    p = "index.html"
    src = open(p, encoding="utf-8").read()
    if 'href="/islamic/"' in src:
        return "skip"
    anchor = '    <div class="card">\n      <h2 style="font-size:19px;margin:0 0 6px"><a href="/bmi-calculator/">'
    if anchor not in src:
        return "anchor-missing"
    src = src.replace(anchor, HOMEPAGE_CARD + anchor, 1)
    open(p, "w", encoding="utf-8").write(src)
    return "ok"


def insert(path, en, ar):
    src = open(path, encoding="utf-8").read()
    if MARK in src:
        return "skip"
    if src.count("</main>") < 2:
        return "no-two-mains"
    first = src.index("</main>")
    block_en = "\n    %s<p>%s</p>\n  " % (MARK, en)
    src = src[:first] + block_en + src[first:]
    last = src.rindex("</main>")
    block_ar = "\n    <p>%s</p>\n  " % ar
    src = src[:last] + block_ar + src[last:]
    open(path, "w", encoding="utf-8").write(src)
    return "ok"


def patch_sitemap_workflow():
    p = ".github/workflows/sitemap.yml"
    src = open(p, encoding="utf-8").read()
    if "Refresh lastmod for pages that changed" in src:
        return "skip"
    anchor = "          def lastmod(p):"
    if anchor not in src:
        return "anchor-missing"
    refresh = (
        "          # Refresh lastmod for pages that changed since the entry was written.\n"
        "          def refresh(u, p):\n"
        "              have[u] = re.sub(r\"<lastmod>[^<]*</lastmod>\",\n"
        "                               \"<lastmod>%s</lastmod>\" % lastmod(p), have[u], count=1)\n"
    )
    src = src.replace(anchor, refresh + anchor, 1)
    # call it after the page map is built, before new entries are added
    call_anchor = "          new = 0\n"
    if call_anchor not in src:
        return "call-anchor-missing"
    src = src.replace(
        call_anchor,
        "          for u, p in pages.items():\n"
        "              if u in have:\n"
        "                  refresh(u, p)\n" + call_anchor,
        1,
    )
    open(p, "w", encoding="utf-8").write(src)
    return "ok"


def main():
    results = {}
    for name, (en, ar) in PAGES.items():
        path = os.path.join(name, "index.html")
        if not os.path.exists(path):
            results[name] = "missing"
            continue
        results[name] = insert(path, en, ar)
    sm = patch_sitemap_workflow()
    home = patch_homepage()
    for k, v in sorted(results.items()):
        print("%-16s %s" % (k, v))
    print("sitemap.yml      %s" % sm)
    print("index.html       %s" % home)
    bad = [k for k, v in results.items() if v not in ("ok", "skip")]
    if bad:
        print("FAILED:", bad, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
