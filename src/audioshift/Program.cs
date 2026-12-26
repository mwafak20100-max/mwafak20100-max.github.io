using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.InteropServices;

namespace AudioShift
{
    internal static class Program
    {
        [DllImport("kernel32.dll")] static extern bool AttachConsole(int pid);
        [DllImport("user32.dll", CharSet = CharSet.Unicode, ExactSpelling = true, EntryPoint = "MessageBoxW")]
        static extern int MessageBox(IntPtr h, string text, string caption, int type);

        static readonly int[] Mp3Rates = { 8000, 11025, 12000, 16000, 22050, 24000, 32000, 44100, 48000 };

        [STAThread]
        static int Main(string[] args)
        {
            if (args.Length > 0 && args[0].StartsWith("--")) AttachConsole(-1);
            try
            {
                if (args.Length >= 2 && args[0] == "--selftest") return SelfTest(args[1]);
                if (args.Length >= 3 && args[0] == "--convert")
                {
                    string fmt = args.Length > 3 ? args[3] : "192";
                    long n = string.Equals(fmt, "wav", StringComparison.OrdinalIgnoreCase)
                        ? ToWav(args[1], args[2])
                        : ToMp3(args[1], args[2], int.Parse(fmt));
                    Console.WriteLine("after: " + n + " bytes");
                    return 0;
                }
                Gui.Run(args);
                return 0;
            }
            catch (Exception ex)
            {
                try { File.WriteAllText(Path.Combine(Directory.GetCurrentDirectory(), "as-error.txt"), ex.ToString()); } catch { }
                if (args.Length > 0 && args[0].StartsWith("--")) Console.Error.WriteLine(ex.Message);
                else MessageBox(IntPtr.Zero, ex.Message, "AudioShift", 0x10);
                return 1;
            }
        }

        // ---------- public work ----------

        public static long ToMp3(string input, string output, int kbps)
        {
            if (kbps != 128 && kbps != 192 && kbps != 256 && kbps != 320) kbps = 192;
            int nativeRate, nativeCh;
            NativeAudio(input, out nativeRate, out nativeCh);
            int tr = 44100, tc = 2;
            for (int i = 0; i < Mp3Rates.Length; i++) if (Mp3Rates[i] == nativeRate) tr = nativeRate;
            tc = nativeCh < 1 ? 2 : (nativeCh > 2 ? 2 : nativeCh);
            var tries = new List<int[]>();
            tries.Add(new[] { tr, tc });
            if (tr != 44100) tries.Add(new[] { 44100, tc });
            if (tc != 2) tries.Add(new[] { 44100, 2 });
            Exception last = null;
            foreach (var t in tries)
            {
                try { return Mp3Once(input, output, kbps, t[0], t[1]); }
                catch (Exception ex) { last = ex; TryDelete(output); }
            }
            throw last ?? new Exception("Could not convert this file");
        }

        public static long ToWav(string input, string output)
        {
            int rate, ch;
            NativeAudio(input, out rate, out ch);
            return WavOnce(input, output, rate, ch);
        }

        // ---------- the MP3 path: Windows' own MP3 encoder through the sink writer ----------

