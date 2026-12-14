ShredMate 1.0 - delete a file so it cannot come back

What it does
- Add the files (or a folder) you want gone, choose how many passes, press Wipe files.
- Every pass overwrites the whole file with random bytes, zeros or ones, and flushes it to the disk.
- After the last pass the program reads the file back and checks the bytes really changed.
- Then the file is emptied, renamed and removed.
- Read-only files are handled: the read-only flag is cleared for the wipe.

How to run
- Double-click ShredMate.exe. No install, no account, no setup.
- Or drag files (or a folder) onto the window, or onto the .exe.
- Interface is English.

Notes
- This cannot be undone. There is no Recycle Bin step, by design.
- "Keep the file, just empty it" wipes the content and leaves a 0-byte file.
- The program makes no network connections and collects nothing.
- On a solid-state drive the disk itself spreads writes around, so no program can
  promise the old blocks are gone; what ShredMate promises is that the file's own
  content is overwritten and checked before the name is removed.

ShredMate 1.0 - امسح ملف نهائيًا

- بتحط الملفات (أو مجلد)، تختار عدد المرات، وتدوس Wipe files.
- كل مرة بتكتب على الملف كله بايتات عشوائية أو أصفار أو وحدات، وبتجبر القرص يكتبها.
- بعد آخر مرة البرنامج بيقرا الملف تاني ويتأكد إن البايتات اتغيّرت فعلًا.
- بعدها بيفرّغ الملف ويغيّر اسمه وبيمسحه.
- الملفات المقفولة للقراءة بس بيتشال عنها القفل ويتكتب عليها.

- مفيش رجوع في الخطوة دي، ومفيش سلة محذوفات — ده مقصود.
- «Keep the file, just empty it» بيمسح المحتوى ويسيب ملف فاضي ٠ بايت.
- مفيش تثبيت، مفيش نت، مفيش حساب. الواجهة إنجليزي في النسخة دي.
