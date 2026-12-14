DupShift 1.0 - find duplicate files by content and get the space back
=====================================================================

One .exe. No install, no account, no network code.

What it does
  Walks a folder (and its sub-folders if you want).
  Groups files by size, then compares SHA-256 hashes of the contents, so a
  renamed copy is found and two different files with the same name are not.
  Shows every group: copies, size of one copy, and the space it can free.
  Keeps one copy per group: the first file in the list, or the last.
  The confirmation says how many files and how much space before anything moves.
  Removed files go to the Recycle Bin, so they can be restored.

How to use
  1. Pick the folder.
  2. Press Scan.
  3. Choose what to keep.
  4. Press Delete the extra copies and read the confirmation.

Limits
  Only files that are exactly the same; no similar-photo matching.
  Nothing inside .zip archives.
  No undo of its own: the Recycle Bin is the undo.
  If Windows cannot move a file to the Recycle Bin (some network drives),
  it says so and deletes nothing.

Command line (same .exe)
  DupShift.exe --cli [--min BYTES] [--no-recursive] [--delete]
      [--keep first|last] [--permanent] [--yes] FOLDER
  Without --delete it only reports. --permanent deletes without the Recycle
  Bin, so only use it when you are sure.

File: DupShift.exe, 183,808 bytes
SHA-256: c72e7b578d06579d284d7688f59ab3e6d6838eead865db75837be74f881c61d4

Not code-signed yet, so SmartScreen warns the first time: More info, Run anyway.