        static long Mp3Once(string input, string output, int kbps, int rate, int ch)
        {
            int hr = Mf.MFStartup(Mf.MF_VERSION, 0);
            if (hr < 0) throw new Exception("Media Foundation did not start (0x" + hr.ToString("X8") + ")");
            IntPtr attrs = IntPtr.Zero, reader = IntPtr.Zero, writer = IntPtr.Zero, writerAttrs = IntPtr.Zero;
            IntPtr pcm = IntPtr.Zero, mp3 = IntPtr.Zero;
            try
            {
                Mf.MFCreateAttributes(out attrs, 1);
                hr = Mf.MFCreateSourceReaderFromURL(input, attrs, out reader);
                if (hr < 0) throw new Exception("Cannot open this file (0x" + hr.ToString("X8") + ")");
                hr = Mf.SetStreamSelection(reader, Mf.FIRST_AUDIO_STREAM, 1);
                if (hr < 0) throw new Exception("There is no sound stream in this file (0x" + hr.ToString("X8") + ")");

                Mf.MFCreateMediaType(out pcm);
                Mf.SetGuid(pcm, ref Mf.MF_MT_MAJOR_TYPE, ref Mf.MFMediaType_Audio);
                Mf.SetGuid(pcm, ref Mf.MF_MT_SUBTYPE, ref Mf.MFAudioFormat_PCM);
                Mf.SetU32(pcm, ref Mf.MF_MT_AUDIO_NUM_CHANNELS, ch);
                Mf.SetU32(pcm, ref Mf.MF_MT_AUDIO_SAMPLES_PER_SECOND, rate);
                Mf.SetU32(pcm, ref Mf.MF_MT_AUDIO_BITS_PER_SAMPLE, 16);
                Mf.SetU32(pcm, ref Mf.MF_MT_AUDIO_BLOCK_ALIGNMENT, ch * 2);
                Mf.SetU32(pcm, ref Mf.MF_MT_AUDIO_AVG_BYTES_PER_SECOND, rate * ch * 2);
                hr = Mf.SetCurrentMediaType(reader, Mf.FIRST_AUDIO_STREAM, pcm);
                if (hr < 0) throw new Exception("This file cannot be decoded to 16-bit PCM (0x" + hr.ToString("X8") + ")");

                TryDelete(output);
                Mf.MFCreateAttributes(out writerAttrs, 1);
                Mf.SetGuid(writerAttrs, ref Mf.MF_TRANSCODE_CONTAINERTYPE, ref Mf.MFTranscodeContainerType_MP3);
                hr = Mf.MFCreateSinkWriterFromURL(output, IntPtr.Zero, writerAttrs, out writer);
                if (hr < 0) throw new Exception("Cannot start the MP3 file (0x" + hr.ToString("X8") + ")");

                Mf.MFCreateMediaType(out mp3);
                Mf.SetGuid(mp3, ref Mf.MF_MT_MAJOR_TYPE, ref Mf.MFMediaType_Audio);
                Mf.SetGuid(mp3, ref Mf.MF_MT_SUBTYPE, ref Mf.MFAudioFormat_MP3);
                Mf.SetU32(mp3, ref Mf.MF_MT_AUDIO_NUM_CHANNELS, ch);
                Mf.SetU32(mp3, ref Mf.MF_MT_AUDIO_SAMPLES_PER_SECOND, rate);
                Mf.SetU32(mp3, ref Mf.MF_MT_AUDIO_AVG_BYTES_PER_SECOND, kbps * 1000 / 8);
                hr = Mf.AddStream(writer, mp3, out int index);
                if (hr < 0) throw new Exception("The MP3 encoder in Windows refused this file (0x" + hr.ToString("X8") + ")");
                hr = Mf.SetInputMediaType(writer, index, pcm, IntPtr.Zero);
                if (hr < 0) throw new Exception("The MP3 encoder rejected the input (0x" + hr.ToString("X8") + ")");

                hr = Mf.BeginWriting(writer);
                if (hr < 0) throw new Exception("Cannot start writing (0x" + hr.ToString("X8") + ")");
                long written = 0;
                while (true)
                {
                    hr = Mf.ReadSample(reader, Mf.FIRST_AUDIO_STREAM, out int actual, out int flags, out long ts, out IntPtr sample);
                    if (hr < 0) throw new Exception("Reading the sound failed (0x" + hr.ToString("X8") + ")");
                    if ((flags & Mf.ENDOFSTREAM) != 0) break;
                    if (sample == IntPtr.Zero) continue;
                    hr = Mf.WriteSample(writer, index, sample);
                    Mf.Release(sample);
                    if (hr < 0) throw new Exception("Writing the MP3 failed (0x" + hr.ToString("X8") + ")");
                    written++;
                }
                if (written == 0) throw new Exception("The file held no sound to convert");
                hr = Mf.FinalizeWriter(writer);
                if (hr < 0) throw new Exception("Cannot finish the MP3 (0x" + hr.ToString("X8") + ")");
                long len = new FileInfo(output).Length;
                if (len < 512) throw new Exception("The MP3 came out empty");
                return len;
            }
            finally
            {
                Mf.Release(mp3); Mf.Release(pcm);
                Mf.Release(writerAttrs); Mf.Release(writer);
                Mf.Release(reader); Mf.Release(attrs);
                Mf.MFShutdown();
            }
        }

