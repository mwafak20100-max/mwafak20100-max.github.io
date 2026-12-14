VideoTrim 1.0 - cut a video without re-encoding

What it does
- Add one video or a whole folder of videos.
- Type the start and the end: "0:00", "83", or "1:02:03" all work. Leave End empty to keep going to the end of the file.
- The video and audio streams are copied as they are, so the quality is exactly the same as the original: nothing is re-encoded.
- Each row shows the real length of the cut file and the size before and after.
- Results land next to the original with "_cut" added, or in a folder you pick.

How to run
- Double-click VideoTrim.exe. No install, no account, no setup.
- The cutter is packed inside the .exe: the first cut unpacks it once into
  %LOCALAPPDATA%\VideoTrim (about 6.3 MB) and reuses it after that. Nothing is downloaded.

Limits, honestly
- A cut can only start on a keyframe, so the file may begin a moment before or after the time you typed. The row shows the real length so you can see it.
- Copying means no re-encoding: the file keeps its original resolution and codec. MP4 and MOV output is written with the index at the front so it plays while downloading.
- The program makes no network connections and collects nothing.

VideoTrim 1.0 - قص فيديو من غير إعادة ترميز

- بتحط فيديو أو مجلد فيديوهات.
- بتكتب البداية والنهاية: "0:00" أو "83" أو "1:02:03". سيب النهاية فاضية لو عايز لحد آخر الملف.
- الفيديو والصوت بيتنقلوا زي ما هم بالظبط، فالجودة زي الأصل: مفيش إعادة ترميز.
- كل سطر بيعرض طول الملف الناتج وحجمه قبل وبعد.
- النتيجة بتتحفظ جنب الأصل ومعاها "_cut"، أو في مجلد تختاره.
