#include "ts.h"
#include <shellapi.h>
#include <commdlg.h>
#include <stdio.h>

int  g_uiLang = 0;
HWND g_hwnd, g_list, g_btnAdd, g_btnRem, g_btnStart, g_btnAct, g_btnLang,
     g_cbLang, g_cbModel, g_chkTxt, g_chkSrt, g_chkVtt, g_edOut, g_btnBrowse,
     g_prog, g_status, g_lblTrial, g_lblHint;
HWND g_lblLang, g_lblModel, g_lblFmt, g_lblOut, g_btnClear;
HFONT g_font;
static int g_busyShown = 0;


static const WCHAR *STR[S_COUNT][2] = {
 /*S_TITLE*/      { L"Transcribe - offline audio and video to text", L"ترانسكرايب - تحويل الصوت والفيديو إلى نص بدون إنترنت" },
 /*S_ADD*/        { L"Add files...", L"إضافة ملفات..." },
 /*S_REMOVE*/     { L"Remove", L"إزالة" },
 /*S_CLEAR*/      { L"Clear list", L"تفريغ القائمة" },
 /*S_START*/      { L"Start", L"ابدأ" },
 /*S_STOP*/       { L"Stop", L"إيقاف" },
 /*S_LANG*/       { L"Language", L"اللغة" },
 /*S_LANGAUTO*/   { L"Auto detect", L"كشف تلقائي" },
 /*S_LANGEN*/     { L"English", L"إنجليزي" },
 /*S_LANGAR*/     { L"Arabic", L"عربي" },
 /*S_MODEL*/      { L"Model", L"الموديل" },
 /*S_MODEL_TINY*/ { L"Tiny - fastest", L"صغير - الأسرع" },
 /*S_MODEL_BASE*/ { L"Base - balanced", L"متوسط - متوازن" },
 /*S_MODEL_SMALL*/{ L"Small - most accurate", L"كبير - الأدق" },
 /*S_FORMATS*/    { L"Output", L"المخرجات" },
 /*S_OUTDIR*/     { L"Save to", L"الحفظ في" },
 /*S_BROWSE*/     { L"Browse...", L"اختيار..." },
 /*S_BESIDE*/     { L"Same folder as the file", L"نفس مجلد الملف" },
 /*S_TRIAL*/      { L"Trial: %d of %d minutes used", L"التجربة: %d من %d دقيقة" },
 /*S_ACTIVATE*/   { L"Activate", L"تفعيل" },
 /*S_ACTIVATED*/  { L"Licensed", L"مُفعّل" },
 /*S_DRAGHINT*/   { L"Drag audio or video files here, or use Add files", L"اسحب ملفات الصوت أو الفيديو هنا، أو استخدم إضافة ملفات" },
 /*S_COLFILE*/    { L"File", L"الملف" },
 /*S_COLDUR*/     { L"Duration", L"المدة" },
 /*S_COLSTAT*/    { L"Status", L"الحالة" },
 /*S_COLPROG*/    { L"Progress", L"التقدم" },
 /*S_ST_PENDING*/ { L"Waiting", L"في الانتظار" },
 /*S_ST_RUN*/     { L"Working", L"جاري" },
 /*S_ST_DONE*/    { L"Done", L"تم" },
 /*S_ST_ERR*/     { L"Error", L"خطأ" },
 /*S_READY*/      { L"Ready", L"جاهز" },
 /*S_WORKING*/    { L"Working...", L"جاري العمل..." },
 /*S_DONEALL*/    { L"Finished", L"انتهى" },
 /*S_STOPPED*/    { L"Stopped", L"متوقف" },
 /*S_NEEDKEY*/    { L"Enter your license key", L"أدخل مفتاح الترخيص" },
 /*S_BADKEY*/     { L"That key is not valid.", L"المفتاح غير صحيح." },
 /*S_KEYOK*/      { L"Activated. Thank you.", L"تم التفعيل. شكراً." },
 /*S_TRIALOVER*/  { L"Trial finished (10 minutes). Activate to continue.", L"انتهت التجربة (١٠ دقائق). فعّل البرنامج للمتابعة." },
 /*S_ENTERKEY*/   { L"License key", L"مفتاح الترخيص" },
 /*S_NOMODEL*/    { L"Model file missing in the models folder.", L"ملف الموديل غير موجود في مجلد models." },
 /*S_NOENGINE*/   { L"The engine folder is missing (ffmpeg / whisper-cli).", L"مجلد engine ناقص (ffmpeg / whisper-cli)." },
};