        // ---------- the WAV path: 16-bit PCM, header written here ----------

        static long WavOnce(string input, string output, int rate, int ch)
        {
            if (ch < 1) ch = 1;
            if (ch > 8) ch = 2;
            if (rate < 1000) rate = 44100;
            int hr = Mf.MFStartup(Mf.MF_VERSION, 0);
            if (hr < 0) throw new Exception("Media Foundation did not start (0x" + hr.ToString("X8") + ")");
            IntPtr attrs = IntPtr.Zero, reader = IntPtr.Zero, pcm = IntPtr.Zero;
            try
            {
                Mf.MFCreateAttributes(out attrs, 1);
                hr = Mf.MFCreateSourceReaderFromURL(input, attrs, out reader);
                if (hr < 0) throw new Exception("Cannot open this file (0x" + hr.ToString("X8") + ")");
                hr = Mf.SetStreamSelection(reader, Mf.FIRST_AUDIO_STREAM, 1);
                if (hr < 0) throw new Exception("There is no sound stream in this file (0x" + hr.ToString("X8") + ")");
                Mf.MFCreateMediaType(out pcm);
                Mf.SetGuid(pcm, ref Mf.MF_MT_MAJOR_TYPE, ref Mf.MFMediaType_Audio);
                Mf.SetGuid(pcm, ref Mf.MF_MT_SUBTYPE, ref Mf.MFAudioFormat_PCM);
                Mf.SetU32(pcm, ref Mf.MF_MT_AUDIO_NUM_CHANNELS, ch);
                Mf.SetU32(pcm, ref Mf.MF_MT_AUDIO_SAMPLES_PER_SECOND, rate);
                Mf.SetU32(pcm, ref Mf.MF_MT_AUDIO_BITS_PER_SAMPLE, 16);
                Mf.SetU32(pcm, ref Mf.MF_MT_AUDIO_BLOCK_ALIGNMENT, ch * 2);
                Mf.SetU32(pcm, ref Mf.MF_MT_AUDIO_AVG_BYTES_PER_SECOND, rate * ch * 2);
                hr = Mf.SetCurrentMediaType(reader, Mf.FIRST_AUDIO_STREAM, pcm);
                if (hr < 0) throw new Exception("This file cannot be decoded to 16-bit PCM (0x" + hr.ToString("X8") + ")");

                TryDelete(output);
                using (var fs = new FileStream(output, FileMode.Create, FileAccess.Write))
                {
                    fs.Write(new byte[44], 0, 44);
                    long dataBytes = 0;
                    while (true)
                    {
                        hr = Mf.ReadSample(reader, Mf.FIRST_AUDIO_STREAM, out int actual, out int flags, out long ts, out IntPtr sample);
                        if (hr < 0) throw new Exception("Reading the sound failed (0x" + hr.ToString("X8") + ")");
                        if ((flags & Mf.ENDOFSTREAM) != 0) break;
                        if (sample == IntPtr.Zero) continue;
                        IntPtr buf = IntPtr.Zero;
                        if (Mf.ConvertToContiguousBuffer(sample, out buf) >= 0 && buf != IntPtr.Zero)
                        {
                            if (Mf.Lock(buf, out IntPtr data, out int max, out int cur) >= 0)
                            {
                                if (cur > 0)
                                {
                                    unsafe { fs.Write(new ReadOnlySpan<byte>((void*)data, cur)); }
                                    dataBytes += cur;
                                }
                                Mf.Unlock(buf);
                            }
                            Mf.Release(buf);
                        }
                        Mf.Release(sample);
                    }
                    if (dataBytes == 0) throw new Exception("The file held no sound to convert");
                    long total = fs.Length;
                    fs.Seek(0, SeekOrigin.Begin);
                    var w = new BinaryWriter(fs);
                    int blockAlign = ch * 2;
                    w.Write(new[] { (byte)'R', (byte)'I', (byte)'F', (byte)'F' });
                    w.Write((uint)(total - 8));
                    w.Write(new[] { (byte)'W', (byte)'A', (byte)'V', (byte)'E' });
                    w.Write(new[] { (byte)'f', (byte)'m', (byte)'t', (byte)' ' });
                    w.Write((uint)16);
                    w.Write((ushort)1);
                    w.Write((ushort)ch);
                    w.Write((uint)rate);
                    w.Write((uint)(rate * blockAlign));
                    w.Write((ushort)blockAlign);
                    w.Write((ushort)16);
                    w.Write(new[] { (byte)'d', (byte)'a', (byte)'t', (byte)'a' });
                    w.Write((uint)dataBytes);
                    w.Flush();
                    return total;
                }
            }
            finally
            {
                Mf.Release(pcm); Mf.Release(reader); Mf.Release(attrs);
                Mf.MFShutdown();
            }
        }

