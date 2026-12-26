using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.InteropServices;

namespace VideoGif
{
    internal static unsafe class MF
    {
        public static Guid MF_MT_MAJOR_TYPE = new Guid("48eba18e-f8c9-4687-bf11-0a74c9f96a8f");
        public static Guid MF_MT_SUBTYPE = new Guid("f7e34c9a-42e8-4714-b74b-cb29d72c35e5");
        public static Guid MF_MT_FRAME_SIZE = new Guid("1652c33d-d6b2-4012-b834-72030849a37d");
        public static Guid MFMediaType_Video = new Guid("73646976-0000-0010-8000-00AA00389B71");
        public static Guid MFVideoFormat_RGB32 = new Guid("00000016-0000-0010-8000-00AA00389B71");
        public static Guid MF_SOURCE_READER_ENABLE_VIDEO_PROCESSING = new Guid("fb394f3d-ccf1-42ee-bbb3-f9b845d5681d");

        public const int FIRST_VIDEO_STREAM = unchecked((int)0xFFFFFFFC);
        public const int ENDOFSTREAM = 0x2;
        public const int MF_VERSION = 0x00020070;

        [DllImport("mfplat.dll", ExactSpelling = true)] public static extern int MFStartup(int version, int dwFlags);
        [DllImport("mfplat.dll", ExactSpelling = true)] public static extern int MFShutdown();
        [DllImport("mfplat.dll", ExactSpelling = true)] public static extern int MFCreateAttributes(out IntPtr ppMFAttributes, int cInitialSize);
        [DllImport("mfplat.dll", ExactSpelling = true)] public static extern int MFCreateMediaType(out IntPtr ppMFType);
        [DllImport("mfreadwrite.dll", CharSet = CharSet.Unicode)]
        public static extern int MFCreateSourceReaderFromURL(string pwszURL, IntPtr pAttributes, out IntPtr ppSourceReader);

        static IntPtr Slot(IntPtr o, int i) => ((IntPtr*)(*(IntPtr*)o))[i];

        public static int SetU32(IntPtr o, ref Guid key, int v)
        {
            var f = (delegate* unmanaged<IntPtr, Guid*, int, int>)Slot(o, 21);
            fixed (Guid* k = &key) return f(o, k, v);
        }

        public static int SetGuid(IntPtr o, ref Guid key, ref Guid v)
        {
            var f = (delegate* unmanaged<IntPtr, Guid*, Guid*, int>)Slot(o, 24);
            fixed (Guid* k = &key) fixed (Guid* vv = &v) return f(o, k, vv);
        }

        public static int GetU64(IntPtr o, ref Guid key, out long v)
        {
            var f = (delegate* unmanaged<IntPtr, Guid*, long*, int>)Slot(o, 8);
            fixed (Guid* k = &key) fixed (long* pv = &v) return f(o, k, pv);
        }

        public static int SetStreamSelection(IntPtr r, int stream, int sel)
        {
            var f = (delegate* unmanaged<IntPtr, int, int, int>)Slot(r, 4);
            return f(r, stream, sel);
        }

        public static int GetCurrentMediaType(IntPtr r, int stream, out IntPtr type)
        {
            var f = (delegate* unmanaged<IntPtr, int, IntPtr*, int>)Slot(r, 6);
            fixed (IntPtr* p = &type) return f(r, stream, p);
        }

        public static int SetCurrentMediaType(IntPtr r, int stream, IntPtr type)
        {
            var f = (delegate* unmanaged<IntPtr, int, IntPtr, IntPtr, int>)Slot(r, 7);
            return f(r, stream, IntPtr.Zero, type);
        }

        public static int ReadSample(IntPtr r, int stream, out int actual, out int flags, out long ts, out IntPtr sample)
        {
            var f = (delegate* unmanaged<IntPtr, int, int, int*, int*, long*, IntPtr*, int>)Slot(r, 9);
            fixed (int* pa = &actual) fixed (int* pf = &flags) fixed (long* pt = &ts) fixed (IntPtr* ps = &sample)
                return f(r, stream, 0, pa, pf, pt, ps);
        }

        public static int ConvertToContiguousBuffer(IntPtr sample, out IntPtr buf)
        {
            var f = (delegate* unmanaged<IntPtr, IntPtr*, int>)Slot(sample, 41);
            fixed (IntPtr* p = &buf) return f(sample, p);
        }

