NameShift 1.0 - rename a folder of files, with a preview first
================================================================

One .exe. No install, no account, no network code.

What it does
  Find and replace inside the name (every occurrence, ignoring case).
  Prefix and suffix: add text to the front or the back.
  Numbering: a pattern like IMG_### becomes IMG_001, IMG_002, in name order.
  Change the extension for the whole folder, or leave the box empty.
  Preview lists every old name and its new name before anything moves.
  Apply renames them. Undo the last run puts every name back.
  Nothing is overwritten: if a name is taken it stops and says which one.
  Sub-folders are not touched.

How to use
  1. Pick the folder.
  2. Write the rule: Find/Replace, Prefix, Suffix, number pattern, extension,
     or several of them together.
  3. Press Preview and read the list.
  4. Press Apply. If it was wrong, press Undo the last run.

Limits
  The name changes, not the file.
  One level of undo: the last run only.
  Find and replace works on the name without its extension.
  A number pattern replaces the name with the pattern; prefix and suffix
  still go around it.

Command line (same .exe)
  NameShift.exe --cli [--find A --replace B] [--prefix P] [--suffix S]
      [--number PATTERN --start 1 --step 1 --width 0] [--ext jpg]
      [--lower|--upper] [--apply|--undo] FOLDER
  Without --apply it only prints the plan.

File: NameShift.exe, 188,416 bytes
SHA-256: 642ca699d7aac6239666d1bf8d22501b21d452e557fbdd9aa2556150f84eac42

Not code-signed yet, so SmartScreen warns the first time: More info, Run anyway.