        // ---------- reading what a file holds ----------

        static void NativeAudio(string input, out int rate, out int channels)
        {
            rate = 44100; channels = 2;
            int hr = Mf.MFStartup(Mf.MF_VERSION, 0);
            if (hr < 0) throw new Exception("Media Foundation did not start (0x" + hr.ToString("X8") + ")");
            IntPtr attrs = IntPtr.Zero, reader = IntPtr.Zero, native = IntPtr.Zero;
            try
            {
                Mf.MFCreateAttributes(out attrs, 1);
                hr = Mf.MFCreateSourceReaderFromURL(input, attrs, out reader);
                if (hr < 0) throw new Exception("Cannot open this file (0x" + hr.ToString("X8") + ")");
                hr = Mf.GetNativeMediaType(reader, Mf.FIRST_AUDIO_STREAM, 0, out native);
                if (hr < 0) throw new Exception("There is no sound stream in this file (0x" + hr.ToString("X8") + ")");
                if (Mf.GetU32(native, ref Mf.MF_MT_AUDIO_SAMPLES_PER_SECOND, out int r) >= 0 && r > 0) rate = r;
                if (Mf.GetU32(native, ref Mf.MF_MT_AUDIO_NUM_CHANNELS, out int c) >= 0 && c > 0) channels = c;
            }
            finally
            {
                Mf.Release(native); Mf.Release(reader); Mf.Release(attrs);
                Mf.MFShutdown();
            }
        }

        public static int CountAudioSamples(string path)
        {
            int hr = Mf.MFStartup(Mf.MF_VERSION, 0);
            if (hr < 0) throw new Exception("Media Foundation did not start");
            IntPtr attrs = IntPtr.Zero, reader = IntPtr.Zero;
            try
            {
                Mf.MFCreateAttributes(out attrs, 1);
                if (Mf.MFCreateSourceReaderFromURL(path, attrs, out reader) < 0) throw new Exception("cannot open the new file");
                if (Mf.SetStreamSelection(reader, Mf.FIRST_AUDIO_STREAM, 1) < 0) throw new Exception("no sound stream in the new file");
                int count = 0;
                while (count < 8)
                {
                    hr = Mf.ReadSample(reader, Mf.FIRST_AUDIO_STREAM, out int actual, out int flags, out long ts, out IntPtr sample);
                    if (hr < 0) throw new Exception("read failed in the new file 0x" + hr.ToString("X8"));
                    if ((flags & Mf.ENDOFSTREAM) != 0) break;
                    if (sample != IntPtr.Zero) { count++; Mf.Release(sample); }
                }
                return count;
            }
            finally
            {
                Mf.Release(reader); Mf.Release(attrs);
                Mf.MFShutdown();
            }
        }

        // ---------- naming ----------

        public static string NextFreeName(string folder, string baseName, string ext)
        {
            string p = Path.Combine(folder, baseName + ext);
            if (!File.Exists(p)) return p;
            for (int i = 2; i < 10000; i++)
            {
                p = Path.Combine(folder, baseName + " (" + i + ")" + ext);
                if (!File.Exists(p)) return p;
            }
            throw new Exception("No free file name next to the original");
        }

