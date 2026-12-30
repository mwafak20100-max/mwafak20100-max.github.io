Transcribe 1.0 - offline audio and video to text
=================================================

What it does
  Converts audio and video files into text on your own PC. No upload, no account,
  no internet after the model file is in place.

How to run
  1. Keep this folder together (Transcribe.exe + engine + models).
  2. Double click Transcribe.exe.
  3. Add files or drag them onto the window, choose language and model, press Start.

Folders
  engine\   ffmpeg (decode) and whisper-cli (speech recognition)
  models\   ggml-tiny.bin (fast), ggml-base.bin (balanced)

Output
  Text (.txt), subtitles (.srt) and WebVTT (.vtt). Files are written next to the
  source file unless you pick another folder.

Languages
  Auto detect, English or Arabic. Arabic text is produced in logical order and
  displays right to left in any correct text viewer.

Trial and activation
  The first 10 minutes of audio are free. After that the app asks for a license
  key. Enter the key you received; it is stored for the current Windows user.

Notes
  - The model runs on the CPU. Tiny is fastest, Base is the default balance.
  - Very noisy recordings and heavy dialects reduce accuracy.
  - Engine licences: whisper.cpp (MIT), OpenAI Whisper models (MIT),
    ffmpeg (LGPL, built without GPL parts). See LICENSE-ENGINES.txt.

------------------------------------------------------------

ترانسكرايب ١.٠ - تحويل الصوت والفيديو إلى نص بدون إنترنت
=========================================================

بيحوّل ملفات الصوت والفيديو لنص على جهازك. مفيش رفع، مفيش حساب، ومفيش إنترنت
بعد ما ملف الموديل يكون موجود.

طريقة التشغيل
  ١. سيب المجلد كامل مع بعضه (Transcribe.exe + engine + models).
  ٢. دوس دبل كليك على Transcribe.exe.
  ٣. ضيف الملفات أو اسحبها على الشباك، اختار اللغة والموديل، ودوس ابدأ.

المخرجات
  نص عادي (.txt)، ترجمة (.srt)، وWebVTT (.vtt). الملفات بتتحفظ جنب الملف الأصلي
  إلا لو اخترت مجلد تاني.

التجربة والتفعيل
  أول ١٠ دقايق صوت مجانية، وبعدها البرنامج بيطلب مفتاح الترخيص. المفتاح بيتحفظ
  لمستخدم ويندوز الحالي.

ملاحظات
  - الموديل بيشتغل على المعالج. الصغير أسرع، والمتوسط هو الافتراضي المتوازن.
  - التسجيلات المشوشة جداً واللهجات الثقيلة بتقلل الدقة.
  - تراخيص المحركات: whisper.cpp (MIT)، موديلات OpenAI Whisper (MIT)،
    ffmpeg (LGPL بدون أجزاء GPL). التفاصيل في LICENSE-ENGINES.txt.
