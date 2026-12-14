PdfPages 1.0
============

Moves the pages of a PDF into any order, and deletes the pages you do not
want. It writes a new file; the original is only read.

HOW TO USE
  1. Drag a PDF onto the window, or Browse and press "Load pages".
  2. Click a page in the list, then "Move up" or "Move down".
  3. "Delete page" takes a page out of the new file only.
     "Reset order" puts every page back where it started.
  4. Choose a different name under "Save the new PDF as" and press Save.

WHAT IT DOES
  - Lists every page with its size in points, e.g. "2.  was page 2  -  400 x 300 pt".
  - Copies the pages as they are: no re-compression, no re-typesetting.
  - Writes a brand new PDF with the pages in the order shown in the list.

WHAT IT DOES NOT DO
  - It does not merge PDFs or split a PDF into several files.
  - It does not edit what is on a page: no text, no drawing, no cropping.
  - It cannot open a password-protected PDF.

NOTES
  - No install, no account, no network. Delete the .exe and it is gone.
  - Nothing is packed inside the .exe and nothing unpacks.
  - Not code-signed yet, so Windows SmartScreen warns the first time.
    Click "More info", then "Run anyway".

VERSION
  1.0  -  240,640 bytes
  SHA-256 abadaa64e76212866bd11090ca1aaa4144067edfa8e228235e79748cba144194

Tested numbers (this build):
  3 pages of 300x400, 400x300 and 500x500 pt
    order 3,1        -> 2 pages: 500x500 then 300x400
    move page 1 down -> 3 pages: 400x300, 300x400, 500x500
  A page number that does not exist is refused with a message, not written.
