#!/usr/bin/env bash
# بعد فك quran5.zip: نشيل "/quran/" من صفحات الإعلان، ونحدّث نص كارت
# وبانر القرآن في الصفحة الرئيسية. الشغل بيعدي لو الحاجة متعدّلة بالفعل.
set -euo pipefail
python3 - <<'PY'
import pathlib

a = pathlib.Path('assets/adslot.js')
s = a.read_text(encoding='utf-8')
if '"/quran/",' in s:
    s = s.replace('  "/quran/",\n', '', 1)
    a.write_text(s, encoding='utf-8')
    print('adslot: /quran/ removed')
else:
    print('adslot: already clean')

h = pathlib.Path('index.html')
t = h.read_text(encoding='utf-8')
reps = [
    ('<span class="qh-kicker">المصحف الشريف</span>',
     '<span class="qh-kicker">القرآن الكريم</span>'),
    ('<strong class="qh-title">المصحف الكامل بدون إنترنت</strong>',
     '<strong class="qh-title">القرآن الكريم كامل بالصوت وبدون إنترنت</strong>'),
    ('٦٠٤ صفحة من مصحف المدينة النبوية بالصور، مع التلاوة آية آية من ٣٠ قارئًا، والصفحة تتقلب لوحدها مع الصوت. تحمّل الصفحات مرة واحدة وتقرأ في أي وقت بدون نت.',
     '٦٠٤ صفحات بشكل مصحف المدينة، مع التلاوة آية آية من ٣٠ قارئًا، والصفحة تتقلب لوحدها مع الصوت. بيشتغل بدون إنترنت بعد التحميل.'),
    ('<span class="qh-cta">افتح المصحف ←</span>',
     '<span class="qh-cta">افتح القرآن الكريم ←</span>'),
    ('<a href="/quran/">المصحف الكامل بدون إنترنت</a>',
     '<a href="/quran/">القرآن الكريم كامل بالصوت وبدون إنترنت</a>'),
]
for old, new in reps:
    if old in t:
        t = t.replace(old, new)
        print('home patched:', new[:40])
    else:
        print('home skip:', old[:40])
h.write_text(t, encoding='utf-8')
PY
