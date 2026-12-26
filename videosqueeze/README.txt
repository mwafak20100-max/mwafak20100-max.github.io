VideoSqueeze 1.0 - make a video file smaller

What it does
- Add one video. It reads MP4, M4V, MOV, AVI and WMV: the video files Windows
  itself opens. MKV, WEBM and FLV are not opened at all.
- Max height: type 1080, 720, 480 or 360, or 0 to keep the height it has.
- How much smaller: type 50 for about half, 33 for a third, 25 for a quarter.
  The encoder aims at that share of the original video bitrate.
- The status line shows the result: "clip_small.mp4  |  1.1 MB -> 0.3 MB".
- The length stays the same, and the sound is copied across from the original
  so it stays in sync.
- The result lands next to the original with "_small" added.

How to run
- Double-click VideoSqueeze.exe. No install, no account, no setup.
- Nothing is packed inside and nothing is unpacked: it uses the H.264 encoder
  and the file readers that ship with Windows (Media Foundation).
- The .exe is 1,502,208 bytes.

Limits, honestly
- The size you get is close to the percentage you pick, not exact: the encoder
  aims at a bitrate.
- A video that is already very compressed (a small phone clip, a web download)
  can come out the same size or bigger. Check the first file before a big job.
- H.264 video in an MP4 file. Nothing else.
- The program makes no network connections and collects nothing.

Version
  1.0  -  1,502,208 bytes
  SHA-256 5ca58872b5df6bd582e20d8488a53a32b041193cad46f481582125086d7ad1c2

VideoSqueeze 1.0 - ضاغط فيديو لويندوز

- بتحط فيديو واحد. بيقرا MP4 وM4V وMOV وAVI وWMV: ملفات الفيديو اللي ويندوز
  نفسه بيفتحها. وMKV وWEBM وFLV مش بيتفتحوا خالص.
- أقصى طول: اكتب 1080 أو 720 أو 480 أو 360، أو 0 عشان يفضل زي ما هو.
- قد إيه أصغر: اكتب 50 للنص تقريبًا، 33 للتلت، 25 للربع. المشفّر بيستهدف
  النسبة دي من الـbitrate الأصلي.
- شريط الحالة بيعرض النتيجة: "clip_small.mp4  |  1.1 MB -> 0.3 MB".
- المدة زي ما هي، والصوت بيتنقل من الأصل زي ما هو فبيفضل متزامن.
- النتيجة بتتحفظ جنب الأصل ومعاها "_small".

- مفيش حاجة متعبّية جوه الـexe ومفيش حاجة بتتفك: البرنامج بيستخدم مشفّر
  H.264 وقارئ الملفات اللي جايين مع ويندوز نفسه.
