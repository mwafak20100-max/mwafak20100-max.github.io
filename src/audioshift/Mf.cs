using System;
using System.Runtime.InteropServices;

namespace AudioShift
{
    internal static unsafe class Mf
    {
        public static Guid MF_MT_MAJOR_TYPE = new Guid("48eba18e-f8c9-4687-bf11-0a74c9f96a8f");
        public static Guid MF_MT_SUBTYPE = new Guid("f7e34c9a-42e8-4714-b74b-cb29d72c35e5");
        public static Guid MF_MT_FRAME_SIZE = new Guid("1652c33d-d6b2-4012-b834-72030849a37d");
        public static Guid MF_MT_FRAME_RATE = new Guid("c459a2e8-3d2c-4e44-b132-fee5156c7bb0");
        public static Guid MF_MT_AVG_BITRATE = new Guid("20332624-fb0d-4d9e-bd0d-cbf6786c102e");
        public static Guid MF_MT_INTERLACE_MODE = new Guid("e2724bb8-e676-4806-b4b2-a8d6efb44ccd");
        public static Guid MF_MT_AUDIO_NUM_CHANNELS = new Guid("37e48bf5-645e-4c5b-89de-ada9e29b696a");
        public static Guid MF_MT_AUDIO_SAMPLES_PER_SECOND = new Guid("5faeeae7-0290-4c31-9e8a-c534f68d9dba");

        public static Guid MF_MT_AUDIO_AVG_BYTES_PER_SECOND = new Guid("1aab75c8-cfef-451c-ab95-ac034b8e1731");
        public static Guid MF_MT_AUDIO_BLOCK_ALIGNMENT = new Guid("322de230-9eeb-43bd-ab7a-ff412251541d");
        public static Guid MF_MT_AUDIO_BITS_PER_SAMPLE = new Guid("f2deb57f-40fa-4764-aa33-ed4f2d1ff669");
        public static Guid MFAudioFormat_PCM = new Guid("00000001-0000-0010-8000-00AA00389b71");
        public static Guid MFAudioFormat_MP3 = new Guid("00000055-0000-0010-8000-00AA00389b71");
        public static Guid MFTranscodeContainerType_MP3 = new Guid("e438b912-83f1-4de6-9e3a-9ffbc6dd24d1");
        public static Guid MFTranscodeContainerType_WAVE = new Guid("64c3453c-0f26-4741-be63-87bdf8bb935b");
        public static Guid MFMediaType_Video = new Guid("73646976-0000-0010-8000-00AA00389B71");
        public static Guid MFMediaType_Audio = new Guid("73647561-0000-0010-8000-00AA00389B71");
        public static Guid MFVideoFormat_NV12 = new Guid("3231564e-0000-0010-8000-00AA00389b71");
        public static Guid MFVideoFormat_H264 = new Guid("34363248-0000-0010-8000-00AA00389b71");
        public static Guid MF_TRANSCODE_CONTAINERTYPE = new Guid("150ff23f-4abc-478b-ac4f-e1916fba1cca");
        public static Guid MFTranscodeContainerType_MPEG4 = new Guid("dc6cd05d-b9d0-40ef-bd35-fa622c1ab28a");
        public static Guid MF_SOURCE_READER_ENABLE_VIDEO_PROCESSING = new Guid("fb394f3d-ccf1-42ee-bbb3-f9b845d5681d");

        public const int FIRST_VIDEO_STREAM = unchecked((int)0xFFFFFFFC);
        public const int FIRST_AUDIO_STREAM = unchecked((int)0xFFFFFFFD);
        public const int ANY_STREAM = unchecked((int)0xFFFFFFFE);
        public const int ENDOFSTREAM = 0x2;
        public const int MF_VERSION = 0x00020070;

        [DllImport("mfplat.dll", ExactSpelling = true)] public static extern int MFStartup(int version, int dwFlags);
        [DllImport("mfplat.dll", ExactSpelling = true)] public static extern int MFShutdown();
        [DllImport("mfplat.dll", ExactSpelling = true)] public static extern int MFCreateAttributes(out IntPtr ppMFAttributes, int cInitialSize);
        [DllImport("mfplat.dll", ExactSpelling = true)] public static extern int MFCreateMediaType(out IntPtr ppMFType);
        [DllImport("mfplat.dll", ExactSpelling = true)] public static extern int MFCreateSample(out IntPtr ppIMFSample);
        [DllImport("mfplat.dll", ExactSpelling = true)] public static extern int MFCreateMemoryBuffer(int cbMaxLength, out IntPtr ppBuffer);
        [DllImport("mfreadwrite.dll", CharSet = CharSet.Unicode)]
        public static extern int MFCreateSourceReaderFromURL(string pwszURL, IntPtr pAttributes, out IntPtr ppSourceReader);
        [DllImport("mfreadwrite.dll", CharSet = CharSet.Unicode)]
        public static extern int MFCreateSinkWriterFromURL(string pwszOutputURL, IntPtr pByteStream, IntPtr pAttributes, out IntPtr ppSinkWriter);