        public static int Lock(IntPtr buf, out IntPtr data, out int max, out int cur)
        {
            var f = (delegate* unmanaged<IntPtr, IntPtr*, int*, int*, int>)Slot(buf, 3);
            fixed (IntPtr* pd = &data) fixed (int* pm = &max) fixed (int* pc = &cur) return f(buf, pd, pm, pc);
        }

        public static int Unlock(IntPtr buf)
        {
            var f = (delegate* unmanaged<IntPtr, int>)Slot(buf, 4);
            return f(buf);
        }

        public static void Release(IntPtr o)
        {
            if (o == IntPtr.Zero) return;
            var f = (delegate* unmanaged<IntPtr, uint>)Slot(o, 2);
            f(o);
        }
    }

    internal sealed class Frame
    {
        public double Time;
        public byte[] Pixels = Array.Empty<byte>();
        public int Width;
        public int Height;
    }

    internal static class Decoder
    {
        public static List<Frame> ReadFrames(string path, double startSec, double endSec, int maxFrames, out int srcWidth, out int srcHeight)
        {
            srcWidth = 0; srcHeight = 0;
            var frames = new List<Frame>();
            int hr = MF.MFStartup(MF.MF_VERSION, 0);
            if (hr < 0) throw new Exception("MFStartup failed 0x" + hr.ToString("X8"));
            IntPtr attrs = IntPtr.Zero, reader = IntPtr.Zero, mt = IntPtr.Zero;
            try
            {
                MF.MFCreateAttributes(out attrs, 2);
                MF.SetU32(attrs, ref MF.MF_SOURCE_READER_ENABLE_VIDEO_PROCESSING, 1);
                hr = MF.MFCreateSourceReaderFromURL(path, attrs, out reader);
                if (hr < 0) throw new Exception("Cannot open the video (0x" + hr.ToString("X8") + ")");
                hr = MF.SetStreamSelection(reader, MF.FIRST_VIDEO_STREAM, 1);
                if (hr < 0) throw new Exception("No video stream (0x" + hr.ToString("X8") + ")");
                MF.MFCreateMediaType(out mt);
                MF.SetGuid(mt, ref MF.MF_MT_MAJOR_TYPE, ref MF.MFMediaType_Video);
                MF.SetGuid(mt, ref MF.MF_MT_SUBTYPE, ref MF.MFVideoFormat_RGB32);
                hr = MF.SetCurrentMediaType(reader, MF.FIRST_VIDEO_STREAM, mt);
                if (hr < 0) throw new Exception("This video cannot be decoded to RGB (0x" + hr.ToString("X8") + ")");
                hr = MF.GetCurrentMediaType(reader, MF.FIRST_VIDEO_STREAM, out IntPtr cur);
                if (hr < 0) throw new Exception("No output type (0x" + hr.ToString("X8") + ")");
                MF.GetU64(cur, ref MF.MF_MT_FRAME_SIZE, out long packed);
                srcWidth = (int)(packed >> 32);
                srcHeight = (int)(packed & 0xFFFFFFFF);
                if (srcWidth <= 0 || srcHeight <= 0) throw new Exception("Unknown frame size");
                long endHns = endSec > 0 ? (long)(endSec * 10000000.0) : long.MaxValue;
                long startHns = (long)(startSec * 10000000.0);
                while (frames.Count < maxFrames)
                {
                    hr = MF.ReadSample(reader, MF.FIRST_VIDEO_STREAM, out int actual, out int flags, out long ts, out IntPtr sample);
                    if (hr < 0) throw new Exception("Read failed 0x" + hr.ToString("X8"));
                    if ((flags & MF.ENDOFSTREAM) != 0) break;
                    if (sample == IntPtr.Zero) continue;
                    if (ts > endHns) { MF.Release(sample); break; }
                    if (ts < startHns) { MF.Release(sample); continue; }
                    MF.ConvertToContiguousBuffer(sample, out IntPtr buf);
                    MF.Lock(buf, out IntPtr data, out int maxLen, out int curLen);
                    var bytes = new byte[curLen];
                    Marshal.Copy(data, bytes, 0, curLen);
                    MF.Unlock(buf);
                    MF.Release(buf);
                    MF.Release(sample);
                    frames.Add(new Frame { Time = ts / 10000000.0, Pixels = bytes, Width = srcWidth, Height = srcHeight });
                }
                if (frames.Count == 0) throw new Exception("No frames in that range");
                return frames;
            }
            finally
            {
                MF.Release(reader);
                MF.Release(attrs);
                MF.MFShutdown();
            }
        }
    }

