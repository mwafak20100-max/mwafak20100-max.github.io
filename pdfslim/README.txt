PdfSlim 1.0 - smaller PDFs, and pages as JPG
============================================

One .exe. No install. No network. No account.

JOB 1: MAKE A PDF SMALLER
  Pick the PDF, pick where the smaller copy should go, and press Shrink it.
  PdfSlim finds every image inside the document, decodes it, scales it down so
  its longest side is what you chose, and writes it back as a JPEG at the
  quality you chose. If the new image is not smaller than the old one, the old
  bytes are kept. Text, fonts and drawings are copied exactly as they are.
  "Also remove the document metadata" drops the author/title/creation info.

  What shrinks a lot: scanned documents, photo-heavy brochures, exported
  presentations. What barely shrinks: a PDF that is only text and vector
  drawing, because there is no image to rewrite. PdfSlim says how many images
  it found and how many it rewrote, so you always know what happened.

JOB 2: SAVE THE PAGES AS JPG
  Pick the PDF and a folder. Every page that is a picture (a scanned page, a
  photo page) is written as page-01.jpg, page-02.jpg and so on, at the image's
  own resolution. Pages that are only text or drawn shapes have no image to
  pull out, so they are skipped and the program tells you how many it saved.

WHAT IT DOES NOT DO
  - It does not render pages. It cannot turn a text page into a picture,
    because that needs a full PDF renderer, and this is not one.
  - It does not open password protected PDFs. You get a clear message.
  - It never writes over the file you gave it.

COMMAND LINE (optional, for scripting)
  PdfSlim.exe --cli --slim in.pdf out.pdf [max_dim] [quality]
  PdfSlim.exe --cli --extract in.pdf out_folder
  PdfSlim.exe --cli --info in.pdf

The .exe is not code-signed, so Windows SmartScreen warns the first time.
Click More info, then Run anyway.

Built for Windows 10/11, 64-bit.
