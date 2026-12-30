#include "ts.h"
#include <shellapi.h>
#include <commdlg.h>
#include <shlobj.h>
#include <shellapi.h>
#include <stdio.h>
#include <string.h>

static HBRUSH g_bg;
static int g_dlgResult = 0;
static WCHAR g_dlgKey[4096];
static HWND g_dlgEdit, g_dlgMsg;

static void AddOneFile(const WCHAR *p)
{
    if (g.count >= MAX_FILES) return;
    lstrcpynW(g.jobs[g.count].path, p, MAX_PATH);
    g.jobs[g.count].state = 0;
    g.jobs[g.count].pct = 0;
    g.jobs[g.count].dur = ProbeDuration(p);
    g.count++;
}

void AddFilesDialog(void)
{
    static WCHAR buf[32768];
    OPENFILENAMEW o; memset(&o, 0, sizeof(o));
    buf[0] = 0;
    o.lStructSize = sizeof(o);
    o.hwndOwner = g_hwnd;
    o.lpstrFilter = L"Audio and video\0*.mp3;*.wav;*.m4a;*.aac;*.flac;*.ogg;*.opus;*.wma;*.mp4;*.mkv;*.mov;*.avi;*.webm;*.m4v;*.ts\0All files\0*.*\0";
    o.lpstrFile = buf;
    o.nMaxFile = 32768;
    o.Flags = OFN_ALLOWMULTISELECT | OFN_EXPLORER | OFN_FILEMUSTEXIST | OFN_HIDEREADONLY;
    if (!GetOpenFileNameW(&o)) return;
    WCHAR dir[MAX_PATH]; lstrcpynW(dir, buf, MAX_PATH);
    WCHAR *p = buf + lstrlenW(buf) + 1;
    if (*p == 0){
        AddOneFile(dir);
    } else {
        while (*p){
            WCHAR full[MAX_PATH];
            _snwprintf(full, MAX_PATH, L"%s\\%s", dir, p);
            AddOneFile(full);
            p += lstrlenW(p) + 1;
        }
    }
    RefreshUI();
}

static LRESULT CALLBACK DlgProc(HWND h, UINT m, WPARAM w, LPARAM l)
{
    switch (m){
    case WM_COMMAND:
        if (LOWORD(w) == IDOK){
            GetWindowTextW(g_dlgEdit, g_dlgKey, 4096);
            if (LicenseCheck(g_dlgKey)){ LicenseInstall(g_dlgKey); g_dlgResult = 1; DestroyWindow(h); }
            else { SetWindowTextW(g_dlgMsg, T(S_BADKEY)); }
            return 0;
        }
        if (LOWORD(w) == IDCANCEL){ g_dlgResult = 0; DestroyWindow(h); return 0; }
        break;
    case WM_CLOSE: g_dlgResult = 0; DestroyWindow(h); return 0;
    }
    return DefWindowProcW(h, m, w, l);
}

