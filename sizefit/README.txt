SizeFit 1.0 - shrink images to a file size you choose
=====================================================

One .exe. No install. No network. No account.

WHAT IT DOES
  You type the biggest file size you are allowed (in KB). SizeFit re-encodes
  every image you give it until the file is at or under that size, and tells
  you the final size and pixel size of each result.

HOW IT DECIDES
  1. If the file is already at or under your limit, it is copied unchanged.
  2. JPEG output: the quality is lowered step by step until the file fits.
     The highest quality that still fits is the one used.
  3. Only if even the lowest quality is too big does it scale the image down
     (three quarters at a time) and try again.
  4. PNG has no quality setting, so PNG output is scaled down until it fits.
     If you need a much smaller file and transparency does not matter, choose
     JPEG as the output format.

USING IT
  - Add images... / Add folder... / drag files or folders onto the window.
  - "Output format": Keep the format, JPEG (smallest) or PNG (no quality loss).
  - "Biggest file size (KB)": for example 200 for a 200 KB upload limit.
  - Press Compress. Results land next to the originals with _small added to
    the name, or in a folder you pick. Originals are never modified.

FORMATS
  JPEG, PNG, BMP, GIF and TIFF work on any Windows 10 or 11 machine, because
  those codecs ship with Windows. HEIC (iPhone) and WebP need the matching
  codec extension from the Microsoft Store; without it the file is reported as
  unsupported and nothing else is affected.

COMMAND LINE (optional, for scripting)
  SizeFit.exe --cli --target 200 photo1.jpg photo2.jpg
  SizeFit.exe --cli --target 500 --format jpeg --out C:\out *.png
  Options: --target <KB>  --format keep|jpeg|png  --suffix <text>  --out <dir>
           --filelist <file with one path per line>

HONEST LIMITS
  - There is no way to keep a 12-megapixel photo under 200 KB without losing
    detail; a noise-heavy photo may have to shrink. The program does not hide
    that: the list shows the new pixel size next to the new file size.
  - The .exe is not code-signed, so Windows SmartScreen warns the first time.
    Click More info, then Run anyway.
  - No network code, no telemetry, no updates.

Built for Windows 10/11, 64-bit.