const WCHAR *T(int id){ return STR[id][g_uiLang]; }

static void FmtTrial(WCHAR *buf, int cap)
{
    int used = (int)(GetTrialSec() / 60.0 + 0.5);
    if (used > 10) used = 10;
    _snwprintf(buf, cap, T(S_TRIAL), used, 10);
}

void UpdateTrialLabel(void)
{
    if (!g_lblTrial) return;
    WCHAR b[256];
    if (IsLicensed()) lstrcpynW(b, T(S_ACTIVATED), 256);
    else FmtTrial(b, 256);
    SetWindowTextW(g_lblTrial, b);
    EnableWindow(g_btnAct, !IsLicensed());
}

void ApplyLanguage(void)
{
    LONG_PTR ex = GetWindowLongPtrW(g_hwnd, GWL_EXSTYLE);
    if (g_uiLang) ex |= WS_EX_LAYOUTRTL; else ex &= ~WS_EX_LAYOUTRTL;
    SetWindowLongPtrW(g_hwnd, GWL_EXSTYLE, ex);
    SetWindowTextW(g_hwnd, T(S_TITLE));
    SetWindowTextW(g_btnAdd, T(S_ADD));
    SetWindowTextW(g_btnRem, T(S_REMOVE));
    SetWindowTextW(g_btnClear, T(S_CLEAR));
    SetWindowTextW(g_btnStart, g.running ? T(S_STOP) : T(S_START));
    SetWindowTextW(g_btnAct, T(S_ACTIVATE));
    SetWindowTextW(g_lblLang, T(S_LANG));
    SetWindowTextW(g_lblModel, T(S_MODEL));
    SetWindowTextW(g_lblFmt, T(S_FORMATS));
    SetWindowTextW(g_lblOut, T(S_OUTDIR));
    SetWindowTextW(g_btnBrowse, T(S_BROWSE));
    SetWindowTextW(g_btnLang, g_uiLang ? L"EN" : L"AR");
    SetWindowTextW(g_lblHint, T(S_DRAGHINT));
    SetWindowTextW(g_chkTxt, L"TXT");
    SetWindowTextW(g_chkSrt, L"SRT");
    SetWindowTextW(g_chkVtt, L"VTT");
    /* combos */
    SendMessageW(g_cbLang, CB_RESETCONTENT, 0, 0);
    SendMessageW(g_cbLang, CB_ADDSTRING, 0, (LPARAM)T(S_LANGAUTO));
    SendMessageW(g_cbLang, CB_ADDSTRING, 0, (LPARAM)T(S_LANGEN));
    SendMessageW(g_cbLang, CB_ADDSTRING, 0, (LPARAM)T(S_LANGAR));
    SendMessageW(g_cbLang, CB_SETCURSEL, g.lang, 0);
    SendMessageW(g_cbModel, CB_RESETCONTENT, 0, 0);
    SendMessageW(g_cbModel, CB_ADDSTRING, 0, (LPARAM)T(S_MODEL_TINY));
    SendMessageW(g_cbModel, CB_ADDSTRING, 0, (LPARAM)T(S_MODEL_BASE));
    SendMessageW(g_cbModel, CB_ADDSTRING, 0, (LPARAM)T(S_MODEL_SMALL));
    SendMessageW(g_cbModel, CB_SETCURSEL, g.model, 0);
    /* list columns */
    LVCOLUMNW c; memset(&c, 0, sizeof(c)); c.mask = LVCF_TEXT | LVCF_WIDTH | LVCF_SUBITEM;
    c.iSubItem = 0; c.cx = 420; c.pszText = (LPWSTR)T(S_COLFILE);   SendMessageW(g_list, LVM_SETCOLUMNW, 0, (LPARAM)&c);
    c.iSubItem = 1; c.cx = 90;  c.pszText = (LPWSTR)T(S_COLDUR);   SendMessageW(g_list, LVM_SETCOLUMNW, 1, (LPARAM)&c);
    c.iSubItem = 2; c.cx = 130; c.pszText = (LPWSTR)T(S_COLSTAT);  SendMessageW(g_list, LVM_SETCOLUMNW, 2, (LPARAM)&c);
    c.iSubItem = 3; c.cx = 90;  c.pszText = (LPWSTR)T(S_COLPROG);  SendMessageW(g_list, LVM_SETCOLUMNW, 3, (LPARAM)&c);
    if (!g.running && g.status[0] == 0) lstrcpynW(g.status, T(S_READY), 512);
    UpdateTrialLabel();
    InvalidateRect(g_hwnd, NULL, TRUE);
}