void ActivateDialog(void)
{
    WNDCLASSEXW wc; memset(&wc, 0, sizeof(wc));
    wc.cbSize = sizeof(wc);
    wc.lpfnWndProc = DlgProc;
    wc.hInstance = GetModuleHandleW(NULL);
    wc.hCursor = LoadCursorW(NULL, IDC_ARROW);
    wc.hbrBackground = (HBRUSH)(COLOR_BTNFACE + 1);
    wc.lpszClassName = L"TsActivate";
    RegisterClassExW(&wc);
    int W = 520, H = 340;
    RECT r; GetWindowRect(g_hwnd, &r);
    int x = r.left + 120, y = r.top + 100;
    HWND dlg = CreateWindowExW(WS_EX_DLGMODALFRAME, L"TsActivate", T(S_NEEDKEY),
                               WS_POPUP | WS_CAPTION | WS_SYSMENU | WS_VISIBLE,
                               x, y, W, H, g_hwnd, NULL, wc.hInstance, NULL);
    if (!dlg) return;
    HFONT f = (HFONT)SendMessageW(g_hwnd, WM_GETFONT, 0, 0);
    g_dlgMsg = CreateWindowExW(0, L"STATIC", T(S_ENTERKEY), WS_CHILD | WS_VISIBLE,
                               16, 14, 480, 20, dlg, NULL, wc.hInstance, NULL);
    g_dlgEdit = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", L"", WS_CHILD | WS_VISIBLE | ES_MULTILINE | ES_AUTOVSCROLL | WS_VSCROLL,
                                16, 40, 480, 150, dlg, (HMENU)100, wc.hInstance, NULL);
    HWND ok = CreateWindowExW(0, L"BUTTON", L"OK", WS_CHILD | WS_VISIBLE | BS_DEFPUSHBUTTON,
                              296, 200, 96, 30, dlg, (HMENU)IDOK, wc.hInstance, NULL);
    HWND cn = CreateWindowExW(0, L"BUTTON", L"Cancel", WS_CHILD | WS_VISIBLE,
                              400, 200, 96, 30, dlg, (HMENU)IDCANCEL, wc.hInstance, NULL);
    HWND note = CreateWindowExW(0, L"STATIC", L"", WS_CHILD | WS_VISIBLE, 16, 240, 480, 60, dlg, NULL, wc.hInstance, NULL);
    SendMessageW(g_dlgMsg, WM_SETFONT, (WPARAM)f, TRUE);
    SendMessageW(g_dlgEdit, WM_SETFONT, (WPARAM)f, TRUE);
    SendMessageW(ok, WM_SETFONT, (WPARAM)f, TRUE);
    SendMessageW(cn, WM_SETFONT, (WPARAM)f, TRUE);
    SendMessageW(note, WM_SETFONT, (WPARAM)f, TRUE);
    (void)note;
    SetFocus(g_dlgEdit);
    EnableWindow(g_hwnd, FALSE);
    MSG msg;
    g_dlgResult = 0;
    while (IsWindow(dlg) && GetMessageW(&msg, NULL, 0, 0)){
        if (!IsDialogMessageW(dlg, &msg)){ TranslateMessage(&msg); DispatchMessageW(&msg); }
    }
    EnableWindow(g_hwnd, TRUE);
    SetActiveWindow(g_hwnd);
    if (g_dlgResult) MessageBoxW(g_hwnd, T(S_KEYOK), APP_NAME, MB_OK | MB_ICONINFORMATION);
    UpdateTrialLabel();
}

