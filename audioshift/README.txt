AudioShift 1.0
===============

Converts audio files to MP3 or WAV, one file or a whole batch. The MP3 encoder
(LAME) is packed inside the .exe, so nothing has to be installed.

HOW TO USE
  1. "Add files..." and pick the audio files, or drop a folder on the window.
  2. Choose MP3 or WAV, and the quality for MP3 (128, 192, 256, 320 kbps).
  3. Leave the folder empty to write next to the originals, or pick a folder.
  4. Press Convert. The status bar shows how many worked and the size change.

WHAT IT DOES
  - Reads WAV, FLAC, OGG/OGA, M4A, AAC, OPUS, MP3, WMA and AIFF.
  - Writes MP3 (LAME, constant bitrate) or 16-bit PCM WAV at the original rate.
  - Never overwrites: an existing name becomes "name (2).mp3", then "(3)".
  - Keeps the original files untouched.

WHAT IT DOES NOT DO
  - No cutting, joining, normalising or cleaning up the sound.
  - MP3 is lossy; converting MP3 to MP3 loses a little more each time.
  - It does not rip CDs and does not carry every tag across formats.

NOTES
  - No install, no account, no network. Delete the .exe and it is gone.
  - The converter is packed inside the .exe (1,349,648 bytes packed) and
    unpacks once into LOCALAPPDATA\AudioShift\ffmpeg.exe the first time.
  - Not code-signed yet, so Windows SmartScreen warns the first time.
    Click "More info", then "Run anyway".

VERSION
  1.0  -  1,548,848 bytes
  SHA-256 f9e3b83c52f4f0601ac4cd570f3099baaad584f53a700c520b8df0be48e5aff5

Tested numbers (this build):
  5 second stereo test tone, five inputs (wav, flac, ogg, m4a, opus)
    -> MP3 192 kbps: 121,669 / 121,669 / 121,669 / 121,768 / 121,580 bytes
       every one 5.00 s, stereo, 44100 Hz (opus stays 48000 Hz)
    -> MP3 320 kbps: 202,753 bytes, 324 kbps as ffprobe reads it
    -> WAV: 882,078 bytes, pcm_s16le, 44100 Hz, stereo
  same base name three times -> t.mp3, t (2).mp3, t (3).mp3, nothing overwritten
