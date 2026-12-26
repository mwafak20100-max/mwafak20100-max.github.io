using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading.Tasks;

namespace VideoGif
{
    internal static class Gui
    {
        const int ID_OPEN = 101, ID_CONVERT = 102;
        const int ID_START = 110, ID_END = 111, ID_WIDTH = 112, ID_FPS = 113, ID_STATUS = 120;

        static IntPtr _hwnd, _hStart, _hEnd, _hWidth, _hFps, _hStatus;
        static string _file = "";
        static Native.WndProc? _keep;

        public static void Run()
        {
            var inst = Native.GetModuleHandle(null);
            _keep = new Native.WndProc(WndProc);
            var wc = new Native.WNDCLASSEX
            {
                cbSize = Marshal.SizeOf<Native.WNDCLASSEX>(),
                lpfnWndProc = Marshal.GetFunctionPointerForDelegate(_keep),
                hInstance = inst,
                hCursor = Native.LoadCursor(IntPtr.Zero, (IntPtr)32512),
                hbrBackground = (IntPtr)(Native.COLOR_WINDOW + 1),
                lpszClassName = "VideoGifWindow"
            };
            Native.RegisterClassEx(ref wc);
            _hwnd = Native.CreateWindowEx(0, "VideoGifWindow", "VideoGif - a video clip into a GIF",
                0x00CF0000, 140, 140, 620, 320, IntPtr.Zero, IntPtr.Zero, inst, IntPtr.Zero);
            Native.ShowWindow(_hwnd, 5);
            Native.UpdateWindow(_hwnd);
            while (Native.GetMessage(out var msg, IntPtr.Zero, 0, 0) > 0)
            {
                Native.TranslateMessage(ref msg);
                Native.DispatchMessage(ref msg);
            }
        }

        static void Label(string text, int x, int y, int w)
        {
            var h = Native.CreateWindowEx(0, "STATIC", text, 0x50000000, x, y, w, 20, _hwnd, IntPtr.Zero, Native.GetModuleHandle(null), IntPtr.Zero);
            Native.SendMessage(h, 0x0030, (IntPtr)Native.GetStockObject(17), IntPtr.Zero);
        }

        static IntPtr Edit(int id, string text, int x, int y, int w)
        {
            var h = Native.CreateWindowEx(0x00000200, "EDIT", text, 0x50000000 | 0x0004 | 0x0080,
                x, y, w, 26, _hwnd, (IntPtr)id, Native.GetModuleHandle(null), IntPtr.Zero);
            Native.SendMessage(h, 0x0030, (IntPtr)Native.GetStockObject(17), IntPtr.Zero);
            return h;
        }

        static void Button(string text, int id, int x, int y, int w, int hgt)
        {
            var b = Native.CreateWindowEx(0, "BUTTON", text, 0x50000000, x, y, w, hgt, _hwnd, (IntPtr)id, Native.GetModuleHandle(null), IntPtr.Zero);
            Native.SendMessage(b, 0x0030, (IntPtr)Native.GetStockObject(17), IntPtr.Zero);
        }

        static string Text(IntPtr h)
        {
            var buf = new char[512];
            int n = Native.GetWindowTextW(h, buf, buf.Length);
            return new string(buf, 0, n).Trim();
        }

        static void SetStatus(string s) => Native.SetWindowTextW(_hStatus, s);

        static IntPtr WndProc(IntPtr h, uint msg, IntPtr wp, IntPtr lp)
        {
            if (msg == 0x0001)
            {
                _hwnd = h;
                Label("VideoGif turns one clip into a GIF. Pick the part you want, the width and the frame rate.", 16, 12, 580);
                Button("Add a video...", ID_OPEN, 16, 46, 150, 32);
                Label("Start", 16, 96, 60);
                _hStart = Edit(ID_START, "0:00", 80, 92, 90);
                Label("End", 190, 96, 40);
                _hEnd = Edit(ID_END, "", 235, 92, 90);
                Label("Width", 345, 96, 50);
                _hWidth = Edit(ID_WIDTH, "480", 400, 92, 60);
                Label("fps", 470, 96, 30);
                _hFps = Edit(ID_FPS, "12", 505, 92, 50);
                Button("Convert to GIF", ID_CONVERT, 16, 136, 170, 34);
                _hStatus = Native.CreateWindowEx(0, "STATIC", "No video chosen yet.", 0x50000000, 16, 190, 580, 60, _hwnd, (IntPtr)ID_STATUS, Native.GetModuleHandle(null), IntPtr.Zero);
                Native.SendMessage(_hStatus, 0x0030, (IntPtr)Native.GetStockObject(17), IntPtr.Zero);
                return IntPtr.Zero;
            }
            if (msg == 0x0111)
            {
                int id = wp.ToInt32() & 0xFFFF;
                if (id == ID_OPEN) PickFile();
                else if (id == ID_CONVERT) Convert();
                return IntPtr.Zero;
            }
            if (msg == 0x0002) { Native.PostQuitMessage(0); return IntPtr.Zero; }
            return Native.DefWindowProc(h, msg, wp, lp);
        }