static void CreateControls(HWND h)
{
    HINSTANCE hi = GetModuleHandleW(NULL);
    g_font = CreateFontW(-12, 0, 0, 0, FW_NORMAL, 0, 0, 0, DEFAULT_CHARSET,
                         OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY,
                         DEFAULT_PITCH | FF_DONTCARE, L"Segoe UI");
    g_btnAdd = CreateWindowExW(0, L"BUTTON", L"", WS_CHILD | WS_VISIBLE | BS_PUSHBUTTON, 0,0,0,0, h, (HMENU)ID_ADD, hi, NULL);
    g_btnRem = CreateWindowExW(0, L"BUTTON", L"", WS_CHILD | WS_VISIBLE, 0,0,0,0, h, (HMENU)ID_REM, hi, NULL);
    g_btnClear = CreateWindowExW(0, L"BUTTON", L"", WS_CHILD | WS_VISIBLE, 0,0,0,0, h, (HMENU)ID_CLEAR, hi, NULL);
    g_lblHint = CreateWindowExW(0, L"STATIC", L"", WS_CHILD | WS_VISIBLE, 0,0,0,0, h, NULL, hi, NULL);
    g_list = CreateWindowExW(WS_EX_CLIENTEDGE, WC_LISTVIEWW, L"", WS_CHILD | WS_VISIBLE | LVS_REPORT | LVS_SINGLESEL | LVS_SHOWSELALWAYS,
                             0,0,0,0, h, NULL, hi, NULL);
    ListView_SetExtendedListViewStyle(g_list, LVS_EX_FULLROWSELECT | LVS_EX_DOUBLEBUFFER);
    g_lblLang = CreateWindowExW(0, L"STATIC", L"", WS_CHILD | WS_VISIBLE, 0,0,0,0, h, NULL, hi, NULL);
    g_cbLang = CreateWindowExW(0, L"COMBOBOX", L"", WS_CHILD | WS_VISIBLE | CBS_DROPDOWNLIST | WS_VSCROLL, 0,0,0,0, h, (HMENU)ID_CBLANG, hi, NULL);
    g_lblModel = CreateWindowExW(0, L"STATIC", L"", WS_CHILD | WS_VISIBLE, 0,0,0,0, h, NULL, hi, NULL);
    g_cbModel = CreateWindowExW(0, L"COMBOBOX", L"", WS_CHILD | WS_VISIBLE | CBS_DROPDOWNLIST | WS_VSCROLL, 0,0,0,0, h, (HMENU)ID_CBMODEL, hi, NULL);
    g_lblFmt = CreateWindowExW(0, L"STATIC", L"", WS_CHILD | WS_VISIBLE, 0,0,0,0, h, NULL, hi, NULL);
    g_chkTxt = CreateWindowExW(0, L"BUTTON", L"TXT", WS_CHILD | WS_VISIBLE | BS_AUTOCHECKBOX, 0,0,0,0, h, (HMENU)ID_TXT, hi, NULL);
    g_chkSrt = CreateWindowExW(0, L"BUTTON", L"SRT", WS_CHILD | WS_VISIBLE | BS_AUTOCHECKBOX, 0,0,0,0, h, (HMENU)ID_SRT, hi, NULL);
    g_chkVtt = CreateWindowExW(0, L"BUTTON", L"VTT", WS_CHILD | WS_VISIBLE | BS_AUTOCHECKBOX, 0,0,0,0, h, (HMENU)ID_VTT, hi, NULL);
    g_lblOut = CreateWindowExW(0, L"STATIC", L"", WS_CHILD | WS_VISIBLE, 0,0,0,0, h, NULL, hi, NULL);
    g_edOut = CreateWindowExW(WS_EX_CLIENTEDGE, L"EDIT", L"", WS_CHILD | WS_VISIBLE | ES_AUTOHSCROLL, 0,0,0,0, h, (HMENU)ID_OUT, hi, NULL);
    g_btnBrowse = CreateWindowExW(0, L"BUTTON", L"", WS_CHILD | WS_VISIBLE, 0,0,0,0, h, (HMENU)ID_BROWSE, hi, NULL);
    g_prog = CreateWindowExW(0, PROGRESS_CLASSW, L"", WS_CHILD | WS_VISIBLE, 0,0,0,0, h, NULL, hi, NULL);
    g_status = CreateWindowExW(0, L"STATIC", L"", WS_CHILD | WS_VISIBLE | SS_ENDELLIPSIS, 0,0,0,0, h, NULL, hi, NULL);
    g_btnStart = CreateWindowExW(0, L"BUTTON", L"", WS_CHILD | WS_VISIBLE | BS_DEFPUSHBUTTON, 0,0,0,0, h, (HMENU)ID_START, hi, NULL);
    g_lblTrial = CreateWindowExW(0, L"STATIC", L"", WS_CHILD | WS_VISIBLE, 0,0,0,0, h, NULL, hi, NULL);
    g_btnAct = CreateWindowExW(0, L"BUTTON", L"", WS_CHILD | WS_VISIBLE, 0,0,0,0, h, (HMENU)ID_ACT, hi, NULL);
    g_btnLang = CreateWindowExW(0, L"BUTTON", L"AR", WS_CHILD | WS_VISIBLE, 0,0,0,0, h, (HMENU)ID_LANGBTN, hi, NULL);
    HWND all[] = { g_btnAdd,g_btnRem,g_btnClear,g_lblHint,g_list,g_lblLang,g_cbLang,g_lblModel,g_cbModel,
                   g_lblFmt,g_chkTxt,g_chkSrt,g_chkVtt,g_lblOut,g_edOut,g_btnBrowse,g_prog,g_status,
                   g_btnStart,g_lblTrial,g_btnAct,g_btnLang };
    for (int i = 0; i < (int)(sizeof(all)/sizeof(all[0])); i++) SendMessageW(all[i], WM_SETFONT, (WPARAM)g_font, TRUE);
    SendMessageW(g_chkTxt, BM_SETCHECK, BST_CHECKED, 0);
    SendMessageW(g_chkSrt, BM_SETCHECK, BST_CHECKED, 0);
    SendMessageW(g_chkVtt, BM_SETCHECK, BST_CHECKED, 0);
    g.outTxt = g.outSrt = g.outVtt = 1;
    DragAcceptFiles(h, TRUE);
}

