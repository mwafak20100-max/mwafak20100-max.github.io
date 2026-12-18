from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]

def edit(path, fn):
    full = ROOT / path
    text = full.read_text(encoding="utf-8")
    changed = fn(text)
    if changed != text:
        full.write_text(changed, encoding="utf-8")

def replace_card(text, href, copy):
    pattern = rf'(<a href="{re.escape(href)}"><b>[^<]*</b><span>)[^<]*(</span></a>)'
    return re.sub(pattern, lambda m: m.group(1) + copy + m.group(2), text)

def home(text):
    text = replace_card(text, "/books/", "روايات وتراث عربي وفلسفة وطب وهندسة، عربي وإنجليزي، تحميل مباشر.")
    text = replace_card(text, "/ar/games/", "ألعاب مجانية تتلعب في المتصفح من غير تحميل ولا تسجيل.")
    text = replace_card(text, "/ar/game-codes/", "أكواد ثابتة لألعاب كبيرة، بشرح وطريقة إدخال ومصادر.")
    text = re.sub(r'(<p[^>]*>)[^<]*[0-9٠-٩][0-9٠-٩,،.]*\s*كتاب[^<]*</p>',
                  r'\1كتب ملك عام، عربي وإنجليزي: روايات وتراث عربي وفلسفة وطب وهندسة. تحميل PDF مجاني.</p>', text)
    text = re.sub(r'(<h2[^>]*>\s*<a href="/ar/game-codes/">).*?(</a>\s*</h2>)',
                  r'\1أكواد ألعاب ثابتة بشرحها\2', text)
    text = re.sub(r'(<h2[^>]*>\s*<a href="/ar/games/">).*?(</a>\s*</h2>)',
                  r'\1ألعاب مجانية في المتصفح\2', text)
    text = re.sub(r'[0-9٠-٩]+\s*دول', 'دول الكمبيوتر', text)
    text = re.sub(r'</span>\s*(?:واحد|واحدة)(?=[.،, ])', '</span>', text)
    text = re.sub(r'(<p[^>]*>)[^<]*(?:[0-9٠-٩]+|واحدة|واحد|اثنين|اتنين|ثلاثة|ثلاث|أربع|أربعة|اربعة|خمسة|خمس|ستة|ست|سبعة|سبع|ثمانية|تمانية|تسعة|تسع|عشرة|عشر|عشرين)\s*صفحات?[^<]*</p>',
                  r'\1دليل للطلبة لاختيار موضوع البحث، جمع المصادر، وكتابة البحث.</p>', text)
    # Remove amounts of content and counts of page features from home copy.
    num = r'(?:[0-9٠-٩]+|واحدة|واحد|اثنين|اتنين|ثلاثة|ثلاث|تلاتة|أربع|أربعة|اربعة|خمسة|خمس|ستة|ست|سبعة|سبع|ثمانية|تمانية|تسعة|تسع|عشرة|عشر|عشرين)'
    unit = r'(?:كتاب|كتب|لعبة|ألعاب|كود|أكواد|قسم|أقسام|صفحة|صفحات|صيغة|صيغ|طريقة|طرق|اختيار|اختيارات|إعلان|إعلانات|دوسة|ملف|ملفات|دول|ثانية|ثواني|PDF)'
    text = re.sub(rf'{num}\s+({unit})', r'\1', text)
    text = re.sub(rf'({unit})\s+{num}', r'\1', text)
    text = re.sub(r'(دوسة)ة', r'\1', text)
    text = re.sub(r'أقسام فيها مواد دراسية مجانية', 'مواد دراسية مجانية', text)
    text = re.sub(r'كل أداة صفحة بتشتغل في متصفحك', 'كل أداة بتشتغل في متصفحك', text)
    text = re.sub(r'تحفظ <span class="ltr">PDF</span>', 'تحفظ الصور في ملف <span class="ltr">PDF</span>', text)
    text = re.sub(r'(<p style="margin:0">)[^<]*انسخها[^<]*</p>',
                  r'\1نسّق النص أو صغّره، ولو فيه خطأ بتعرف مكانه. وابحث جوه النتيجة وانسخها بسرعة.</p>', text)
    text = re.sub(r'(<p style="margin:0">)[^<]*(?:اختيارات|العجلة)[^<]*</p>',
                  r'\1اكتب اختياراتك، والعجلة تختار الفايز عشوائيًا من المتصفح.</p>', text)
    text = re.sub(r'أشهر صيغ', 'الصيغ الشائعة', text)
    text = re.sub(r'<p>(دليل للطلبة لاختيار موضوع البحث[^<]*</p>)',
                  r'<p style="margin:0">\1', text)
    text = re.sub(r'<p[^>]*>[^<]*(?:صفحات|page count)[^<]*</p>',
                  '<p>دليل للطلبة لاختيار موضوع البحث، جمع المصادر، وكتابة البحث.</p>', text, flags=re.I)
    text = re.sub(r'\s*\([0-9٠-٩]+\s*صيغة\)', '', text)
    return text

