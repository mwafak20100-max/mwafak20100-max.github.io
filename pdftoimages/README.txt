PdfToImages 1.0
================

Saves every page of a PDF as a picture: PNG or JPG, from 72 to 300 DPI, all
pages or a range. A real PDF renderer is packed inside the .exe, so text,
tables, charts and drawings are drawn, not only the photos stored in the file.

HOW TO USE
  1. Drag a PDF onto the window, or Browse. The page count appears.
  2. Pick the folder the pictures should go into.
  3. Choose the size (72, 96, 150, 200, 300 DPI) and the format (PNG or JPG).
  4. Set the page range if you only need part of the file, then press Convert.

WHAT IT DOES
  - Writes page-001.png, page-002.png ... into the folder you chose.
  - The pixel size follows the DPI: an A4 page is 1240x1754 at 150 DPI.
  - Pages with a 90 or 270 degree rotation come out the way a reader shows them.
  - JPG output is written at quality 88.

WHAT IT DOES NOT DO
  - No OCR: the text becomes pixels and cannot be selected or searched.
  - Annotations and form fields are not drawn, only the page itself.
  - Password-protected PDFs cannot be opened.

NOTES
  - No install, no account, no network. Delete the .exe and it is gone.
  - The renderer is the open-source pdfium library (BSD 3-Clause, plus the
    licences of the libraries inside it). It is packed inside the .exe at
    8,073,216 bytes, packed to 3,101,640, and unpacks once into
    LOCALAPPDATA\PdfToImages\pdfium.dll the first time you convert.
    The licences ship next to this file as pdfium-licenses.txt.
  - Not code-signed yet, so Windows SmartScreen warns the first time.
    Click "More info", then "Run anyway".

VERSION
  1.0  -  3,302,376 bytes
  SHA-256 72c7ee49f0b8e06ddc0e90a1ac520b61b3d8b134639e2404e8e44d76c05136cb

Tested numbers (this build):
  4 page PDF, 150 DPI PNG -> 4 files, 1240x1754 each (23,655 / 30,466 / 21,245 / 12,414 bytes)
  the same page rendered by poppler at 150 DPI: identical size, same colours
  a page of real text: the text is drawn, matching poppler's render
  a page with /Rotate 90: 842x595, the same as poppler
  96 DPI JPG -> 793x1123, 31,373 bytes
