using System;
using System.IO;
using System.Runtime.InteropServices;

namespace VideoSqueeze
{
    internal static class Program
    {
        [DllImport("kernel32.dll")] static extern bool AttachConsole(int pid);
        [DllImport("user32.dll", CharSet = CharSet.Unicode, ExactSpelling = true, EntryPoint = "MessageBoxW")]
        static extern int MessageBox(IntPtr h, string text, string caption, int type);

        [STAThread]
        static int Main(string[] args)
        {
            if (args.Length > 0 && args[0].StartsWith("--")) AttachConsole(-1);
            try
            {
                if (args.Length >= 2 && args[0] == "--selftest")
                {
                    string input = args[1];
                    string dir = Path.GetDirectoryName(Path.GetFullPath(input)) ?? ".";
                    string outp = Path.Combine(dir, "selftest-small.mp4");
                    var log = new System.Text.StringBuilder();
                    long before = new FileInfo(input).Length;
                    long after = 0;
                    bool videoOk = true;
                    try
                    {
                        after = Squeeze(input, outp, 50, 360, false);
                        log.AppendLine("video only: OK " + after + " bytes from " + before + " bytes");
                    }
                    catch (Exception ex)
                    {
                        videoOk = false;
                        log.AppendLine("video only: FAILED " + ex.Message);
                    }
                    try
                    {
                        long withA = Squeeze(input, Path.Combine(dir, "selftest-audio.mp4"), 50, 360, true);
                        log.AppendLine("with audio: OK " + withA + " bytes");
                    }
                    catch (Exception ex)
                    {
                        log.AppendLine("with audio: FAILED " + ex.Message);
                    }
                    bool readsBack = false;
                    if (videoOk)
                    {
                        try
                        {
                            int n = CountFrames(outp);
                            log.AppendLine("read back: " + n + " frames from the new file");
                            readsBack = n > 0;
                        }
                        catch (Exception ex) { log.AppendLine("read back: FAILED " + ex.Message); }
                    }
                    File.WriteAllText(Path.Combine(Directory.GetCurrentDirectory(), "vsq-selftest.txt"), log.ToString());
                    Console.WriteLine(log.ToString());
                    return videoOk && readsBack && after > 1000 ? 0 : 2;
                }
                if (args.Length >= 3 && args[0] == "--squeeze")
                {
                    int percent = args.Length > 3 ? int.Parse(args[3]) : 50;
                    int height = args.Length > 4 ? int.Parse(args[4]) : 0;
                    long after = Squeeze(args[1], args[2], percent, height);
                    Console.WriteLine("after: " + after + " bytes");
                    return 0;
                }
                Gui.Run();
                return 0;
            }
            catch (Exception ex)
            {
                try { File.WriteAllText(Path.Combine(Directory.GetCurrentDirectory(), "vsq-error.txt"), ex.ToString()); } catch { }
                if (args.Length > 0 && args[0].StartsWith("--")) Console.Error.WriteLine(ex.Message);
                else MessageBox(IntPtr.Zero, ex.Message, "VideoSqueeze", 0x10);
                return 1;
            }
        }


        static int CountFrames(string path)
        {
            IntPtr reader = IntPtr.Zero, attrs = IntPtr.Zero;
            int started = Mf.MFStartup(Mf.MF_VERSION, 0);
            try
            {
                if (started < 0) throw new Exception("MFStartup failed 0x" + started.ToString("X8"));
                Mf.MFCreateAttributes(out attrs, 1);
                if (Mf.MFCreateSourceReaderFromURL(path, attrs, out reader) < 0) throw new Exception("cannot open the new file");
                if (Mf.SetStreamSelection(reader, Mf.FIRST_VIDEO_STREAM, 1) < 0) throw new Exception("no video stream in the new file");
                int count = 0;
                while (count < 5)
                {
                    int hr = Mf.ReadSample(reader, Mf.FIRST_VIDEO_STREAM, out int actual, out int flags, out long ts, out IntPtr sample);
                    if (hr < 0) throw new Exception("read failed in the new file 0x" + hr.ToString("X8"));
                    if ((flags & Mf.ENDOFSTREAM) != 0) break;
                    if (sample != IntPtr.Zero) { count++; Mf.Release(sample); }
                }
                return count;
            }
            finally
            {
                Mf.Release(reader);
                Mf.Release(attrs);
                if (started >= 0) Mf.MFShutdown();
            }
        }

