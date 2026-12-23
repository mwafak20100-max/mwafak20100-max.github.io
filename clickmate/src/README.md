# ClickMate for Windows - source

Single-file Win32 program (C, no dependencies). Builds to one portable `ClickMate.exe`
with no installer, no runtime, no network code and no background service.

## Build (Windows, mingw-w64)

    windres clickmate.rc -O coff -o clickmate.res
    gcc -O2 -s -municode -mwindows -o ClickMate.exe clickmate.c clickmate.res -lshell32 -static-libgcc

The same build runs on Linux with an llvm-mingw or mingw-w64 cross compiler
(`x86_64-w64-mingw32-gcc` / `x86_64-w64-mingw32-clang`).

## Test

    ClickMate.exe --selftest C:\temp\report.txt

The self test starts a target window, then drives the real program: it clicks a
three-point sequence with the F6 hotkey, checks the repeat count and the point order,
stops an endless run with the F7 panic key, checks the countdown, and saves and reloads
a profile. It writes `report.txt` (PASS/FAIL per check) plus `report.txt-en.bmp` and
`report.txt-ar.bmp` screenshots, and exits with code 0 only when every check passes.

## Features

- Several click points, clicked in the saved order, each with its own wait after the click
- Hotkeys that work from any window: F6 start/stop, F7 panic stop, F8 add the point under the cursor
- Repeat count: stop after N clicks, or run until you stop it
- Randomised wait inside a range, so the timing is not perfectly mechanical
- Named profiles saved next to the .exe and reloaded on the next start
- Countdown before the first click
- English and Arabic interface