    internal static class Scaler
    {
        public static byte[] ToWidth(Frame f, int targetWidth, out int outW, out int outH)
        {
            int stride = f.Width * 4;
            int srcH = f.Pixels.Length / stride;
            outW = targetWidth;
            outH = (int)Math.Round(srcH * (double)targetWidth / f.Width);
            if ((outH & 1) == 1) outH++;
            var dst = new byte[outW * outH * 3];
            for (int y = 0; y < outH; y++)
            {
                int sy0 = y * srcH / outH;
                int sy1 = Math.Max(sy0 + 1, (y + 1) * srcH / outH);
                for (int x = 0; x < outW; x++)
                {
                    int sx0 = x * f.Width / outW;
                    int sx1 = Math.Max(sx0 + 1, (x + 1) * f.Width / outW);
                    int r = 0, g = 0, b = 0, n = 0;
                    for (int sy = sy0; sy < sy1; sy++)
                    {
                        int row = sy * stride;
                        for (int sx = sx0; sx < sx1; sx++)
                        {
                            int o = row + sx * 4;
                            b += f.Pixels[o]; g += f.Pixels[o + 1]; r += f.Pixels[o + 2]; n++;
                        }
                    }
                    int di = (y * outW + x) * 3;
                    dst[di] = (byte)(r / n); dst[di + 1] = (byte)(g / n); dst[di + 2] = (byte)(b / n);
                }
            }
            return dst;
        }
    }

    internal static class Palette
    {
        public static byte[] Build()
        {
            var p = new byte[768];
            int i = 0;
            int[] levels = { 0, 51, 102, 153, 204, 255 };
            for (int r = 0; r < 6; r++)
                for (int g = 0; g < 6; g++)
                    for (int b = 0; b < 6; b++)
                    {
                        p[i++] = (byte)levels[r]; p[i++] = (byte)levels[g]; p[i++] = (byte)levels[b];
                    }
            while (i < 768) { p[i] = (byte)((i / 3 - 216) * 255 / 40); p[i + 1] = p[i]; p[i + 2] = p[i]; i += 3; }
            return p;
        }

        public static byte Quantize(byte r, byte g, byte b)
        {
            int ri = r < 26 ? 0 : r < 77 ? 1 : r < 128 ? 2 : r < 179 ? 3 : r < 230 ? 4 : 5;
            int gi = g < 26 ? 0 : g < 77 ? 1 : g < 128 ? 2 : g < 179 ? 3 : g < 230 ? 4 : 5;
            int bi = b < 26 ? 0 : b < 77 ? 1 : b < 128 ? 2 : b < 179 ? 3 : b < 230 ? 4 : 5;
            return (byte)(ri * 36 + gi * 6 + bi);
        }
    }

    internal static class GifWriter
    {
        public static long Write(string path, List<byte[]> frames, int w, int h, int delayCs, byte[] palette)
        {
            using var fs = new FileStream(path, FileMode.Create, FileAccess.Write);
            void W(byte b) => fs.WriteByte(b);
            void Ws(string s) { foreach (char c in s) fs.WriteByte((byte)c); }
            void W16(int v) { fs.WriteByte((byte)(v & 0xFF)); fs.WriteByte((byte)((v >> 8) & 0xFF)); }
            Ws("GIF89a");
            W16(w); W16(h); W(0xF7); W(0); W(0);
            fs.Write(palette, 0, 768);
            W(0x21); W(0xFF); W(0x0B); Ws("NETSCAPE2.0"); W(0x03); W(0x01); W16(0); W(0);
            foreach (var rgb in frames)
            {
                var idx = new byte[w * h];
                for (int i = 0, j = 0; i < idx.Length; i++, j += 3) idx[i] = Palette.Quantize(rgb[j], rgb[j + 1], rgb[j + 2]);
                W(0x21); W(0xF9); W(0x04); W(0x04); W16(delayCs); W(0); W(0);
                W(0x2C); W16(0); W16(0); W16(w); W16(h); W(0);
                WriteLzw(fs, idx, 8);
            }
            W(0x3B);
            fs.Flush();
            return fs.Length;
        }

