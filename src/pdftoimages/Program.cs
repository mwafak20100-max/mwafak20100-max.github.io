// PdfToImages - render every page of a PDF to PNG or JPG using the PDF renderer
// that ships with Windows (Windows.Data.Pdf). No bundled engine, nothing to unpack.
//
// Source is published in this repository for build transparency only. No licence
// is granted: see the note in this folder.

using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using Windows.Data.Pdf;
using Windows.Storage;
using Windows.Storage.Streams;

namespace PdfToImages
{
    internal static class Native
    {
        public const int WS_OVERLAPPEDWINDOW = 0x00CF0000;
        public const int WS_CHILD = 0x40000000;
        public const int WS_VISIBLE = 0x10000000;
        public const int WS_TABSTOP = 0x00010000;
        public const int WS_BORDER = 0x00800000;
        public const int BS_PUSHBUTTON = 0x00000000;
        public const int BS_GROUPBOX = 0x00000007;
        public const int ES_AUTOHSCROLL = 0x0080;
        public const int SS_LEFT = 0x00000000;
        public const int SW_SHOW = 5;
        public const int SW_HIDE = 0;
        public const uint WM_COMMAND = 0x0111;
        public const uint WM_DESTROY = 0x0002;
        public const uint WM_SETFONT = 0x0030;
        public const int GWLP_USERDATA = -21;
        public const int COLOR_WINDOW = 5;
        public const uint OFN_FILEMUSTEXIST = 0x00001000;
        public const uint OFN_PATHMUSTEXIST = 0x00000800;
        public const uint OFN_EXPLORER = 0x00080000;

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
            public uint Flags;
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

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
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

        public delegate IntPtr WndProc(IntPtr hWnd, uint msg, IntPtr wParam, IntPtr lParam);

