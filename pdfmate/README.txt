PDFMate 1.0 - join, split and rotate PDF files
==============================================

One .exe. No install. No network. No account.

WHAT IT DOES
  - Add as many PDFs as you like; every page of every file appears in one list.
  - Reorder pages with Move up / Move down, delete pages you do not want, and
    turn any page 90 degrees left or right.
  - "Save all pages as one PDF" writes the whole list as one file: that is the
    merge.
  - "Save selected pages only" writes just the pages you selected: that is the
    split.
  - The list shows the real page size of every page (A4, Letter, A3, A5 or the
    exact millimetres) and how far it has been turned, so you can see what you
    are about to save before you save it.

WHAT IT DOES NOT DO
  - It does not re-compress anything. Pages are copied as they are, so images,
    fonts and text keep exactly their original quality. The output file is the
    sum of what you put in.
  - It cannot open a PDF that is password protected. You get a clear message;
    remove the password in a reader first.
  - It cannot edit text, add pages or fill forms.

FORMATS AND LIMITS
  - Reads PDF 1.x files, including files that use cross reference streams and
    object streams (most files written since 2010).
  - Damaged files: if the page list cannot be read, the program says so instead
    of writing a broken file. It tries to rebuild the list by scanning the file
    first.
  - Encrypted files are reported, never guessed at.

COMMAND LINE (optional, for scripting)
  PDFMate.exe --cli --info in.pdf
  PDFMate.exe --cli --merge out.pdf in1.pdf in2.pdf ...
  PDFMate.exe --cli --split in.pdf 2-3,7 out.pdf
  PDFMate.exe --cli --rotate 90 in.pdf out.pdf

The .exe is not code-signed, so Windows SmartScreen warns the first time. Click
More info, then Run anyway.

Built for Windows 10/11, 64-bit.
