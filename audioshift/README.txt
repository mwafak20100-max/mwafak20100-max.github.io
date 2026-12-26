AudioShift 1.0
===============

Converts audio files to MP3 or WAV, one file or a whole batch. It uses the MP3
encoder and the audio decoders that ship with Windows, so there is nothing to
install and nothing is packed inside the .exe.

HOW TO USE
  1. "Add files..." and pick the audio files, "Add a folder..." for a folder, or
     drop files or a folder on the window.
  2. Choose MP3 or WAV, and the quality for MP3 (128, 192, 256, 320 kbps).
  3. Leave the folder empty to write next to the originals, or pick a folder.
  4. Press Convert. The status bar shows how many worked and the size change.

WHAT IT DOES
  - Opens WAV, MP3, M4A/AAC and WMA: the four formats Windows itself reads.
    It does not open FLAC, OGG or OPUS at all, and it says so instead of
    writing a broken file.
  - Writes MP3 at 128, 192, 256 or 320 kbps, constant bitrate, or 16-bit PCM
    WAV at the original sample rate.
  - Never overwrites: an existing name becomes "name (2).mp3", then "(3)".
  - Keeps the original files untouched.

WHAT IT DOES NOT DO
  - No cutting, joining, normalising or cleaning up the sound.
  - MP3 is lossy; converting MP3 to MP3 loses a little more each time.
  - It does not rip CDs and does not carry every tag across formats.

NOTES
  - No install, no account, no network. Delete the .exe and it is gone.
  - The MP3 encoder is the one Windows already has (Media Foundation), so
    nothing unpacks into LOCALAPPDATA or anywhere else on first run.
  - Not code-signed yet, so Windows SmartScreen warns the first time.
    Click "More info", then "Run anyway".

VERSION
  1.0  -  SIZE bytes
  SHA-256 SHAHERE

Tested on the build runner (this build):
  A 3 second stereo test tone is converted to MP3 at 192 and 320 kbps, that
  MP3 is converted again at 128 kbps, and a WAV is written. Every output is
  reopened with the same Windows codecs and has to decode, and the MP3 has to
  start with a real MP3 frame. If any of that fails, the build does not ship.