        static void PickFile()
        {
            var ofn = new Native.OPENFILENAME();
            var buf = new char[1024];
            ofn.lStructSize = Marshal.SizeOf<Native.OPENFILENAME>();
            ofn.hwndOwner = _hwnd;
            ofn.lpstrFilter = "Video files\0*.mp4;*.m4v;*.mov;*.avi;*.wmv\0All files\0*.*\0";
            ofn.lpstrFile = new string(buf);
            ofn.nMaxFile = buf.Length;
            ofn.lpstrTitle = "Choose a video";
            ofn.Flags = 0x00001000 | 0x00000800 | 0x00080000;
            if (!Native.GetOpenFileName(ref ofn)) return;
            _file = (ofn.lpstrFile ?? "").TrimEnd('\0');
            if (_file.Length == 0) return;
            SetStatus(Path.GetFileName(_file) + "  |  " + Math.Round(new FileInfo(_file).Length / 1048576.0, 2) + " MB");
        }

        static void Convert()
        {
            if (_file.Length == 0) { SetStatus("Choose a video first."); return; }
            int width = int.TryParse(Text(_hWidth), out var w) ? w : 480;
            int fps = int.TryParse(Text(_hFps), out var f) ? f : 12;
            string start = Text(_hStart), end = Text(_hEnd);
            string file = _file;
            SetStatus("Working...");
            Task.Run(() =>
            {
                try
                {
                    double s = Program.ParseTime(start.Length > 0 ? start : "0");
                    double e = end.Length > 0 ? Program.ParseTime(end) : 0;
                    string outp = Path.ChangeExtension(file, ".gif");
                    long n = Program.Run(file, s, e, width, fps, outp);
                    string line = Path.GetFileName(outp) + "  |  " + Math.Round(n / 1048576.0, 2) + " MB";
                    Native.SetWindowTextW(_hStatus, line);
                }
                catch (Exception ex)
                {
                    Native.SetWindowTextW(_hStatus, "Could not convert: " + ex.Message);
                }
            });
        }
    }

    internal static class Native
    {
        public const int COLOR_WINDOW = 5;

        public delegate IntPtr WndProc(IntPtr hWnd, uint msg, IntPtr wParam, IntPtr lParam);

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        public struct WNDCLASSEX
        {
            public int cbSize;
            public int style;
            public IntPtr lpfnWndProc;
            public int cbClsExtra;
            public int cbWndExtra;
            public IntPtr hInstance;
            public IntPtr hIcon;
            public IntPtr hCursor;
            public IntPtr hbrBackground;
            public string? lpszMenuName;
            public string lpszClassName;
            public IntPtr hIconSm;
        }

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        public struct OPENFILENAME
        {
            public int lStructSize;
            public IntPtr hwndOwner;
            public IntPtr hInstance;
            public string? lpstrFilter;
            public string? lpstrCustomFilter;
            public int nMaxCustFilter;
            public int nFilterIndex;
            public string? lpstrFile;
            public int nMaxFile;
            public string? lpstrFileTitle;
            public int nMaxFileTitle;
            public string? lpstrInitialDir;
            public string? lpstrTitle;
            public int Flags;
            public short nFileOffset;
            public short nFileExtension;
            public string? lpstrDefExt;
            public IntPtr lCustData;
            public IntPtr lpfnHook;
            public string? lpTemplateName;
            public IntPtr pvReserved;
            public int dwReserved;
            public int FlagsEx;
        }

        [StructLayout(LayoutKind.Sequential)]
        public struct MSG
        {
            public IntPtr hwnd;
            public uint message;
            public IntPtr wParam;
            public IntPtr lParam;
            public uint time;
            public int ptX;
            public int ptY;
        }

        [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true, ExactSpelling = true, EntryPoint = "RegisterClassExW")]
        public static extern ushort RegisterClassEx(ref WNDCLASSEX wc);
        [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true, ExactSpelling = true, EntryPoint = "CreateWindowExW")]
        public static extern IntPtr CreateWindowEx(int exStyle, string className, string windowName, int style,
            int x, int y, int w, int h, IntPtr parent, IntPtr menu, IntPtr instance, IntPtr param);
        [DllImport("user32.dll", ExactSpelling = true, EntryPoint = "DefWindowProcW")] public static extern IntPtr DefWindowProc(IntPtr hWnd, uint msg, IntPtr wParam, IntPtr lParam);
        [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int cmd);
        [DllImport("user32.dll")] public static extern bool UpdateWindow(IntPtr hWnd);
        [DllImport("user32.dll")] public static extern int GetMessage(out MSG msg, IntPtr hWnd, uint min, uint max);
        [DllImport("user32.dll")] public static extern bool TranslateMessage(ref MSG msg);
        [DllImport("user32.dll")] public static extern IntPtr DispatchMessage(ref MSG msg);
        [DllImport("user32.dll")] public static extern void PostQuitMessage(int code);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr SendMessage(IntPtr hWnd, uint msg, IntPtr wParam, IntPtr lParam);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern bool SetWindowTextW(IntPtr hWnd, string text);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowTextW(IntPtr hWnd, char[] text, int max);
        [DllImport("gdi32.dll")] public static extern IntPtr GetStockObject(int index);
        [DllImport("user32.dll", ExactSpelling = true, EntryPoint = "LoadCursorW")] public static extern IntPtr LoadCursor(IntPtr instance, IntPtr cursor);
        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, ExactSpelling = true, EntryPoint = "GetModuleHandleW")] public static extern IntPtr GetModuleHandle(string? name);
        [DllImport("comdlg32.dll", CharSet = CharSet.Unicode, SetLastError = true, ExactSpelling = true, EntryPoint = "GetOpenFileNameW")] public static extern bool GetOpenFileName(ref OPENFILENAME ofn);
    }
}
