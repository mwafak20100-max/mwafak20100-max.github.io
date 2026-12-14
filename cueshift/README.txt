CueShift 1.0 - shift, edit and convert SRT and VTT subtitle files
==================================================================

One .exe. No install, no account, no network code.

What it does
  Opens SRT and VTT (comma or dot before the milliseconds, with or without
  hours, Windows or Unix line endings, with or without a byte-order mark).
  Shows every line with its start and end time.
  Shifts the timing by milliseconds: all lines, this line only, or this line
  and after.
  Edits the text of any line, including two-line subtitles.
  Adds a second file to the end, with an offset in milliseconds.
  Splits the file at the selected line into "name part 1" and "name part 2".
  Saves as SRT or VTT.

How to use
  1. Open the file, or drop it on the .exe.
  2. Type 250 in the Shift box to move everything a quarter of a second later,
     or -250 to move it back, then press Shift.
  3. Click a line, edit the text under it, press Update this line.
  4. Save as SRT or VTT. The file you opened is never changed.

Limits
  It does not play video: it works on the subtitle file itself.
  No speech recognition and no translation.
  Tags such as <i> are copied as they are, not edited.
  One file at a time; joining means adding one file to the end.
  A time that would go below zero stops at zero.

Command line (same .exe)
  CueShift.exe --cli [--shift MS] [--from N] [--to N] [--merge FILE --offset MS]
      [--set N TEXT] [--vtt|--srt] [--split N --out1 A --out2 B] INPUT [OUTPUT]
  Without an OUTPUT it only prints the lines it read.

File: CueShift.exe, 189,440 bytes
SHA-256: 535e165d69f638b514bb54cfec02ec92736a8ea38515af08a648acbda34448a5

Not code-signed yet, so SmartScreen warns the first time: More info, Run anyway.