def books(text):
    text = re.sub(r'<meta name="description" content="[^"]*">',
                  '<meta name="description" content="كتب مجانية بصيغة PDF، عربي وإنجليزي. روايات وتراث عربي وفلسفة وطب وهندسة، جاهزة للتحميل على الموبايل والكمبيوتر.">', text, count=1)
    text = re.sub(r'<meta property="og:description" content="[^"]*">',
                  '<meta property="og:description" content="كتب مجانية بصيغة PDF، عربي وإنجليزي. روايات وتراث عربي وفلسفة وطب وهندسة، تحميل مباشر.">', text, count=1)
    text = re.sub(r'<p class="lead">[^<]*</p>',
                  '<p class="lead">روايات وتراث عربي وفلسفة وطب وهندسة، عربي وإنجليزي، تحميل مباشر بصيغة PDF.</p>', text, count=1)
    text = re.sub(r'<div class="trust">.*?</div>',
                  '<div class="trust"><span><b>كتب ملك عام</b></span><span><b>تراث عربي</b></span><span><b>أدب عالمي</b></span><span><b>PDF مباشر</b></span></div>', text, count=1, flags=re.S)
    text = re.sub(r'<span class="herometa">.*?</span>',
                  '<span class="herometa">2.1 ميجا · ملف PDF</span>', text, count=1, flags=re.S)
    def strip_badges(block):
        return re.sub(r'\s*\([0-9٠-٩][0-9٠-٩,،]*(?:\s*(?:كتاب|كتب|books?|لعبة|ألعاب|كود|أكواد))?\)', '', block.group(0))
    text = re.sub(r'<div class="jump">.*?</div>', strip_badges, text, count=1, flags=re.S)
    text = re.sub(r'<h2\b[^>]*>.*?</h2>', strip_badges, text, flags=re.S)
    text = re.sub(r'(<div class="chips"[^>]*id="bookcats"[^>]*>).*?(</div>)',
                  lambda m: m.group(1) + re.sub(r'\s*\([0-9٠-٩][0-9٠-٩,،]*\)', '', m.group(0)[len(m.group(1)):-len(m.group(2))]) + m.group(2),
                  text, count=1, flags=re.S)
    text = re.sub(r'<p class="bcount" id="bookcount">.*?</p>',
                  '<p class="bcount" id="bookcount">ابحث بالاسم أو المؤلف، واختار تصنيف.</p>', text, count=1, flags=re.S)
    text = re.sub(r'\s*[0-9,]+\s*تحميل أمس على Gutenberg', ' · من Gutenberg', text)
    text = re.sub(r'<p[^>]*>\s*[0-9,]+\s+of\s+[^<]*</p>',
                  '<p>Public-domain books in Arabic and English, ready to download as PDFs.</p>', text, count=1, flags=re.I)
    text = re.sub(r'كل كتاب ملف\s*(?:واحد|واحدة)\s*جاهز', 'كل كتاب في ملف جاهز', text)
    text = re.sub(r'</span>\s*(?:واحد|واحدة)(?=[.،, ])', '</span>', text)
    text = re.sub(r'Download in one click', 'Download directly', text)
    return text