        static void WriteLzw(Stream fs, byte[] data, int minCodeSize)
        {
            fs.WriteByte((byte)minCodeSize);
            int clear = 1 << minCodeSize;
            int eoi = clear + 1;
            int next = eoi + 1;
            int codeSize = minCodeSize + 1;
            var dict = new Dictionary<int, int>();
            var buf = new List<byte>();
            int cur = 0;
            int shift = 0;
            void Flush()
            {
                if (buf.Count > 0) { fs.WriteByte((byte)buf.Count); fs.Write(buf.ToArray(), 0, buf.Count); buf.Clear(); }
            }
            void Emit(int code)
            {
                cur |= code << shift;
                shift += codeSize;
                while (shift >= 8) { buf.Add((byte)(cur & 0xFF)); cur >>= 8; shift -= 8; if (buf.Count == 255) Flush(); }
            }
            Emit(clear);
            int prefix = data[0];
            for (int i = 1; i < data.Length; i++)
            {
                int k = data[i];
                int key = (prefix << 8) | k;
                if (dict.TryGetValue(key, out int code)) { prefix = code; continue; }
                Emit(prefix);
                dict[key] = next++;
                if (next > (1 << codeSize) && codeSize < 12) codeSize++;
                if (next >= 4096)
                {
                    Emit(clear);
                    dict.Clear(); next = eoi + 1; codeSize = minCodeSize + 1;
                }
                prefix = k;
            }
            Emit(prefix);
            Emit(eoi);
            if (shift > 0) { buf.Add((byte)(cur & 0xFF)); }
            Flush();
            fs.WriteByte(0);
        }
    }

    internal static class Program
    {
        [DllImport("kernel32.dll")] static extern bool AttachConsole(int pid);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int MessageBox(IntPtr h, string text, string caption, int type);

        [STAThread]
        static int Main(string[] args)
        {
            if (args.Length > 0 && args[0].StartsWith("--")) AttachConsole(-1);
            try
            {
                if (args.Length >= 2 && args[0] == "--selftest")
                {
                    string video = args[1];
                    string outp = Path.Combine(Path.GetDirectoryName(Path.GetFullPath(video)) ?? ".", "selftest.gif");
                    long n = Run(video, 0, 2, 320, 10, outp);
                    Console.WriteLine("selftest gif bytes: " + n);
                    return n > 1000 ? 0 : 2;
                }
                if (args.Length >= 2 && args[0] == "--convert")
                {
                    string video = args[1];
                    double start = args.Length > 2 ? ParseTime(args[2]) : 0;
                    double end = args.Length > 3 && args[3].Length > 0 ? ParseTime(args[3]) : 0;
                    int width = args.Length > 4 ? int.Parse(args[4]) : 480;
                    int fps = args.Length > 5 ? int.Parse(args[5]) : 12;
                    string outp = args.Length > 6 ? args[6] : Path.ChangeExtension(video, ".gif");
                    long n = Run(video, start, end, width, fps, outp);
                    Console.WriteLine("gif bytes: " + n);
                    return 0;
                }
                Gui.Run();
                return 0;
            }
            catch (Exception ex)
            {
                try { File.WriteAllText(Path.Combine(Directory.GetCurrentDirectory(), "videogif-error.txt"), ex.ToString()); } catch { }
                if (args.Length > 0 && args[0].StartsWith("--")) Console.Error.WriteLine(ex.Message);
                else MessageBox(IntPtr.Zero, ex.Message, "VideoGif", 0x10);
                return 1;
            }
        }

        internal static double ParseTime(string s)
        {
            var parts = s.Split(':');
            double v = 0;
            foreach (var p in parts) v = v * 60 + double.Parse(p);
            return v;
        }

        internal static long Run(string video, double start, double end, int width, int fps, string outp)
        {
            if (fps < 2) fps = 2;
            if (fps > 30) fps = 30;
            var frames = Decoder.ReadFrames(video, start, end > 0 ? end : start + 30, 900, out int sw, out int sh);
            var picked = new List<byte[]>();
            int w = 0, h = 0;
            double step = 1.0 / fps;
            double next = frames[0].Time;
            foreach (var f in frames)
            {
                if (f.Time + 1e-6 < next) continue;
                var rgb = Scaler.ToWidth(f, width, out w, out h);
                picked.Add(rgb);
                next += step;
            }
            if (picked.Count == 0) throw new Exception("No frames picked");
            int delay = Math.Max(2, (int)Math.Round(100.0 / fps));
            return GifWriter.Write(outp, picked, w, h, delay, Palette.Build());
        }
    }
}
