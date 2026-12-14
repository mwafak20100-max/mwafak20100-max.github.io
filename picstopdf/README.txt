PicsToPdf 1.0
=============

Turns a list of pictures into one PDF. Add the images, put them in the order
you want, choose a page size, and save. Each picture gets its own page,
fitted and centred.

HOW TO USE
  1. Press "Add images..." and pick the pictures (JPG, PNG, BMP, TIFF, GIF, WebP).
  2. The list is the page order: Move up, Move down, Remove, Clear the list.
  3. Pick the page size: A4, A4 landscape, Letter, Letter landscape, or match the picture.
  4. Choose a name under "Save the PDF as" and press "Make the PDF".

WHAT IT DOES
  - One page per picture, the picture fitted inside the page and centred.
  - A JPEG is copied into the PDF exactly as it is (no re-encoding, no quality loss).
  - PNG, BMP, TIFF, GIF and WebP are turned into JPEG at quality 88 first.
  - Writes a plain PDF 1.4 that any reader opens.

WHAT IT DOES NOT DO
  - It does not read or edit an existing PDF, and it does not add text,
    page numbers or a cover page.
  - It does not rotate, straighten or crop a photo.
  - A very large JPEG makes a very large PDF, because it is copied as it is.

NOTES
  - No install, no account, no network. Delete the .exe and it is gone.
  - Nothing is packed inside the .exe and nothing unpacks.
  - Not code-signed yet, so Windows SmartScreen warns the first time.
    Click "More info", then "Run anyway".

VERSION
  1.0  -  189,440 bytes
  SHA-256 df599ddb1d7f07884e4fe196b534609b9f2b85825ae3b0257e53ab570416a42a

Tested numbers (this build):
  800x600 JPEG + 600x800 PNG + 1000x400 JPEG  -> 3 pages, A4, 27,733 bytes
  the same three plus a 400x300 CMYK JPEG     -> 4 pages, A4, 34,279 bytes
  the pages were rendered and checked: each picture is centred and keeps its shape.