        static void WriteAll(int stream, IntPtr reader, IntPtr writer, int index)
        {
            while (true)
            {
                int hr = Mf.ReadSample(reader, stream, out int actual, out int flags, out long ts, out IntPtr sample);
                if (hr < 0) throw new Exception("Read failed 0x" + hr.ToString("X8"));
                if ((flags & Mf.ENDOFSTREAM) != 0) return;
                if (sample == IntPtr.Zero) continue;
                Mf.GetSampleDuration(sample, out long dur);
                if (dur <= 0) Mf.SetSampleDuration(sample, 330000);
                hr = Mf.WriteSample(writer, index, sample);
                Mf.Release(sample);
                if (hr < 0) throw new Exception("Write failed 0x" + hr.ToString("X8"));
            }
        }

        public static long Squeeze(string input, string output, int percent, int maxHeight) => Squeeze(input, output, percent, maxHeight, true);

        public static long Squeeze(string input, string output, int percent, int maxHeight, bool withAudio)
        {
            if (percent < 5) percent = 5;
            if (percent > 100) percent = 100;
            int hr = Mf.MFStartup(Mf.MF_VERSION, 0);
            if (hr < 0) throw new Exception("MFStartup failed 0x" + hr.ToString("X8"));
            IntPtr reader = IntPtr.Zero, writer = IntPtr.Zero, attrs = IntPtr.Zero;
            try
            {
                Mf.MFCreateAttributes(out attrs, 2);
                Mf.SetU32(attrs, ref Mf.MF_SOURCE_READER_ENABLE_VIDEO_PROCESSING, 1);
                hr = Mf.MFCreateSourceReaderFromURL(input, attrs, out reader);
                if (hr < 0) throw new Exception("Cannot open the video (0x" + hr.ToString("X8") + ")");
                hr = Mf.SetStreamSelection(reader, Mf.FIRST_VIDEO_STREAM, 1);
                if (hr < 0) throw new Exception("No video stream (0x" + hr.ToString("X8") + ")");
                hr = Mf.GetNativeMediaType(reader, Mf.FIRST_VIDEO_STREAM, 0, out IntPtr native);
                if (hr < 0) throw new Exception("No video type (0x" + hr.ToString("X8") + ")");
                Mf.GetU64(native, ref Mf.MF_MT_FRAME_SIZE, out long size);
                int sw = (int)(size >> 32), sh = (int)(size & 0xFFFFFFFF);
                if (sw <= 0 || sh <= 0) throw new Exception("Unknown frame size");
                long rate = 0;
                int num = 30, den = 1;
                if (Mf.GetU64(native, ref Mf.MF_MT_FRAME_RATE, out rate) >= 0 && rate != 0)
                {
                    num = (int)(rate >> 32); den = (int)(rate & 0xFFFFFFFF);
                    if (num <= 0 || den <= 0) { num = 30; den = 1; }
                }
                int srcBitrate = 0;
                Mf.GetU32(native, ref Mf.MF_MT_AVG_BITRATE, out srcBitrate);

                int th = sh, tw = sw;
                if (maxHeight > 0 && sh > maxHeight)
                {
                    th = maxHeight;
                    tw = (int)Math.Round(sw * (double)maxHeight / sh);
                }
                tw &= ~1; th &= ~1;
                if (tw < 16) tw = 16;
                if (th < 16) th = 16;

                IntPtr inVideo;
                Mf.MFCreateMediaType(out inVideo);
                Mf.SetGuid(inVideo, ref Mf.MF_MT_MAJOR_TYPE, ref Mf.MFMediaType_Video);
                Mf.SetGuid(inVideo, ref Mf.MF_MT_SUBTYPE, ref Mf.MFVideoFormat_NV12);
                Mf.SetU64(inVideo, ref Mf.MF_MT_FRAME_SIZE, ((long)tw << 32) | (uint)th);
                Mf.SetU64(inVideo, ref Mf.MF_MT_FRAME_RATE, ((long)num << 32) | (uint)den);
                hr = Mf.SetCurrentMediaType(reader, Mf.FIRST_VIDEO_STREAM, inVideo);
                if (hr < 0) throw new Exception("This video cannot be decoded to NV12 (0x" + hr.ToString("X8") + ")");

                IntPtr writerAttrs;
                Mf.MFCreateAttributes(out writerAttrs, 1);
                Mf.SetGuid(writerAttrs, ref Mf.MF_TRANSCODE_CONTAINERTYPE, ref Mf.MFTranscodeContainerType_MPEG4);
                hr = Mf.MFCreateSinkWriterFromURL(output, IntPtr.Zero, writerAttrs, out writer);
                if (hr < 0) throw new Exception("Cannot write the output file (0x" + hr.ToString("X8") + ")");

                int targetBitrate = srcBitrate > 0 ? (int)(srcBitrate * (percent / 100.0)) : (int)(3000000 * (percent / 100.0));
                if (targetBitrate < 200000) targetBitrate = 200000;

                IntPtr outVideo;
                Mf.MFCreateMediaType(out outVideo);
                Mf.SetGuid(outVideo, ref Mf.MF_MT_MAJOR_TYPE, ref Mf.MFMediaType_Video);
                Mf.SetGuid(outVideo, ref Mf.MF_MT_SUBTYPE, ref Mf.MFVideoFormat_H264);
                Mf.SetU64(outVideo, ref Mf.MF_MT_FRAME_SIZE, ((long)tw << 32) | (uint)th);
                Mf.SetU64(outVideo, ref Mf.MF_MT_FRAME_RATE, ((long)num << 32) | (uint)den);
                Mf.SetU32(outVideo, ref Mf.MF_MT_AVG_BITRATE, targetBitrate);
                Mf.SetU32(outVideo, ref Mf.MF_MT_INTERLACE_MODE, 2);
                hr = Mf.AddStream(writer, outVideo, out int vIndex);
                if (hr < 0) throw new Exception("No H.264 encoder here (0x" + hr.ToString("X8") + ")");
                hr = Mf.SetInputMediaType(writer, vIndex, inVideo, IntPtr.Zero);
                if (hr < 0) throw new Exception("The encoder rejected the frame size (0x" + hr.ToString("X8") + ")");

                int aIndex = -1;
                hr = withAudio ? Mf.SetStreamSelection(reader, Mf.FIRST_AUDIO_STREAM, 1) : -1;
                if (hr >= 0 && Mf.GetNativeMediaType(reader, Mf.FIRST_AUDIO_STREAM, 0, out IntPtr nativeAudio) >= 0)
                {
                    if (Mf.SetCurrentMediaType(reader, Mf.FIRST_AUDIO_STREAM, nativeAudio) >= 0)
                    {
                        if (Mf.AddStream(writer, nativeAudio, out int ai) >= 0)
                        {
                            if (Mf.SetInputMediaType(writer, ai, nativeAudio, IntPtr.Zero) >= 0) aIndex = ai;
                        }
                    }
                }

                hr = Mf.BeginWriting(writer);
                if (hr < 0) throw new Exception("Cannot start writing (0x" + hr.ToString("X8") + ")");

                WriteAll(Mf.FIRST_VIDEO_STREAM, reader, writer, vIndex);
                if (aIndex >= 0) WriteAll(Mf.FIRST_AUDIO_STREAM, reader, writer, aIndex);

                hr = Mf.FinalizeWriter(writer);
                if (hr < 0) throw new Exception("Cannot finish the file (0x" + hr.ToString("X8") + ")");
                return new FileInfo(output).Length;
            }
            finally
            {
                Mf.Release(writer);
                Mf.Release(reader);
                Mf.Release(attrs);
                Mf.MFShutdown();
            }
        }
    }
}
