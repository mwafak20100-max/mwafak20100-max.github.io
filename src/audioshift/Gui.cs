using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading.Tasks;

namespace AudioShift
{
    internal static class Gui
    {
        const int ID_OPEN = 101, ID_GO = 102, ID_LIST = 103, ID_ADDFOLDER = 104, ID_CLEAR = 105;
        const int ID_OUTPICK = 106;
        const int ID_FORMAT = 110, ID_QUALITY = 111, ID_OUTDIR = 112, ID_STATUS = 120;

        static readonly string[] Exts = { ".wav", ".mp3", ".m4a", ".aac", ".wma" };

        static IntPtr _hwnd, _hList, _hFormat, _hQuality, _hOutDir, _hStatus, _hGo;
        static readonly List<string> _files = new List<string>();
        static Native.WndProc? _keep;

        public static void Run(string[] args)
        {
            Native.CoInitializeEx(IntPtr.Zero, 2);
            foreach (var a in args)
            {
                try { if (File.Exists(a) || Directory.Exists(a)) AddPath(a); } catch { }
            }
            var inst = Native.GetModuleHandle(null);
            _keep = new Native.WndProc(WndProc);
            var wc = new Native.WNDCLASSEX
            {
                cbSize = Marshal.SizeOf<Native.WNDCLASSEX>(),
                lpfnWndProc = Marshal.GetFunctionPointerForDelegate(_keep),
                hInstance = inst,
                hCursor = Native.LoadCursor(IntPtr.Zero, (IntPtr)32512),
                hbrBackground = (IntPtr)(Native.COLOR_WINDOW + 1),
                lpszClassName = "AudioShiftWindow"
            };
            Native.RegisterClassEx(ref wc);
            _hwnd = Native.CreateWindowEx(0, "AudioShiftWindow", "AudioShift - audio files to MP3 or WAV",
                0x00CF0000, 110, 110, 720, 500, IntPtr.Zero, IntPtr.Zero, inst, IntPtr.Zero);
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

        static void Button(string text, int id, int x, int y, int w, int hgt)
        {
            var b = Native.CreateWindowEx(0, "BUTTON", text, 0x50000000, x, y, w, hgt, _hwnd, (IntPtr)id, Native.GetModuleHandle(null), IntPtr.Zero);
            Native.SendMessage(b, 0x0030, (IntPtr)Native.GetStockObject(17), IntPtr.Zero);
        }

        static IntPtr Combo(int id, int x, int y, int w, string[] items, int selected)
        {
            var h = Native.CreateWindowEx(0, "COMBOBOX", "", 0x50000000 | 0x0003 | 0x0200,
                x, y, w, 200, _hwnd, (IntPtr)id, Native.GetModuleHandle(null), IntPtr.Zero);
            foreach (var it in items) Native.SendMessage(h, 0x0143, IntPtr.Zero, it);
            Native.SendMessage(h, 0x014E, (IntPtr)selected, IntPtr.Zero);
            Native.SendMessage(h, 0x0030, (IntPtr)Native.GetStockObject(17), IntPtr.Zero);
            return h;
        }

        static IntPtr Edit(int id, string text, int x, int y, int w)
        {
            var h = Native.CreateWindowEx(0x00000200, "EDIT", text, 0x50000000 | 0x0004 | 0x0080,
                x, y, w, 26, _hwnd, (IntPtr)id, Native.GetModuleHandle(null), IntPtr.Zero);
            Native.SendMessage(h, 0x0030, (IntPtr)Native.GetStockObject(17), IntPtr.Zero);
            return h;
        }

        static string Text(IntPtr h)
        {
            var buf = new char[1024];
            int n = Native.GetWindowTextW(h, buf, buf.Length);
            return new string(buf, 0, n).Trim();
        }

        static int ComboSel(IntPtr h) => Native.SendMessage(h, 0x0147, IntPtr.Zero, IntPtr.Zero).ToInt32();

        static void SetStatus(string s) => Native.SetWindowTextW(_hStatus, s);

        static IntPtr WndProc(IntPtr h, uint msg, IntPtr wp, IntPtr lp)
        {
            if (msg == 0x0001)
            {
                _hwnd = h;
                Native.DragAcceptFiles(h, true);
                Label("AudioShift turns audio files into MP3 or WAV, one file or a whole batch.", 16, 12, 660);
                Label("It reads WAV, MP3, M4A/AAC and WMA with the codecs Windows already has. The originals are never touched.", 16, 34, 660);
                Button("Add files...", ID_OPEN, 16, 62, 120, 32);
                Button("Add a folder...", ID_ADDFOLDER, 144, 62, 130, 32);
                Button("Clear list", ID_CLEAR, 282, 62, 100, 32);
                _hList = Native.CreateWindowEx(0x00000200, "LISTBOX", "",
                    0x50000000 | 0x00800000 | 0x00200000 | 0x00000001, 16, 104, 680, 150,
                    _hwnd, (IntPtr)ID_LIST, Native.GetModuleHandle(null), IntPtr.Zero);
                Native.SendMessage(_hList, 0x0030, (IntPtr)Native.GetStockObject(17), IntPtr.Zero);
                Label("Format", 16, 272, 50);
                _hFormat = Combo(ID_FORMAT, 72, 268, 110, new[] { "MP3", "WAV" }, 0);
                Label("Quality", 200, 272, 55);
                _hQuality = Combo(ID_QUALITY, 258, 268, 130, new[] { "128 kbps", "192 kbps", "256 kbps", "320 kbps" }, 1);
                Label("Save to", 406, 272, 55);
                _hOutDir = Edit(ID_OUTDIR, "", 462, 268, 160);
                Button("Folder...", ID_OUTPICK, 630, 266, 66, 30);
                Label("(leave empty to save next to the originals)", 16, 300, 400);
                _hGo = Native.CreateWindowEx(0, "BUTTON", "Convert", 0x50000000 | 0x00000001, 16, 328, 160, 36,
                    _hwnd, (IntPtr)ID_GO, Native.GetModuleHandle(null), IntPtr.Zero);
                Native.SendMessage(_hGo, 0x0030, (IntPtr)Native.GetStockObject(17), IntPtr.Zero);
                _hStatus = Native.CreateWindowEx(0, "STATIC", "No files chosen yet. Add them, or drop a folder on this window.", 0x50000000, 16, 378, 680, 80, _hwnd, (IntPtr)ID_STATUS, Native.GetModuleHandle(null), IntPtr.Zero);
                Native.SendMessage(_hStatus, 0x0030, (IntPtr)Native.GetStockObject(17), IntPtr.Zero);
                RefreshList();
                if (_files.Count > 0) SetStatus(_files.Count + " file(s) ready. Press Convert.");
                return IntPtr.Zero;
            }
            if (msg == 0x0111)
            {
                int id = wp.ToInt32() & 0xFFFF;
                if (id == ID_OPEN) PickFiles();
                else if (id == ID_ADDFOLDER) PickFolder();
                else if (id == ID_CLEAR) { _files.Clear(); RefreshList(); SetStatus("No files chosen yet."); }
                else if (id == ID_OUTPICK) PickOutFolder();
                else if (id == ID_GO) Go();
                return IntPtr.Zero;
            }
            if (msg == 0x0233)
            {
                IntPtr hDrop = wp;
                uint n = Native.DragQueryFileW(hDrop, 0xFFFFFFFF, null, 0);
                int added = 0;
                for (uint i = 0; i < n; i++)
                {
                    uint len = Native.DragQueryFileW(hDrop, i, null, 0);
                    var buf = new char[len + 1];
                    if (Native.DragQueryFileW(hDrop, i, buf, len + 1) > 0)
                    {
                        string p = new string(buf, 0, (int)len);
                        added += AddPath(p);
                    }
                }
                Native.DragFinish(hDrop);
                RefreshList();
                SetStatus(added + " file(s) added.");
                return IntPtr.Zero;
            }
            if (msg == 0x0002) { Native.PostQuitMessage(0); return IntPtr.Zero; }
            return Native.DefWindowProc(h, msg, wp, lp);
        }

        static int AddPath(string p)
        {
            int n = 0;
            if (Directory.Exists(p))
            {
                var list = new List<string>(Directory.GetFiles(p));
                list.Sort(StringComparer.OrdinalIgnoreCase);
                foreach (var f in list)
                {
                    string e = Path.GetExtension(f).ToLowerInvariant();
                    if (Array.IndexOf(Exts, e) >= 0) { _files.Add(f); n++; }
                }
                return n;
            }
            if (File.Exists(p)) { _files.Add(p); return 1; }
            return 0;
        }

        static void RefreshList()
        {
            Native.SendMessage(_hList, 0x0184, IntPtr.Zero, IntPtr.Zero);
            foreach (var f in _files) Native.SendMessage(_hList, 0x0180, IntPtr.Zero, Path.GetFileName(f));
        }

        static void PickFiles()
        {
            const int CHARS = 65536;
            IntPtr buf = Marshal.AllocHGlobal(CHARS * 2);
            IntPtr filter = Marshal.StringToHGlobalUni("Audio files\0*.wav;*.mp3;*.m4a;*.aac;*.wma\0All files\0*.*\0");
            IntPtr title = Marshal.StringToHGlobalUni("Choose the audio files");
            try
            {
                unsafe { new Span<byte>((void*)buf, CHARS * 2).Clear(); }
                var ofn = new Native.OPENFILENAME
                {
                    lStructSize = Marshal.SizeOf<Native.OPENFILENAME>(),
                    hwndOwner = _hwnd,
                    lpstrFilter = filter,
                    lpstrFile = buf,
                    nMaxFile = CHARS,
                    lpstrTitle = title,
                    Flags = 0x00001000 | 0x00000800 | 0x00080000 | 0x00000004 | 0x00000200
                };
                if (!Native.GetOpenFileName(ref ofn)) return;
                var parts = new List<string>();
                long off = 0;
                while (off < CHARS * 2)
                {
                    string s = Marshal.PtrToStringUni((IntPtr)((long)buf + off)) ?? "";
                    if (s.Length == 0) break;
                    parts.Add(s);
                    off += (s.Length + 1) * 2L;
                }
                int added = 0;
                if (parts.Count == 1) added = AddPath(parts[0]);
                else if (parts.Count > 1)
                {
                    for (int i = 1; i < parts.Count; i++) added += AddPath(Path.Combine(parts[0], parts[i]));
                }
                RefreshList();
                if (added > 0) SetStatus(added + " file(s) added.");
            }
            finally
            {
                Marshal.FreeHGlobal(buf);
                Marshal.FreeHGlobal(filter);
                Marshal.FreeHGlobal(title);
            }
        }

        static void PickFolder()
        {
            string d = Native.PickFolder(_hwnd, "Choose a folder of audio files");
            if (d.Length == 0) return;
            int added = AddPath(d);
            RefreshList();
            SetStatus(added > 0 ? added + " file(s) added from " + Path.GetFileName(d) : "No audio files in that folder.");
        }

        static void PickOutFolder()
        {
            string d = Native.PickFolder(_hwnd, "Where should the new files go?");
            if (d.Length == 0) return;
            Native.SetWindowTextW(_hOutDir, d);
        }

        static void Go()
        {
            if (_files.Count == 0) { SetStatus("Add some files first."); return; }
            bool toWav = ComboSel(_hFormat) == 1;
            int q = ComboSel(_hQuality);
            int kbps = q == 0 ? 128 : q == 1 ? 192 : q == 2 ? 256 : 320;
            string outDir = Text(_hOutDir);
            if (outDir.Length > 0 && !Directory.Exists(outDir)) { SetStatus("That output folder does not exist."); return; }
            var files = new List<string>(_files);
            Native.EnableWindow(_hGo, false);
            SetStatus("Working...");
            Task.Run(() =>
            {
                int ok = 0, failed = 0;
                long before = 0, after = 0;
                var problems = new System.Text.StringBuilder();
                foreach (var f in files)
                {
                    try
                    {
                        long b = new FileInfo(f).Length;
                        string dir = outDir.Length > 0 ? outDir : (Path.GetDirectoryName(f) ?? ".");
                        string ext = toWav ? ".wav" : ".mp3";
                        string outp = Program.NextFreeName(dir, Path.GetFileNameWithoutExtension(f), ext);
                        long a = toWav ? Program.ToWav(f, outp) : Program.ToMp3(f, outp, kbps);
                        before += b; after += a; ok++;
                        Native.SetWindowTextW(_hStatus, "Working... " + (ok + failed) + " of " + files.Count + " done.");
                    }
                    catch (Exception ex)
                    {
                        failed++;
                        if (problems.Length < 300) problems.Append(Path.GetFileName(f)).Append(": ").Append(ex.Message).Append('\n');
                    }
                }
                string line = "Done: " + ok + " converted, " + failed + " failed. " + KB(before) + " -> " + KB(after) + ".";
                if (problems.Length > 0) line += "\n" + problems.ToString().TrimEnd();
                Native.SetWindowTextW(_hStatus, line);
                Native.EnableWindow(_hGo, true);
            });
        }

        static string KB(long b) => b >= 1048576 ? Math.Round(b / 1048576.0, 1) + " MB" : Math.Round(b / 1024.0, 0) + " KB";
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
            public IntPtr lpstrFilter;
            public IntPtr lpstrCustomFilter;
            public int nMaxCustFilter;
            public int nFilterIndex;
            public IntPtr lpstrFile;
            public int nMaxFile;
            public IntPtr lpstrFileTitle;
            public int nMaxFileTitle;
            public IntPtr lpstrInitialDir;
            public IntPtr lpstrTitle;
            public int Flags;
            public short nFileOffset;
            public short nFileExtension;
            public IntPtr lpstrDefExt;
            public IntPtr lCustData;
            public IntPtr lpfnHook;
            public IntPtr lpstrTemplateName;
            public IntPtr pvReserved;
            public int dwReserved;
            public int FlagsEx;
        }

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        public struct BROWSEINFOW
        {
            public IntPtr hwndOwner;
            public IntPtr pidlRoot;
            public IntPtr pszDisplayName;
            public IntPtr lpszTitle;
            public uint ulFlags;
            public IntPtr lpfn;
            public IntPtr lParam;
            public int iImage;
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
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr SendMessage(IntPtr hWnd, uint msg, IntPtr wParam, string lParam);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr SendMessage(IntPtr hWnd, uint msg, IntPtr wParam, IntPtr lParam);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern bool SetWindowTextW(IntPtr hWnd, string text);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowTextW(IntPtr hWnd, char[] text, int max);
        [DllImport("user32.dll")] public static extern bool EnableWindow(IntPtr hWnd, bool enable);
        [DllImport("gdi32.dll")] public static extern IntPtr GetStockObject(int index);
        [DllImport("user32.dll", ExactSpelling = true, EntryPoint = "LoadCursorW")] public static extern IntPtr LoadCursor(IntPtr instance, IntPtr cursor);
        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, ExactSpelling = true, EntryPoint = "GetModuleHandleW")] public static extern IntPtr GetModuleHandle(string? name);
        [DllImport("comdlg32.dll", CharSet = CharSet.Unicode, SetLastError = true, ExactSpelling = true, EntryPoint = "GetOpenFileNameW")] public static extern bool GetOpenFileName(ref OPENFILENAME ofn);
        [DllImport("shell32.dll")] public static extern void DragAcceptFiles(IntPtr hwnd, bool accept);
        [DllImport("shell32.dll", CharSet = CharSet.Unicode)] public static extern uint DragQueryFileW(IntPtr hDrop, uint iFile, char[]? lpszFile, uint cch);
        [DllImport("shell32.dll")] public static extern void DragFinish(IntPtr hDrop);
        [DllImport("shell32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr SHBrowseForFolderW(ref BROWSEINFOW bi);
        [DllImport("shell32.dll", CharSet = CharSet.Unicode)] public static extern bool SHGetPathFromIDListW(IntPtr pidl, char[] path);
        [DllImport("ole32.dll")] public static extern int CoInitializeEx(IntPtr reserved, int coInit);
        [DllImport("ole32.dll")] public static extern void CoTaskMemFree(IntPtr p);

        public static string PickFolder(IntPtr owner, string title)
        {
            var name = new char[260];
            IntPtr namePtr = Marshal.AllocHGlobal(520);
            IntPtr titlePtr = Marshal.StringToHGlobalUni(title);
            try
            {
                unsafe { new Span<byte>((void*)namePtr, 520).Clear(); }
                var bi = new BROWSEINFOW
                {
                    hwndOwner = owner,
                    pszDisplayName = namePtr,
                    lpszTitle = titlePtr,
                    ulFlags = 0x00000001 | 0x00000040
                };
                IntPtr pidl = SHBrowseForFolderW(ref bi);
                if (pidl == IntPtr.Zero) return "";
                var path = new char[260];
                bool ok = SHGetPathFromIDListW(pidl, path);
                CoTaskMemFree(pidl);
                return ok ? new string(path).TrimEnd('\0') : "";
            }
            finally
            {
                Marshal.FreeHGlobal(namePtr);
                Marshal.FreeHGlobal(titlePtr);
            }
        }
    }
}