        static IntPtr Slot(IntPtr o, int i) => ((IntPtr*)(*(IntPtr*)o))[i];

        public static int SetU32(IntPtr o, ref Guid key, int v)
        {
            var f = (delegate* unmanaged<IntPtr, Guid*, int, int>)Slot(o, 21);
            fixed (Guid* k = &key) return f(o, k, v);
        }

        public static int SetU64(IntPtr o, ref Guid key, long v)
        {
            var f = (delegate* unmanaged<IntPtr, Guid*, long, int>)Slot(o, 22);
            fixed (Guid* k = &key) return f(o, k, v);
        }

        public static int SetGuid(IntPtr o, ref Guid key, ref Guid v)
        {
            var f = (delegate* unmanaged<IntPtr, Guid*, Guid*, int>)Slot(o, 24);
            fixed (Guid* k = &key) fixed (Guid* vv = &v) return f(o, k, vv);
        }

        public static int GetU32(IntPtr o, ref Guid key, out int v)
        {
            var f = (delegate* unmanaged<IntPtr, Guid*, int*, int>)Slot(o, 7);
            fixed (Guid* k = &key) fixed (int* pv = &v) return f(o, k, pv);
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

        public static int GetNativeMediaType(IntPtr r, int stream, int index, out IntPtr type)
        {
            var f = (delegate* unmanaged<IntPtr, int, int, IntPtr*, int>)Slot(r, 5);
            fixed (IntPtr* p = &type) return f(r, stream, index, p);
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

        public static int AddStream(IntPtr w, IntPtr outType, out int index)
        {
            var f = (delegate* unmanaged<IntPtr, IntPtr, int*, int>)Slot(w, 3);
            fixed (int* pi = &index) return f(w, outType, pi);
        }

        public static int SetInputMediaType(IntPtr w, int index, IntPtr inType, IntPtr encodingParams)
        {
            var f = (delegate* unmanaged<IntPtr, int, IntPtr, IntPtr, int>)Slot(w, 4);
            return f(w, index, inType, encodingParams);
        }

        public static int BeginWriting(IntPtr w) { var f = (delegate* unmanaged<IntPtr, int>)Slot(w, 5); return f(w); }
        public static int WriteSample(IntPtr w, int index, IntPtr sample) { var f = (delegate* unmanaged<IntPtr, int, IntPtr, int>)Slot(w, 6); return f(w, index, sample); }
        public static int FinalizeWriter(IntPtr w) { var f = (delegate* unmanaged<IntPtr, int>)Slot(w, 11); return f(w); }

        public static int GetSampleTime(IntPtr s, out long t) { var f = (delegate* unmanaged<IntPtr, long*, int>)Slot(s, 35); fixed (long* p = &t) return f(s, p); }
        public static int SetSampleTime(IntPtr s, long t) { var f = (delegate* unmanaged<IntPtr, long, int>)Slot(s, 36); return f(s, t); }
        public static int GetSampleDuration(IntPtr s, out long d) { var f = (delegate* unmanaged<IntPtr, long*, int>)Slot(s, 37); fixed (long* p = &d) return f(s, p); }
        public static int SetSampleDuration(IntPtr s, long d) { var f = (delegate* unmanaged<IntPtr, long, int>)Slot(s, 38); return f(s, d); }
        public static int AddBuffer(IntPtr s, IntPtr buf) { var f = (delegate* unmanaged<IntPtr, IntPtr, int>)Slot(s, 42); return f(s, buf); }
        public static int ConvertToContiguousBuffer(IntPtr s, out IntPtr buf) { var f = (delegate* unmanaged<IntPtr, IntPtr*, int>)Slot(s, 41); fixed (IntPtr* p = &buf) return f(s, p); }

        public static int Lock(IntPtr buf, out IntPtr data, out int max, out int cur)
        {
            var f = (delegate* unmanaged<IntPtr, IntPtr*, int*, int*, int>)Slot(buf, 3);
            fixed (IntPtr* pd = &data) fixed (int* pm = &max) fixed (int* pc = &cur) return f(buf, pd, pm, pc);
        }

        public static int Unlock(IntPtr buf) { var f = (delegate* unmanaged<IntPtr, int>)Slot(buf, 4); return f(buf); }
        public static int GetCurrentLength(IntPtr buf, out int n) { var f = (delegate* unmanaged<IntPtr, int*, int>)Slot(buf, 5); fixed (int* p = &n) return f(buf, p); }
        public static int SetCurrentLength(IntPtr buf, int n) { var f = (delegate* unmanaged<IntPtr, int, int>)Slot(buf, 6); return f(buf, n); }

        public static void Release(IntPtr o)
        {
            if (o == IntPtr.Zero) return;
            var f = (delegate* unmanaged<IntPtr, uint>)Slot(o, 2);
            f(o);
        }
    }
}