static LRESULT CALLBACK WndProc(HWND h, UINT m, WPARAM w, LPARAM l)
{
    switch (m){
    case WM_CREATE:
        g_hwnd = h;
        CreateControls(h);
        ApplyLanguage();
        Layout();
        SetTimer(h, ID_TMR, 300, NULL);
        return 0;
    case WM_SIZE:
        Layout();
        return 0;
    case WM_GETMINMAXINFO: {
        MINMAXINFO *mm = (MINMAXINFO*)l;
        mm->ptMinTrackSize.x = 880;
        mm->ptMinTrackSize.y = 560;
        return 0;
    }
    case WM_TIMER:
        RefreshUI();
        return 0;
    case WM_DROPFILES: {
        HDROP d = (HDROP)w;
        UINT n = DragQueryFileW(d, 0xFFFFFFFF, NULL, 0);
        for (UINT i = 0; i < n; i++){
            WCHAR p[MAX_PATH];
            if (DragQueryFileW(d, i, p, MAX_PATH)) AddOneFile(p);
        }
        DragFinish(d);
        RefreshUI();
        return 0;
    }
    case WM_COMMAND:
        switch (LOWORD(w)){
        case ID_ADD: AddFilesDialog(); return 0;
        case ID_REM: {
            int i = ListView_GetNextItem(g_list, -1, LVNI_SELECTED);
            if (i >= 0){
                for (int k = i; k < g.count - 1; k++) g.jobs[k] = g.jobs[k+1];
                g.count--;
                RefreshUI();
            }
            return 0;
        }
        case ID_CLEAR: g.count = 0; g.status[0] = 0; RefreshUI(); return 0;
        case ID_START:
            if (g.running){ JobStop(); return 0; }
            if (g.count == 0){ AddFilesDialog(); if (g.count == 0) return 0; }
            if (!IsLicensed() && GetTrialSec() >= TRIAL_SEC){ ActivateDialog(); if (!IsLicensed()) return 0; }
            g.outTxt = (SendMessageW(g_chkTxt, BM_GETCHECK, 0, 0) == BST_CHECKED);
            g.outSrt = (SendMessageW(g_chkSrt, BM_GETCHECK, 0, 0) == BST_CHECKED);
            g.outVtt = (SendMessageW(g_chkVtt, BM_GETCHECK, 0, 0) == BST_CHECKED);
            if (!g.outTxt && !g.outSrt && !g.outVtt){ g.outTxt = 1; SendMessageW(g_chkTxt, BM_SETCHECK, BST_CHECKED, 0); }
            GetWindowTextW(g_edOut, g.outDir, MAX_PATH);
            for (int i = 0; i < g.count; i++) if (g.jobs[i].state != 2) g.jobs[i].state = 0;
            lstrcpynW(g.status, T(S_WORKING), 512);
            JobStart();
            RefreshUI();
            return 0;
        case ID_ACT: ActivateDialog(); return 0;
        case ID_LANGBTN: g_uiLang = !g_uiLang; ApplyLanguage(); Layout(); RefreshUI(); return 0;
        case ID_CBLANG: g.lang = (int)SendMessageW(g_cbLang, CB_GETCURSEL, 0, 0); return 0;
        case ID_CBMODEL: g.model = (int)SendMessageW(g_cbModel, CB_GETCURSEL, 0, 0); return 0;
        case ID_BROWSE: {
            BROWSEINFOW bi; memset(&bi, 0, sizeof(bi));
            bi.hwndOwner = h; bi.lpszTitle = T(S_OUTDIR); bi.ulFlags = BIF_RETURNONLYFSDIRS | BIF_NEWDIALOGSTYLE;
            LPITEMIDLIST id = SHBrowseForFolderW(&bi);
            if (id){ WCHAR p[MAX_PATH]; if (SHGetPathFromIDListW(id, p)) SetWindowTextW(g_edOut, p); }
            return 0;
        }
        }
        return 0;
    case WM_APP_STATE: RefreshUI(); return 0;
    case (WM_APP_STATE + 1): RefreshUI(); return 0;
    case WM_CLOSE:
        if (g.running && MessageBoxW(h, L"Stop the current job?", APP_NAME, MB_YESNO | MB_ICONQUESTION) != IDYES) return 0;
        g.stopReq = 1;
        DestroyWindow(h);
        return 0;
    case WM_DESTROY: KillTimer(h, ID_TMR); PostQuitMessage(0); return 0;
    }
    return DefWindowProcW(h, m, w, l);
}