        [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        public static extern ushort RegisterClassEx(ref WNDCLASSEX wc);

        [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        public static extern IntPtr CreateWindowEx(int exStyle, string className, string windowName, int style,
            int x, int y, int width, int height, IntPtr parent, IntPtr menu, IntPtr instance, IntPtr param);

        [DllImport("user32.dll")]
        public static extern IntPtr DefWindowProc(IntPtr hWnd, uint msg, IntPtr wParam, IntPtr lParam);

        [DllImport("user32.dll")]
        public static extern bool ShowWindow(IntPtr hWnd, int cmd);

        [DllImport("user32.dll")]
        public static extern bool UpdateWindow(IntPtr hWnd);

        [DllImport("user32.dll")]
        public static extern int GetMessage(out MSG msg, IntPtr hWnd, uint min, uint max);

        [DllImport("user32.dll")]
        public static extern bool TranslateMessage(ref MSG msg);

        [DllImport("user32.dll")]
        public static extern IntPtr DispatchMessage(ref MSG msg);

        [DllImport("user32.dll")]
        public static extern void PostQuitMessage(int code);

        [DllImport("user32.dll")]
        public static extern IntPtr SendMessage(IntPtr hWnd, uint msg, IntPtr wParam, IntPtr lParam);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        public static extern IntPtr SendMessage(IntPtr hWnd, uint msg, IntPtr wParam, string lParam);

        [DllImport("user32.dll")]
        public static extern bool EnableWindow(IntPtr hWnd, bool enable);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        public static extern bool SetWindowText(IntPtr hWnd, string text);

        [DllImport("user32.dll")]
        public static extern IntPtr GetDlgItem(IntPtr hDlg, int id);

        [DllImport("user32.dll")]
        public static extern IntPtr SetWindowLongPtr(IntPtr hWnd, int index, IntPtr value);

        [DllImport("user32.dll")]
        public static extern IntPtr GetWindowLongPtr(IntPtr hWnd, int index);

        [DllImport("gdi32.dll")]
        public static extern IntPtr GetStockObject(int index);

        [DllImport("user32.dll")]
        public static extern IntPtr LoadCursor(IntPtr instance, IntPtr cursor);

        [DllImport("user32.dll")]
        public static extern IntPtr LoadIcon(IntPtr instance, IntPtr icon);

        [DllImport("kernel32.dll")]
        public static extern IntPtr GetModuleHandle(string? name);

        [DllImport("kernel32.dll")]
        public static extern bool AttachConsole(int pid);

        [DllImport("user32.dll")]
        public static extern bool SetProcessDPIAware();

        [DllImport("comdlg32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        public static extern bool GetOpenFileName(ref OPENFILENAME ofn);

        [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
        public static extern IntPtr SHBrowseForFolder(ref BROWSEINFO bi);

        [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
        public static extern bool SHGetPathFromIDList(IntPtr pidl, StringBuilder path);

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        public struct BROWSEINFO
        {
            public IntPtr hwndOwner;
            public IntPtr pidlRoot;
            public string? pszDisplayName;
            public string lpszTitle;
            public uint ulFlags;
            public IntPtr lpfn;
            public IntPtr lParam;
            public int iImage;
        }
    }

    internal static class Program
    {
        const int ID_OPEN = 101;
        const int ID_FOLDER = 102;
        const int ID_CONVERT = 103;
        const int ID_DPI = 104;
        const int ID_FORMAT = 105;
        const int ID_STATUS = 110;
        const int ID_DETAIL = 111;

        static IntPtr _hwnd;
        static PdfDocument? _doc;
        static string _pdfPath = "";
        static string _outFolder = "";
        static string _format = "png";
        static int _dpi = 150;

        static Native.WndProc? _wndProcKeepAlive;

        [STAThread]
        static void Main(string[] args)
        {
            Native.SetProcessDPIAware();
            if (args.Length > 0 && args[0].StartsWith("--")) Native.AttachConsole(-1);

            if (args.Length >= 2 && args[0] == "--render")
            {
                Environment.ExitCode = Headless(args[1], args.Length > 2 ? args[2] : "", args.Length > 3 ? args[3] : "png", args.Length > 4 ? int.Parse(args[4]) : 150);
                return;
            }
            if (args.Length >= 1 && args[0] == "--selftest")
            {
                Environment.ExitCode = Headless(args.Length > 1 ? args[1] : "", "", "png", 72);
                return;
            }

            AppDomain.CurrentDomain.UnhandledException += (s, e) => { try { System.IO.File.WriteAllText(System.IO.Path.Combine(System.IO.Directory.GetCurrentDirectory(), "crash.txt"), e.ExceptionObject?.ToString() ?? "unknown"); } catch { } };
            _wndProcKeepAlive = new Native.WndProc(WndProc);
            var instance = Native.GetModuleHandle(null);
            var wc = new Native.WNDCLASSEX
            {
                cbSize = Marshal.SizeOf<Native.WNDCLASSEX>(),
                lpfnWndProc = Marshal.GetFunctionPointerForDelegate(_wndProcKeepAlive),
                hInstance = instance,
                hCursor = Native.LoadCursor(IntPtr.Zero, (IntPtr)32512),
                hbrBackground = (IntPtr)(Native.COLOR_WINDOW + 1),
                lpszClassName = "PdfToImagesWindow"
            };
            Native.RegisterClassEx(ref wc);

            _hwnd = Native.CreateWindowEx(0, "PdfToImagesWindow", "PDF to images", Native.WS_OVERLAPPEDWINDOW,
                120, 120, 640, 400, IntPtr.Zero, IntPtr.Zero, instance, IntPtr.Zero);
            Native.ShowWindow(_hwnd, Native.SW_SHOW);
            Native.UpdateWindow(_hwnd);

            while (Native.GetMessage(out var msg, IntPtr.Zero, 0, 0) > 0)
            {
                Native.TranslateMessage(ref msg);
                Native.DispatchMessage(ref msg);
            }
        }

        static IntPtr WndProc(IntPtr hWnd, uint msg, IntPtr wParam, IntPtr lParam)
        {
            if (msg == 0x0001) // WM_CREATE
            {
                var font = GetUiFont();
                int y = 16;
                Make(hWnd, "BUTTON", "Open a PDF...", Native.BS_PUSHBUTTON, 16, y, 150, 30, ID_OPEN, font);
                Make(hWnd, "BUTTON", "Output folder...", Native.BS_PUSHBUTTON, 176, y, 150, 30, ID_FOLDER, font);
                Make(hWnd, "BUTTON", "Convert pages", Native.BS_PUSHBUTTON, 336, y, 150, 30, ID_CONVERT, font);
                y += 44;
                Make(hWnd, "STATIC", "Nothing open yet. Press \"Open a PDF...\" to choose a file.", Native.SS_LEFT, 16, y, 580, 24, ID_DETAIL, font);
                y += 30;
                Make(hWnd, "STATIC", "DPI (150 or 300):", Native.SS_LEFT, 16, y + 4, 130, 22, 0, font);
                var edit = Native.CreateWindowEx(0, "EDIT", "150", Native.WS_CHILD | Native.WS_VISIBLE | Native.WS_BORDER | Native.ES_AUTOHSCROLL,
                    150, y, 60, 26, hWnd, (IntPtr)ID_DPI, IntPtr.Zero, IntPtr.Zero);
                Native.SendMessage(edit, Native.WM_SETFONT, font, IntPtr.Zero);
                Make(hWnd, "STATIC", "Format (png or jpg):", Native.SS_LEFT, 240, y + 4, 140, 22, 0, font);
                var edit2 = Native.CreateWindowEx(0, "EDIT", "png", Native.WS_CHILD | Native.WS_VISIBLE | Native.WS_BORDER | Native.ES_AUTOHSCROLL,
                    390, y, 60, 26, hWnd, (IntPtr)ID_FORMAT, IntPtr.Zero, IntPtr.Zero);
                Native.SendMessage(edit2, Native.WM_SETFONT, font, IntPtr.Zero);
                y += 40;
                Make(hWnd, "STATIC", "Ready. Every page becomes one image, named after the PDF and the page number.", Native.SS_LEFT, 16, y, 580, 40, ID_STATUS, font);
                return IntPtr.Zero;
            }

            if (msg == Native.WM_COMMAND)
            {
                int id = (int)(wParam.ToInt64() & 0xFFFF);
                switch (id)
                {
                    case ID_OPEN: OpenPdf(hWnd); break;
                    case ID_FOLDER: PickFolder(hWnd); break;
                    case ID_CONVERT: StartConvert(hWnd); break;
                }
                return IntPtr.Zero;
            }

            if (msg == Native.WM_DESTROY)
            {
                Native.PostQuitMessage(0);
                return IntPtr.Zero;
            }

            return Native.DefWindowProc(hWnd, msg, wParam, lParam);
        }

        static IntPtr _font;

        static IntPtr GetUiFont()
        {
            if (_font == IntPtr.Zero)
                _font = Native.GetStockObject(17); // DEFAULT_GUI_FONT
            return _font;
        }

        static void Make(IntPtr parent, string cls, string text, int style, int x, int y, int w, int h, int id, IntPtr font)
        {
            var hwnd = Native.CreateWindowEx(0, cls, text, Native.WS_CHILD | Native.WS_VISIBLE | (id != 0 ? Native.WS_TABSTOP : 0) | style,
                x, y, w, h, parent, (IntPtr)id, IntPtr.Zero, IntPtr.Zero);
            if (font != IntPtr.Zero) Native.SendMessage(hwnd, Native.WM_SETFONT, font, IntPtr.Zero);
        }

        static void SetStatus(string text)
        {
            var h = Native.GetDlgItem(_hwnd, ID_STATUS);
            if (h != IntPtr.Zero) Native.SetWindowText(h, text);
        }

        static void SetDetail(string text)
        {
            var h = Native.GetDlgItem(_hwnd, ID_DETAIL);
            if (h != IntPtr.Zero) Native.SetWindowText(h, text);
        }

        static void OpenPdf(IntPtr hWnd)
        {
            var buffer = new string('\0', 1024);
            var ofn = new Native.OPENFILENAME
            {
                lStructSize = Marshal.SizeOf<Native.OPENFILENAME>(),
                hwndOwner = hWnd,
                lpstrFilter = "PDF files\0*.pdf\0All files\0*.*\0\0",
                lpstrFile = buffer,
                nMaxFile = buffer.Length,
                lpstrTitle = "Choose a PDF",
                Flags = Native.OFN_FILEMUSTEXIST | Native.OFN_PATHMUSTEXIST | Native.OFN_EXPLORER
            };
            if (!Native.GetOpenFileName(ref ofn)) return;
            _pdfPath = ofn.lpstrFile!.TrimEnd('\0');
            _outFolder = Path.GetDirectoryName(_pdfPath) ?? "";
            try
            {
                var file = StorageFile.GetFileFromPathAsync(_pdfPath).AsTask().GetAwaiter().GetResult();
                _doc = PdfDocument.LoadFromFileAsync(file).AsTask().GetAwaiter().GetResult();
                SetDetail($"{Path.GetFileName(_pdfPath)} - {_doc.PageCount} page(s). Images go to: {_outFolder}");
                SetStatus("Ready. Press \"Convert pages\".");
            }
            catch (Exception ex)
            {
                _doc = null;
                SetDetail("Could not open that PDF.");
                SetStatus("Error: " + ex.Message);
            }
        }

        static void PickFolder(IntPtr hWnd)
        {
            var bi = new Native.BROWSEINFO
            {
                hwndOwner = hWnd,
                lpszTitle = "Where should the images go?",
                ulFlags = 0x00000040
            };
            var pidl = Native.SHBrowseForFolder(ref bi);
            if (pidl == IntPtr.Zero) return;
            var sb = new StringBuilder(1024);
            if (Native.SHGetPathFromIDList(pidl, sb))
            {
                _outFolder = sb.ToString();
                SetStatus("Images will be written to: " + _outFolder);
            }
        }

        static void StartConvert(IntPtr hWnd)
        {
            if (_doc == null) { SetStatus("Open a PDF first."); return; }
            var dpiText = ReadEdit(hWnd, ID_DPI);
            var fmt = ReadEdit(hWnd, ID_FORMAT).ToLowerInvariant();
            if (!int.TryParse(dpiText, out _dpi) || _dpi < 36 || _dpi > 600) { SetStatus("DPI must be a number between 36 and 600."); return; }
            if (fmt != "png" && fmt != "jpg" && fmt != "jpeg") { SetStatus("Format must be png or jpg."); return; }
            _format = fmt == "jpeg" ? "jpg" : fmt;
            var doc = _doc;
            var path = _pdfPath;
            var outFolder = string.IsNullOrWhiteSpace(_outFolder) ? Path.GetDirectoryName(path)! : _outFolder;
            Native.EnableWindow(Native.GetDlgItem(hWnd, ID_CONVERT), false);
            SetStatus("Working...");
            Task.Run(() =>
            {
                try
                {
                    var written = RenderAll(doc, path, outFolder, _format, _dpi, (done, total) =>
                        SetDetail($"Page {done} of {total}"));
                    SetDetail($"Done. {written} image(s) in {outFolder}");
                    SetStatus("Finished. Nothing was uploaded anywhere.");
                }
                catch (Exception ex)
                {
                    SetStatus("Error: " + ex.Message);
                }
                finally
                {
                    Native.EnableWindow(Native.GetDlgItem(hWnd, ID_CONVERT), true);
                }
            });
        }

        static string ReadEdit(IntPtr hWnd, int id)
        {
            var h = Native.GetDlgItem(hWnd, id);
            var sb = new StringBuilder(64);
            // WM_GETTEXT = 0x000D
            var ptr = Marshal.AllocHGlobal(64 * 2);
            try
            {
                Native.SendMessage(h, 0x000D, (IntPtr)64, ptr);
                var s = Marshal.PtrToStringUni(ptr) ?? "";
                return s.Trim();
            }
            finally { Marshal.FreeHGlobal(ptr); }
        }

        static int RenderAll(PdfDocument doc, string pdfPath, string outFolder, string format, int dpi, Action<int, int> progress)
        {
            Directory.CreateDirectory(outFolder);
            var stem = Path.GetFileNameWithoutExtension(pdfPath);
            var total = (int)doc.PageCount;
            for (uint i = 0; i < doc.PageCount; i++)
            {
                using var page = doc.GetPage(i);
                var name = $"{stem}-{i + 1:000}.{format}";
                var target = Path.Combine(outFolder, name);
                var options = new PdfPageRenderOptions { DestinationWidth = (uint)Math.Round(page.Size.Width * dpi / 72.0) };
                using var stream = new InMemoryRandomAccessStream();
                page.RenderToStreamAsync(stream, options).AsTask().GetAwaiter().GetResult();
                stream.Seek(0);
                var bytes = new byte[stream.Size];
                using (var reader = new DataReader(stream.GetInputStreamAt(0)))
                {
                    reader.LoadAsync((uint)stream.Size).AsTask().GetAwaiter().GetResult();
                    reader.ReadBytes(bytes);
                }
                if (format == "jpg") bytes = JpegFromPngBytes(bytes);
                File.WriteAllBytes(target, bytes);
                progress((int)i + 1, total);
            }
            return total;
        }

        static byte[] JpegFromPngBytes(byte[] png)
        {
            // Windows can convert PNG to JPEG through WIC; using System.Drawing keeps this
            // dependency-free in a NativeAOT build.
            using var ms = new MemoryStream(png);
            using var bmp = System.Drawing.Image.FromStream(ms);
            using var outMs = new MemoryStream();
            bmp.Save(outMs, System.Drawing.Imaging.ImageFormat.Jpeg);
            return outMs.ToArray();
        }

        static int Headless(string pdfPath, string outFolder, string format, int dpi)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(pdfPath) || !File.Exists(pdfPath))
                {
                    Console.Error.WriteLine("no pdf given");
                    return 2;
                }
                var file = StorageFile.GetFileFromPathAsync(Path.GetFullPath(pdfPath)).AsTask().GetAwaiter().GetResult();
                var doc = PdfDocument.LoadFromFileAsync(file).AsTask().GetAwaiter().GetResult();
                Console.WriteLine($"pages={doc.PageCount}");
                if (string.IsNullOrWhiteSpace(outFolder))
                {
                    return 0;
                }
                var written = RenderAll(doc, pdfPath, outFolder, format, dpi, (d, t) => Console.WriteLine($"page {d}/{t}"));
                Console.WriteLine($"written={written}");
                return 0;
            }
            catch (Exception ex)
            {
                Console.Error.WriteLine("error: " + ex.Message);
                return 1;
            }
        }
    }
}