def all_books(text):
    text = re.sub(r'<title>.*?</title>', '<title>القائمة الكاملة لكتب المكتبة بصيغة PDF</title>', text, count=1, flags=re.S)
    text = re.sub(r'<meta name="description" content="[^"]*">',
                  '<meta name="description" content="قائمة كتب المكتبة المتاحة للتحميل بصيغة PDF: كتب ملك عام بالعربي والإنجليزي، مع المصدر والترخيص لكل كتاب.">', text, count=1)
    text = re.sub(r'<p class="lead">.*?</p>',
                  '<p class="lead">كتب المكتبة متاحة للتحميل بصيغة PDF. كل كتاب مسجّل في سجل التراخيص بمصدره الرسمي وترخيصه، والتحميل مباشر ومجانًا.</p>', text, count=1, flags=re.S)
    text = re.sub(r'<div class="bcount" id="bookcount">.*?</div>',
                  '<div class="bcount" id="bookcount">ابحث بالاسم أو المؤلف.</div>', text, count=1, flags=re.S)
    return text

def author_index(text):
    text = re.sub(r'<meta name="description" content="[^"]*">',
                  '<meta name="description" content="مؤلفو المكتبة وكتبهم المتاحة بصيغة PDF، مع روابط لصفحات كل مؤلف.">', text, count=1)
    text = re.sub(r'<p class="lead">.*?</p>',
                  '<p class="lead">تصفح مؤلفي المكتبة واطلع على الكتب المتاحة لكل مؤلف.</p>', text, count=1, flags=re.S)
    text = re.sub(r'\s*<span class="cnt">[^<]*</span>', '', text)
    return text

def author_page(text):
    def remove_total(match):
        tag = match.group(0)
        return re.sub(
            r'(content=")([^"]*)(")',
            lambda m: m.group(1) + re.sub(
                r'[:：،,]?\s*[0-9٠-٩][0-9٠-٩,،]*\s*(?:كتاب|كتب|books?)\s*(?=بصيغة PDF)',
                '', m.group(2), flags=re.I) + m.group(3),
            tag, count=1)
    text = re.sub(r'<meta\b(?=[^>]*(?:name="description"|property="og:description"|name="twitter:description"))[^>]*>',
                  remove_total, text, flags=re.I)
    text = re.sub(r'<p class="lead">.*?</p>',
                  '<p class="lead">كتب متاحة في المكتبة بصيغة PDF، كلها ملك عام وتحميل مباشر.</p>', text, count=1, flags=re.S)
    return text

def clean_authors():
    edit("books/authors/index.html", author_index)
    for path in sorted((ROOT / "books/authors").glob("*/index.html")):
        edit(str(path.relative_to(ROOT)), author_page)

for name in ("index.html", "ar.html"):
    edit(name, home)
edit("books/index.html", books)
edit("books/all/index.html", all_books)
clean_authors()

# Search works normally without displaying changing totals.
p = ROOT / "assets/books-catalog.js"
s = p.read_text(encoding="utf-8")
s = re.sub(r"count\.innerHTML=.*?;", "count.textContent='بتظهر الكتب المطابقة هنا.';", s, count=1, flags=re.S)
s = re.sub(r"more\.textContent=.*?;", "more.textContent='شوف المزيد';", s, count=1, flags=re.S)
p.write_text(s, encoding="utf-8")
p = ROOT / "assets/books-search.js"
s = p.read_text(encoding="utf-8")
s = re.sub(r"if\(count\) count\.innerHTML = v.*?;", "if(count) count.textContent = v ? 'بتظهر الكتب المطابقة هنا.' : 'ابحث بالاسم أو المؤلف.';", s, flags=re.S)
p.write_text(s, encoding="utf-8")