        static void TryDelete(string p)
        {
            try { if (File.Exists(p)) File.Delete(p); } catch { }
        }

        // ---------- the runner self test ----------

        static int SelfTest(string input)
        {
            string dir = Path.GetDirectoryName(Path.GetFullPath(input)) ?? ".";
            var log = new System.Text.StringBuilder();
            bool ok = true;
            long inBytes = new FileInfo(input).Length;
            log.AppendLine("input: " + Path.GetFileName(input) + " " + inBytes + " bytes");

            string mp3_192 = Path.Combine(dir, "selftest-192.mp3");
            string mp3_320 = Path.Combine(dir, "selftest-320.mp3");
            string mp3_again = Path.Combine(dir, "selftest-from-mp3.mp3");
            string wav = Path.Combine(dir, "selftest-out.wav");
            long n192 = 0, n320 = 0, nAgain = 0, nWav = 0;

            try
            {
                n192 = ToMp3(input, mp3_192, 192);
                log.AppendLine("192 kbps: OK " + n192 + " bytes from " + inBytes);
            }
            catch (Exception ex) { ok = false; log.AppendLine("192 kbps: FAILED " + ex.Message); }

            try
            {
                n320 = ToMp3(input, mp3_320, 320);
                log.AppendLine("320 kbps: OK " + n320 + " bytes");
                if (n192 > 0 && n320 <= n192) { ok = false; log.AppendLine("320 kbps: FAILED, not bigger than the 192 kbps file"); }
            }
            catch (Exception ex) { ok = false; log.AppendLine("320 kbps: FAILED " + ex.Message); }

            try
            {
                nAgain = ToMp3(mp3_192, mp3_again, 128);
                log.AppendLine("MP3 in, MP3 out: OK " + nAgain + " bytes");
            }
            catch (Exception ex) { ok = false; log.AppendLine("MP3 in, MP3 out: FAILED " + ex.Message); }

            try
            {
                nWav = ToWav(input, wav);
                log.AppendLine("WAV out: OK " + nWav + " bytes");
            }
            catch (Exception ex) { ok = false; log.AppendLine("WAV out: FAILED " + ex.Message); }

            if (n192 > 0)
            {
                try
                {
                    int frames = CountAudioSamples(mp3_192);
                    log.AppendLine("read back: " + frames + " sound samples from the new MP3");
                    if (frames <= 0) { ok = false; log.AppendLine("read back: FAILED, nothing decodes"); }
                }
                catch (Exception ex) { ok = false; log.AppendLine("read back: FAILED " + ex.Message); }

                var head = new byte[3];
                using (var fs = File.OpenRead(mp3_192)) fs.ReadExactly(head, 0, 3);
                bool isMp3 = (head[0] == 0xFF && (head[1] & 0xE0) == 0xE0) || (head[0] == (byte)'I' && head[1] == (byte)'D' && head[2] == (byte)'3');
                log.AppendLine("first bytes: " + head[0].ToString("X2") + " " + head[1].ToString("X2") + " " + head[2].ToString("X2") + (isMp3 ? " (an MP3 frame or an ID3 tag)" : " (NOT an MP3)"));
                if (!isMp3) ok = false;
            }

            if (nWav > 44)
            {
                var h = new byte[12];
                using (var fs = File.OpenRead(wav)) fs.ReadExactly(h, 0, 12);
                string tag = System.Text.Encoding.ASCII.GetString(h);
                bool isWav = tag.StartsWith("RIFF") && tag.Substring(8, 4) == "WAVE";
                log.AppendLine("wav header: " + tag.Replace("\0", ".") + (isWav ? " (a real WAV)" : " (NOT a WAV)"));
                if (!isWav) ok = false;
            }

            File.WriteAllText(Path.Combine(Directory.GetCurrentDirectory(), "as-selftest.txt"), log.ToString());
            Console.WriteLine(log.ToString());
            return ok ? 0 : 2;
        }
    }
}
