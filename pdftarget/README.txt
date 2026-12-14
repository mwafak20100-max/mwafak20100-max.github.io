PdfTarget 1.0
=============

Gets a PDF under a size limit you set. Type 5 (or 2, or 0.5) MB, add the PDF,
press Compress, and it rewrites the pictures inside the file and steps the
quality down until the result fits under your limit.

HOW TO USE
  1. Drag the PDF onto the window, or use Browse.
  2. Type the biggest allowed size in MB in "Biggest allowed size".
  3. Choose where the result should be saved (never the original name).
  4. Press Compress. The status bar shows the size you actually got.

WHAT IT DOES
  - Re-encodes the images inside the PDF as JPEG, smaller each step.
  - Eleven steps, from 2400 px / quality 88 down to 500 px / quality 35.
  - Stops at the first step that fits under your limit.
  - Keeps every page, in the same order, at the same page size.
  - Removes the document metadata (title, author, producer) from the result.
  - The second tab saves each page as a JPG file.

WHAT IT DOES NOT DO
  - It does not re-typeset text. A PDF that is all text and vector drawing
    barely changes size, and a tight limit may not be reachable at all.
    When that happens it says so and writes nothing.
  - It does not split, merge, rotate or delete pages.
  - It cannot open a password-protected PDF.

NOTES
  - No install, no account, no network. Delete the .exe and it is gone.
  - Nothing is packed inside the .exe; it uses the image codec in Windows.
  - The original file is only read, never written over.
  - Not code-signed yet, so Windows SmartScreen warns the first time.
    Click "More info", then "Run anyway".

VERSION
  1.0  -  230,912 bytes
  SHA-256 d06c027b707875d4b9a91d19a06117b004998650759b61562f688492ac40cd6b

Tested numbers (this build):
  18.7 MB, 10 pages of photos, limit 5 MB   -> 3.85 MB  (10 images rewritten)
  18.7 MB, 10 pages of photos, limit 2 MB   -> 1.98 MB
  18.7 MB, 10 pages of photos, limit 1 MB   -> 0.97 MB
  All three results keep all 10 pages.