int Selftest(const WCHAR *file, const WCHAR *lang, const WCHAR *outdir, const WCHAR *report);

int WINAPI wWinMain(HINSTANCE hi, HINSTANCE prev, PWSTR cmd, int show)
{
    (void)prev; (void)cmd;
    int argc = 0;
    LPWSTR *argv = CommandLineToArgvW(GetCommandLineW(), &argc);
    if (argv){
        for (int i = 1; i < argc; i++){
            if (lstrcmpiW(argv[i], L"--selftest") == 0 && i + 4 < argc){
                int rc = Selftest(argv[i+1], argv[i+2], argv[i+3], argv[i+4]);
                LocalFree(argv);
                return rc;
            }
            if (lstrcmpiW(argv[i], L"--checklicense") == 0 && i + 1 < argc){
                int rc = CheckLicenseFile(argv[i+1]);
                LocalFree(argv);
                return rc;
            }
            if (lstrcmpiW(argv[i], L"--lang") == 0 && i + 1 < argc){
                g_uiLang = (lstrcmpiW(argv[i+1], L"ar") == 0) ? 1 : 0;
            }
        }
        LocalFree(argv);
    }
    INITCOMMONCONTROLSEX ic; ic.dwSize = sizeof(ic); ic.dwICC = ICC_LISTVIEW_CLASSES | ICC_PROGRESS_CLASS | ICC_STANDARD_CLASSES;
    InitCommonControlsEx(&ic);
    WNDCLASSEXW wc; memset(&wc, 0, sizeof(wc));
    wc.cbSize = sizeof(wc);
    wc.lpfnWndProc = WndProc;
    wc.hInstance = hi;
    wc.hCursor = LoadCursorW(NULL, IDC_ARROW);
    wc.hbrBackground = (HBRUSH)(COLOR_BTNFACE + 1);
    wc.lpszClassName = L"TsMain";
    wc.hIcon = LoadIconW(NULL, IDI_APPLICATION);
    RegisterClassExW(&wc);
    HWND h = CreateWindowExW(0, L"TsMain", T(S_TITLE_SHORT), WS_OVERLAPPEDWINDOW,
                             CW_USEDEFAULT, CW_USEDEFAULT, 960, 560, NULL, NULL, hi, NULL);
    if (!h) return 1;
    ShowWindow(h, show);
    UpdateWindow(h);
    MSG msg;
    while (GetMessageW(&msg, NULL, 0, 0) > 0){ TranslateMessage(&msg); DispatchMessageW(&msg); }
    return 0;
}