void Layout(void)
{
    RECT r; GetClientRect(g_hwnd, &r);
    int w = r.right - r.left, y;
    if (w < 700) w = 700;
    MoveWindow(g_btnAdd, 14, 12, 140, 30, TRUE);
    MoveWindow(g_btnRem, 160, 12, 100, 30, TRUE);
    MoveWindow(g_btnClear, 266, 12, 120, 30, TRUE);
    MoveWindow(g_lblHint, 400, 20, w - 414, 20, TRUE);
    MoveWindow(g_list, 14, 50, w - 28, 290, TRUE);
    y = 352;
    MoveWindow(g_lblLang, 14, y, 160, 18, TRUE);
    MoveWindow(g_cbLang, 14, y + 20, 160, 220, TRUE);
    MoveWindow(g_lblModel, 190, y, 180, 18, TRUE);
    MoveWindow(g_cbModel, 190, y + 20, 180, 220, TRUE);
    MoveWindow(g_lblFmt, 386, y, 200, 18, TRUE);
    MoveWindow(g_chkTxt, 386, y + 22, 60, 22, TRUE);
    MoveWindow(g_chkSrt, 448, y + 22, 60, 22, TRUE);
    MoveWindow(g_chkVtt, 510, y + 22, 60, 22, TRUE);
    MoveWindow(g_lblOut, 586, y, 300, 18, TRUE);
    MoveWindow(g_edOut, 586, y + 20, w - 586 - 96, 24, TRUE);
    MoveWindow(g_btnBrowse, w - 90, y + 19, 76, 26, TRUE);
    MoveWindow(g_prog, 14, 408, w - 28, 18, TRUE);
    MoveWindow(g_status, 14, 430, w - 28, 20, TRUE);
    MoveWindow(g_btnStart, 14, 456, 150, 36, TRUE);
    MoveWindow(g_lblTrial, 180, 466, 300, 20, TRUE);
    MoveWindow(g_btnAct, 486, 458, 110, 32, TRUE);
    MoveWindow(g_btnLang, w - 74, 458, 60, 32, TRUE);
}

void RefreshList(void)
{
    ListView_DeleteAllItems(g_list);
    for (int i = 0; i < g.count; i++){
        LVITEMW it; memset(&it, 0, sizeof(it));
        it.mask = LVIF_TEXT; it.iItem = i;
        const WCHAR *b = wcsrchr(g.jobs[i].path, L'\\'); b = b ? b + 1 : g.jobs[i].path;
        it.pszText = (LPWSTR)b;
        ListView_InsertItem(g_list, &it);
        WCHAR d[32]; int m = (int)(g.jobs[i].dur / 60.0), s = (int)(g.jobs[i].dur) % 60;
        _snwprintf(d, 32, L"%d:%02d", m, s);
        ListView_SetItemText(g_list, i, 1, d);
        const WCHAR *st = T(S_ST_PENDING);
        if (g.jobs[i].state == 1) st = T(S_ST_RUN);
        else if (g.jobs[i].state == 2) st = T(S_ST_DONE);
        else if (g.jobs[i].state == 3) st = T(S_ST_ERR);
        ListView_SetItemText(g_list, i, 2, (LPWSTR)st);
        WCHAR p[16]; _snwprintf(p, 16, L"%d%%", g.jobs[i].state == 2 ? 100 : (g.jobs[i].state == 1 ? g.pct : 0));
        ListView_SetItemText(g_list, i, 3, p);
    }
}

void RefreshUI(void)
{
    RefreshList();
    int total = g.count ? g.count : 1;
    int done = 0;
    for (int i = 0; i < g.count; i++) if (g.jobs[i].state == 2) done++;
    int pct = (int)((done * 100 + (g.running ? g.pct : 0)) / total);
    if (pct > 100) pct = 100;
    SendMessageW(g_prog, PBM_SETPOS, pct, 0);
    SetWindowTextW(g_status, g.status[0] ? g.status : T(S_READY));
    SetWindowTextW(g_btnStart, g.running ? T(S_STOP) : T(S_START));
    EnableWindow(g_btnAdd, !g.running);
    EnableWindow(g_btnRem, !g.running);
    EnableWindow(g_btnClear, !g.running);
    EnableWindow(g_cbLang, !g.running);
    EnableWindow(g_cbModel, !g.running);
    UpdateTrialLabel();
}
