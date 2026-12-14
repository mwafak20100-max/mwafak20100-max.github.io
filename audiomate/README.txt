AudioMate 1.0 - take the MP3 out of a video (Windows 10/11, 64-bit)

Run AudioMate.exe. Nothing is installed and nothing is written to the registry.

1. Drop one or more videos on the window, or press "Add videos...".
2. Pick the quality (192 kbps is the default; 320 for music, 96-128 for speech).
3. Press "Extract MP3". The MP3 files are written next to their videos, unless
   you type another folder.

The first time you press Extract, the program unpacks the MP3 encoder that is
packed inside the .exe to:
    %LOCALAPPDATA%\AudioMate\ffmpeg.exe
That takes a few seconds and about 3.1 MB of disk (3,247,616 bytes). It is reused after that.
Deleting that folder is safe: the program unpacks it again when needed.

The program has no network code at all. Nothing is uploaded, no account is
needed, and it works with the network cable unplugged.

Supported input: MP4, M4V, MKV, MOV, AVI, WEBM, FLV, WMV, MPG, MPEG, TS, M2TS,
3GP, OGV, VOB, ASF. Output: MP3 only.

Windows may show "Windows protected your PC" because the .exe is not code-signed.
Click "More info" then "Run anyway".
