InvoiceMate 1.0 - invoices on your own machine
==============================================

One .exe. No install. No account. No network.

WHAT IT DOES
  - Type the customer, add the lines, set the discount and the tax, and the
    totals update as you type.
  - Invoice numbers are made for you and they keep counting: INV-2026-0001,
    INV-2026-0002 and so on, even after you close the program.
  - Customers you save stay in a list, and so do your usual items, so the next
    invoice is a few clicks.
  - Export a PDF (one A4 page) or print it.
  - Three simple layouts: blue header, minimal, green stripe.

WHERE YOUR DATA LIVES
  invoices.dat sits next to the .exe and is plain UTF-8 text: settings,
  customers, saved items and the counter. You can open it in Notepad and change
  your company details, the currency, the default tax or the invoice prefix.
  Nothing is sent anywhere, and there is no database to break.

ARABIC AND OTHER SCRIPTS
  The page is drawn with the Windows font engine and the program shapes Arabic
  itself (contextual letter forms, lam-alef, right-to-left order), so an Arabic
  customer name or an Arabic line item comes out correct in the PDF and on
  paper, not as disconnected letters.

THE PDF
  The invoice is drawn once at 200 dpi and placed on a single A4 page, so it
  looks exactly like the preview and prints cleanly. It is a normal PDF that
  any reader opens.

WHAT IT DOES NOT DO
  - No accounts, no cloud, no sync, no telemetry.
  - It does not track payments or send reminders.
  - It does not read invoices back in: invoices.dat holds the settings and the
    counter, not a history of every invoice you exported.

The .exe is not code-signed, so Windows SmartScreen warns the first time.
Click More info, then Run anyway.

Built for Windows 10/11, 64-bit.
