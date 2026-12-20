#!/usr/bin/env bash
# بعد فك الحزمة: نشيل "/quran/" من صفحات الإعلان، ونظبّط نص كارت وبانر
# القرآن في الصفحة الرئيسية: «القرآن الكريم» وتحته «بالصوت وبدون إعلانات».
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
    ('<strong class="qh-title">القرآن الكريم كامل بالصوت وبدون إنترنت</strong>',
     '<strong class="qh-title">القرآن الكريم</strong>'),
    ('<strong class="qh-title">المصحف الكامل بدون إنترنت</strong>',
     '<strong class="qh-title">القرآن الكريم</strong>'),
    ('<span class="qh-sub">٦٠٤ صفحات بشكل مصحف المدينة، مع التلاوة آية آية من ٣٠ قارئًا، والصفحة تتقلب لوحدها مع الصوت. بيشتغل بدون إنترنت بعد التحميل.</span>',
     '<span class="qh-sub">بالصوت وبدون إعلانات — ٦٠٤ صفحات بشكل مصحف المدينة، مع التلاوة آية آية من ٣٠ قارئًا، والصفحة تتقلب لوحدها مع الصوت. بيشتغل بدون إنترنت بعد التحميل.</span>'),
    ('<span class="qh-sub">٦٠٤ صفحة من مصحف المدينة النبوية بالصور، مع التلاوة آية آية من ٣٠ قارئًا، والصفحة تتقلب لوحدها مع الصوت. تحمّل الصفحات مرة واحدة وتقرأ في أي وقت بدون نت.</span>',
     '<span class="qh-sub">بالصوت وبدون إعلانات — ٦٠٤ صفحات بشكل مصحف المدينة، مع التلاوة آية آية من ٣٠ قارئًا، والصفحة تتقلب لوحدها مع الصوت. بيشتغل بدون إنترنت بعد التحميل.</span>'),
    ('<a href="/quran/">القرآن الكريم كامل بالصوت وبدون إنترنت</a>',
     '<a href="/quran/">القرآن الكريم</a>'),
    ('<a href="/quran/">المصحف الكامل بدون إنترنت</a>',
     '<a href="/quran/">القرآن الكريم</a>'),
    ('<p style="margin:0">٦٠٤ صفحة من مصحف المدينة النبوية، مع تلاوة آية آية من ٣٠ قارئًا والصفحة تتقلب لوحدها مع الصوت، وبيشتغل بدون إنترنت بعد التحميل.</p>',
     '<p style="margin:0">بالصوت وبدون إعلانات — ٦٠٤ صفحات بشكل مصحف المدينة، مع تلاوة آية آية من ٣٠ قارئًا والصفحة تتقلب لوحدها مع الصوت، وبيشتغل بدون إنترنت بعد التحميل.</p>'),
]
for old, new in reps:
    if old in t:
        t = t.replace(old, new)
        print('home patched:', new[:50])
h.write_text(t, encoding='utf-8')
PY
