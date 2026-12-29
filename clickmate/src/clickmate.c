/* ClickMate 2.0 - portable auto clicker for Windows.
   Single file, no installer, no network, offline. English + Arabic.
   Built with mingw-w64:  x86_64-w64-mingw32-gcc -O2 -municode -mwindows */
#define WIN32_LEAN_AND_MEAN
#define _WIN32_WINNT 0x0601
#include <windows.h>
#include <shellapi.h>
#include <stdio.h>
#include <stdlib.h>
#include <wchar.h>
#include <time.h>
#include <stdarg.h>

#ifdef STORE_BUILD
#include "clickmatepro.h"
#endif

#define APP_NAME L"ClickMate"
#define APP_VER  L"2.0"
#define MAX_POINTS 40

#ifdef STORE_BUILD
static int g_pro = 0;
static HWND hBuy = NULL;
#endif

/* ---------- ids ---------- */
enum {
  ID_LANG = 100, ID_EDIT_MIN, ID_EDIT_MAX, ID_RATE, ID_CHK_RAND,
  ID_CHK_INF, ID_EDIT_REPEAT, ID_EDIT_COUNT,
  ID_EDIT_X, ID_EDIT_Y, ID_EDIT_WAIT, ID_BTN_ADD, ID_LIST,
  ID_CHK_POINTS, ID_BTN_UPDATE, ID_BTN_DEL, ID_BTN_CLEAR, ID_POINTS_HINT,
  ID_BTN_START, ID_LBL_STATUS, ID_LBL_CLICKS, ID_HOT_HINT,
  ID_COMBO, ID_BTN_SAVE, ID_BTN_SAVEAS, ID_BTN_DELPROF,
  ID_TITLE, ID_SUB, ID_BTN_SHARE,
#ifdef STORE_BUILD
  ID_BTN_BUY,
#endif
  ID_WAIT_FROM_LBL, ID_TO_LBL, ID_MS_LBL, ID_MS2_LBL, ID_RAND_LBL, ID_REPEAT_LBL,
  ID_INF_LBL, ID_CLICKS_LBL, ID_CD_LBL, ID_SEC_LBL, ID_X_LBL, ID_Y_LBL, ID_WAIT_LBL,
  ID_USEPTS_LBL,
  ID_HK_TOGGLE = 900, ID_HK_PANIC, ID_HK_CAPTURE
};

/* ---------- strings ---------- */
enum {
  S_TITLE, S_SUB, S_LANG, S_G_TIMING, S_WAIT_FROM, S_TO, S_MS, S_RATE, S_RAND,
  S_REPEAT, S_INF, S_CLICKS, S_COUNTDOWN, S_SEC, S_G_POINTS, S_X, S_Y, S_WAIT_AFTER,
  S_ADD_POINT, S_UPDATE, S_DELETE, S_CLEAR, S_USE_POINTS, S_POINTS_HINT, S_G_RUN,
  S_START, S_STOP, S_STATUS, S_STOPPED, S_RUNNING, S_COUNTING, S_CLICKS_N, S_HOT_HINT,
  S_G_PROFILE, S_SAVE, S_SAVEAS, S_DELPROF,
  S_HK_BUSY, S_NO_POINTS, S_PROFILE_SAVED, S_PROFILE_NEED_NAME, S_PROFILE_LOADED,
  S_DONE_N, S_POINT_FMT, S_ERR_WRITE, S_NAME_PROMPT, S_ASK_DELETE, S_APP_TITLE,
  S_STATUS_READY, S_SHARE, S_SHARE_TITLE,
#ifdef STORE_BUILD
  S_PRO_BUY, S_PRO_OWNED, S_PRO_HINT, S_PRO_ADD, S_HOT_HINT_SINGLE,
#endif
  S_COUNT
};

static const wchar_t *STR[S_COUNT][2] = {
  /* en, ar */
  {L"ClickMate", L"ClickMate"},
  {L"Portable auto clicker. Nothing to install. Nothing tracked.", L"أوتو كليكر محمول. من غير تثبيت ومن غير تتبّع."},
  {L"AR", L"EN"},
  {L"Timing", L"التوقيت"},
  {L"Wait between clicks", L"الفاصل بين النقرات"},
  {L"to", L"إلى"},
  {L"ms", L"مللي"},
  {L"about %.1f clicks / sec", L"حوالي %.1f نقرة / ثانية"},
  {L"Randomise the wait inside that range", L"فاصل عشوائي داخل المدى ده"},
  {L"Repeat", L"التكرار"},
  {L"until I stop it", L"لحد ما أوقفه"},
  {L"clicks", L"نقرة"},
  {L"Countdown before it starts", L"عدّ تنازلي قبل البدء"},
  {L"sec", L"ثانية"},
  {L"Click points", L"نقاط الضغط"},
  {L"X", L"س"},
  {L"Y", L"ص"},
  {L"wait after", L"انتظار بعدها"},
  {L"Add from cursor (F8)", L"أضف من المؤشر (F8)"},
  {L"Update selected", L"تعديل المحدد"},
  {L"Delete", L"حذف"},
  {L"Clear all", L"مسح الكل"},
  {L"Click the saved points in order (otherwise: click where the cursor is)", L"ينقر النقاط المحفوظة بالترتيب (وإلا: ينقر مكان المؤشر)"},
  {L"Each point keeps its own wait. With randomise on, each wait is ±20%.", L"كل نقطة ليها وقت انتظار. مع العشوائي، الوقت ±٢٠٪."},
  {L"Run", L"التشغيل"},
  {L"Start  (F6)", L"ابدأ  (F6)"},
  {L"Stop  (F6)", L"قف  (F6)"},
  {L"Status:", L"الحالة:"},
  {L"Stopped", L"واقف"},
  {L"Running", L"شغّال"},
  {L"starting in %d s", L"هيبدأ بعد %d ثانية"},
  {L"Clicks: %d", L"النقرات: %d"},
  {L"F6 start / stop   ·   F7 panic stop   ·   F8 add point   (all work from any window)", L"F6 بدء / إيقاف   ·   F7 إيقاف طارئ   ·   F8 إضافة نقطة   (كلها شغالة من أي نافذة)"},
  {L"Profile", L"ملف الإعدادات"},
  {L"Save", L"حفظ"},
  {L"Save as...", L"حفظ باسم..."},
  {L"Delete", L"حذف"},
  {L"%s is already taken by another program. Use the buttons, or close that program and reopen ClickMate.", L"المفتاح %s مستخدم في برنامج تاني. استخدم الأزرار، أو اقفل البرنامج التاني وافتح ClickMate تاني."},
  {L"No saved points yet. Press F8 to add the spot under the cursor.", L"مفيش نقاط محفوظة. اضغط F8 تضيف مكان المؤشر."},
  {L"Profile saved.", L"الإعدادات اتحفظت."},
  {L"Type a profile name first.", L"اكتب اسم ملف الإعدادات الأول."},
  {L"Profile loaded.", L"الإعدادات اتحمّلت."},
  {L"Done: %d clicks sent.", L"خلص: اتبعتت %d نقرة."},
  {L"%d)  %d, %d   ·   wait %d ms", L"%d)  %d، %d   ·   انتظار %d مللي"},
  {L"Could not write the profile file next to the program. Put ClickMate in a folder you can write to.", L"مش قادر أكتب ملف الإعدادات جنب البرنامج. حط ClickMate في فولدر تقدر تكتب فيه."},
  {L"Profile name", L"اسم ملف الإعدادات"},
  {L"Delete this profile?", L"تحذف ملف الإعدادات ده؟"},
  {L"ClickMate 2.0", L"ClickMate 2.0"},
  {L"Ready.", L"جاهز."},
  {L"Share", L"شارك"},
  {L"Link copied to the clipboard:\n%s\n\nSend it to anyone who needs a portable auto clicker.", L"اللينك اتنسخ:\n%s\n\nابعته لأي حد محتاج أوتو كليكر محمول."},
#ifdef STORE_BUILD
  {L"Get Pro", L"احصل على Pro"},
  {L"Pro owned", L"Pro مفعّل"},
  {L"One point is free. Pro unlocks multiple points, per-point delays, and saved profiles.", L"نقطة واحدة مجانية. Pro يفتح نقاطًا متعددة وانتظارًا لكل نقطة وبروفايلات محفوظة."},
  {L"Add another point (Pro)", L"أضف نقطة أخرى (Pro)"},
  {L"F6 start / stop   ·   F7 panic stop   ·   F8 set or move the one free point.", L"F6 بدء / إيقاف   ·   F7 إيقاف طارئ   ·   F8 تحديد أو تحريك النقطة المجانية."}
#endif
};

static int g_lang = 0;   /* 0 = en, 1 = ar */
#define T(id) STR[(id)][g_lang]
#define RTL() (g_lang == 1)

/* ---------- settings ---------- */
typedef struct { int x, y, wait; } Point;

static struct {
  int interval_min, interval_max, randomise, infinite, repeat, countdown, use_points, npoints;
  Point pts[MAX_POINTS];
  wchar_t profile[64];
} S;

#ifdef STORE_BUILD
static int PointCountForEngine(void) {
  if (g_pro != 1 && S.npoints > 1) return 1;
  return S.npoints;
}
#define CM_POINT_COUNT() PointCountForEngine()
#else
#define CM_POINT_COUNT() S.npoints
#endif

static HWND hMain, hLang, hShare, hMin, hMax, hRate, hRand, hInf, hRepeat, hCount,
    hX, hY, hWait, hAdd, hList, hUsePts, hUpd, hDel, hClear, hPtsHint,
    hStart, hStatus, hClicks, hHot, hCombo, hSave, hDelProf,
    hTitle, hSub;

static HFONT fTitle, fNorm, fSmall, fBig;
static HBRUSH bBg;
static int CARDW = 560;

/* engine state */
static volatile LONG g_stop = 0, g_running = 0;
static int g_clicks = 0;
static HANDLE g_thread = NULL;
static FILE *g_logf = NULL;

static void Log(const char *fmt, ...) {
  if (!g_logf) return;
  va_list ap; va_start(ap, fmt); vfprintf(g_logf, fmt, ap); va_end(ap);
  fputc('\n', g_logf); fflush(g_logf);
}

/* ---------- small helpers ---------- */

static int GetInt(HWND h, int def) {
  wchar_t b[32] = {0};
  GetWindowTextW(h, b, 31);
  int v = _wtoi(b);
  return (b[0] == 0 || v < 0) ? def : v;
}

static void SetInt(HWND h, int v) {
  wchar_t b[32]; _snwprintf(b, 31, L"%d", v); SetWindowTextW(h, b);
}

static unsigned int g_seed = 1;
static unsigned int RndNext(void) {
  g_seed ^= g_seed << 13; g_seed ^= g_seed >> 17; g_seed ^= g_seed << 5;
  return g_seed;
}
static int RndRange(int lo, int hi) {
  if (hi <= lo) return lo;
  return lo + (int)(RndNext() % (unsigned)(hi - lo + 1));
}

/* sleep in short slices so Stop/Panic reacts immediately */
static void SleepStop(int ms) {
  while (ms > 0 && !g_stop) {
    int slice = ms > 10 ? 10 : ms;
    Sleep(slice);
    ms -= slice;
  }
}

static int WaitForStop(int ms) { SleepStop(ms); return g_stop != 0; }

/* click at a point; never on our own window */
static int ClickAt(int x, int y, int useCursor) {
  POINT p;
  if (useCursor) GetCursorPos(&p); else { p.x = x; p.y = y; }
  HWND under = WindowFromPoint(p);
  DWORD pid = 0;
  if (under) GetWindowThreadProcessId(under, &pid);
  if (pid == GetCurrentProcessId()) return 0;   /* never click ourselves */
  if (!useCursor) SetCursorPos(p.x, p.y);
  INPUT in[2];
  ZeroMemory(in, sizeof(in));
  in[0].type = INPUT_MOUSE; in[0].mi.dwFlags = MOUSEEVENTF_LEFTDOWN;
  in[1].type = INPUT_MOUSE; in[1].mi.dwFlags = MOUSEEVENTF_LEFTUP;
  SendInput(2, in, sizeof(INPUT));
  return 1;
}

static void PostStatus(int clicks, int state) {
  if (hMain) PostMessageW(hMain, WM_APP + 1, (WPARAM)clicks, (LPARAM)state);
}
/* state: 0 stopped, 1 running, 2 counting down */

static DWORD WINAPI EngineThread(LPVOID arg) {
  (void)arg;
  int target = S.infinite ? 0 : S.repeat;
  if (target <= 0 && !S.infinite) target = 0;
  int sent = 0;
  for (int i = S.countdown; i > 0 && !g_stop; i--) {
    PostStatus(sent, 1000 + i);   /* 1000+n = countdown with n seconds left */
    if (WaitForStop(1000)) break;
  }
  PostStatus(sent, 1);
  while (!g_stop) {
    if (S.use_points && CM_POINT_COUNT() > 0) {
      for (int i = 0; i < CM_POINT_COUNT() && !g_stop; i++) {
        if (ClickAt(S.pts[i].x, S.pts[i].y, 0)) sent++;
        PostStatus(sent, 1);
        if (target && sent >= target) goto done;
        int w;
#ifdef STORE_BUILD
        if (g_pro != 1) {
          w = S.randomise ? RndRange(S.interval_min, S.interval_max) : S.interval_min;
        } else
#endif
        {
          w = S.pts[i].wait;
          if (S.randomise) w = (int)(w * (0.8 + 0.4 * ((RndNext() % 1000) / 1000.0)));
        }
        if (w < 1) w = 1;
        if (WaitForStop(w)) goto done;
      }
    } else {
      if (ClickAt(0, 0, 1)) sent++;
      PostStatus(sent, 1);
      if (target && sent >= target) goto done;
      int w = S.randomise ? RndRange(S.interval_min, S.interval_max) : S.interval_min;
      if (w < 1) w = 1;
      if (WaitForStop(w)) goto done;
    }
  }
done:
  InterlockedExchange(&g_running, 0);
  g_stop = 0;
  PostStatus(sent, 0);
  return 0;
}

static void StartEngine(void) {
  if (InterlockedCompareExchange(&g_running, 1, 0) != 0) return;
  g_stop = 0;
  g_clicks = 0;
  g_seed = (unsigned int)time(NULL) ^ (unsigned int)GetTickCount();
  if (g_seed == 0) g_seed = 12345;
  if (g_thread) { CloseHandle(g_thread); g_thread = NULL; }
  g_thread = CreateThread(NULL, 0, EngineThread, NULL, 0, NULL);
  SetWindowTextW(hStart, T(S_STOP));
}

static void StopEngine(void) {
  g_stop = 1;
  SetWindowTextW(hStart, T(S_START));
}

/* ---------- profile file ---------- */
static void ProfilePath(wchar_t *out, int n) {
  wchar_t exe[MAX_PATH];
  GetModuleFileNameW(NULL, exe, MAX_PATH);
  wchar_t *slash = wcsrchr(exe, L'\\');
  if (slash) *slash = 0;
  _snwprintf(out, n, L"%s\\ClickMate-profiles.ini", exe);
}

static void ListProfiles(void) {
  wchar_t path[MAX_PATH], line[256], name[64];
  SendMessageW(hCombo, CB_RESETCONTENT, 0, 0);
  ProfilePath(path, MAX_PATH);
  FILE *f = _wfopen(path, L"rt");
  if (!f) return;
  while (fgetws(line, 256, f)) {
    if (wcsncmp(line, L"[profile:", 9) == 0) {
      wchar_t *e = wcschr(line, L']');
      if (e) {
        *e = 0;
        wcsncpy(name, line + 9, 63); name[63] = 0;
        SendMessageW(hCombo, CB_ADDSTRING, 0, (LPARAM)name);
      }
    }
  }
  fclose(f);
}

static void ReadProfile(const wchar_t *name) {
  wchar_t path[MAX_PATH], line[512], cur[64] = L"";
  ProfilePath(path, MAX_PATH);
  FILE *f = _wfopen(path, L"rt");
  if (!f) return;
  S.npoints = 0;
  while (fgetws(line, 512, f)) {
    if (wcsncmp(line, L"[profile:", 9) == 0) {
      wchar_t *e = wcschr(line, L']');
      if (e) { *e = 0; wcsncpy(cur, line + 9, 63); cur[63] = 0; }
      continue;
    }
    if (_wcsicmp(cur, name) != 0) continue;
    wchar_t *eq = wcschr(line, L'=');
    if (!eq) continue;
    *eq = 0;
    wchar_t *k = line, *v = eq + 1;
    while (*v == L' ') v++;
    size_t L = wcslen(v); while (L && (v[L-1] == L'\n' || v[L-1] == L'\r')) v[--L] = 0;
    if (!wcscmp(k, L"min")) S.interval_min = _wtoi(v);
    else if (!wcscmp(k, L"max")) S.interval_max = _wtoi(v);
    else if (!wcscmp(k, L"randomise")) S.randomise = _wtoi(v);
    else if (!wcscmp(k, L"infinite")) S.infinite = _wtoi(v);
    else if (!wcscmp(k, L"repeat")) S.repeat = _wtoi(v);
    else if (!wcscmp(k, L"countdown")) S.countdown = _wtoi(v);
    else if (!wcscmp(k, L"use_points")) S.use_points = _wtoi(v);
    else if (wcsncmp(k, L"point", 5) == 0 && S.npoints < MAX_POINTS) {
      int x = 0, y = 0, w = 300;
      swscanf(v, L"%d,%d,%d", &x, &y, &w);
      S.pts[S.npoints].x = x; S.pts[S.npoints].y = y; S.pts[S.npoints].wait = w;
      S.npoints++;
    }
  }
  fclose(f);
  wcsncpy(S.profile, name, 63); S.profile[63] = 0;
}

/* ---------- layout ---------- */
typedef struct { HWND h; int x, y, w, hh; } LItem;
static LItem LI[80];
static int nLI = 0;

static void AddL(HWND h, int x, int y, int w, int hh) {
  if (!h || nLI >= 80) return;
  LI[nLI].h = h; LI[nLI].x = x; LI[nLI].y = y; LI[nLI].w = w; LI[nLI].hh = hh;
  nLI++;
}

static void ApplyLayout(void) {
  for (int i = 0; i < nLI; i++) {
    int x = RTL() ? (CARDW - LI[i].x - LI[i].w) : LI[i].x;
    SetWindowPos(LI[i].h, NULL, x, LI[i].y, LI[i].w, LI[i].hh,
                 SWP_NOZORDER | SWP_NOACTIVATE);
  }
  /* right-align text of statics and edits in Arabic */
  for (int i = 0; i < nLI; i++) {
    wchar_t cls[16]; GetClassNameW(LI[i].h, cls, 16);
    LONG st = GetWindowLongW(LI[i].h, GWL_STYLE);
    if (LI[i].h == hRate) continue;
    if (!_wcsicmp(cls, L"Static")) {
      st &= ~(SS_LEFT | SS_RIGHT | SS_CENTER);
      st |= RTL() ? SS_RIGHT : SS_LEFT;
      SetWindowLongW(LI[i].h, GWL_STYLE, st);
    } else if (!_wcsicmp(cls, L"Edit")) {
      st &= ~ES_LEFT; st |= RTL() ? ES_RIGHT : ES_LEFT;
      SetWindowLongW(LI[i].h, GWL_STYLE, st);
    }
  }
  InvalidateRect(hMain, NULL, TRUE);
}

static HWND Mk(const wchar_t *cls, DWORD style, int id, const wchar_t *txt, HFONT f) {
  HWND h = CreateWindowExW(0, cls, txt, WS_CHILD | WS_VISIBLE | style,
                           0, 0, 10, 10, hMain, (HMENU)(INT_PTR)id,
                           GetModuleHandleW(NULL), NULL);
  SendMessageW(h, WM_SETFONT, (WPARAM)f, TRUE);
  return h;
}

static void RefreshRate(void) {
  int lo = GetInt(hMin, 100), hi = GetInt(hMax, lo);
  if (hi < lo) hi = lo;
  double r = lo > 0 ? 1000.0 / ((lo + hi) / 2.0) : 0;
  wchar_t b[96]; _snwprintf(b, 95, T(S_RATE), r);
  SetWindowTextW(hRate, b);
}

static void RefreshPoints(void) {
  SendMessageW(hList, LB_RESETCONTENT, 0, 0);
  for (int i = 0; i < S.npoints; i++) {
    wchar_t b[128];
    _snwprintf(b, 127, T(S_POINT_FMT), i + 1, S.pts[i].x, S.pts[i].y, S.pts[i].wait);
    SendMessageW(hList, LB_ADDSTRING, 0, (LPARAM)b);
  }
  if (S.npoints == 0) {
    SendMessageW(hList, LB_ADDSTRING, 0, (LPARAM)T(S_NO_POINTS));
    EnableWindow(hUpd, FALSE); EnableWindow(hDel, FALSE); EnableWindow(hClear, FALSE);
  } else {
    EnableWindow(hUpd, TRUE); EnableWindow(hDel, TRUE); EnableWindow(hClear, TRUE);
  }
}

static void LoadUI(void) {
  SetInt(hMin, S.interval_min); SetInt(hMax, S.interval_max);
  CheckDlgButton(hMain, ID_CHK_RAND, S.randomise ? BST_CHECKED : BST_UNCHECKED);
  CheckDlgButton(hMain, ID_CHK_INF, S.infinite ? BST_CHECKED : BST_UNCHECKED);
  SetInt(hRepeat, S.repeat); SetInt(hCount, S.countdown);
  CheckDlgButton(hMain, ID_CHK_POINTS, S.use_points ? BST_CHECKED : BST_UNCHECKED);
  EnableWindow(hRepeat, !S.infinite);
  RefreshRate(); RefreshPoints();
}

static void SaveUI(void) {
  S.interval_min = GetInt(hMin, 100);
  S.interval_max = GetInt(hMax, S.interval_min);
  if (S.interval_max < S.interval_min) S.interval_max = S.interval_min;
  if (S.interval_min < 1) S.interval_min = 1;
  S.randomise = IsDlgButtonChecked(hMain, ID_CHK_RAND) == BST_CHECKED;
  S.infinite = IsDlgButtonChecked(hMain, ID_CHK_INF) == BST_CHECKED;
  S.repeat = GetInt(hRepeat, 10); if (S.repeat < 1) S.repeat = 1;
  S.countdown = GetInt(hCount, 0); if (S.countdown < 0) S.countdown = 0;
  if (S.countdown > 60) S.countdown = 60;
  S.use_points = IsDlgButtonChecked(hMain, ID_CHK_POINTS) == BST_CHECKED;
#ifdef STORE_BUILD
  if (g_pro != 1 && S.npoints == 0) S.use_points = 0;
#endif
}

static void SetStatusText(int clicks, int state);

#ifdef STORE_BUILD
static void ApplyProLock(void) {
  int pro = (g_pro == 1);
  EnableWindow(hList, pro);
  EnableWindow(hX, pro);
  EnableWindow(hY, pro);
  EnableWindow(hWait, pro);
  EnableWindow(hUpd, pro);
  EnableWindow(hDel, pro);
  EnableWindow(hClear, pro);
  EnableWindow(hAdd, TRUE);
  EnableWindow(hUsePts, pro || S.npoints > 0);
  EnableWindow(hCombo, pro);
  EnableWindow(hSave, pro);
  EnableWindow(hDelProf, pro);
  if (!pro && S.npoints == 0) {
    CheckDlgButton(hMain, ID_CHK_POINTS, BST_UNCHECKED);
    S.use_points = 0;
  }
  if (hBuy) {
    SetWindowTextW(hBuy, T(pro ? S_PRO_OWNED : S_PRO_BUY));
    EnableWindow(hBuy, pro ? FALSE : TRUE);
  }
  if (hAdd) SetWindowTextW(hAdd, T(!pro && S.npoints > 0 ? S_PRO_ADD : S_ADD_POINT));
  if (hHot) SetWindowTextW(hHot, T(pro ? S_HOT_HINT : S_HOT_HINT_SINGLE));
  if (hPtsHint) SetWindowTextW(hPtsHint, T(pro ? S_POINTS_HINT : S_PRO_HINT));
}
#endif

static void ApplyLang(void) {
  SetWindowTextW(hMain, T(S_APP_TITLE));
  SetWindowTextW(hTitle, T(S_TITLE));
  SetWindowTextW(hSub, T(S_SUB));
  SetWindowTextW(hLang, T(S_LANG));
  SetWindowTextW(hShare, T(S_SHARE));
#ifdef STORE_BUILD
  if (hBuy) SetWindowTextW(hBuy, T(g_pro == 1 ? S_PRO_OWNED : S_PRO_BUY));
#endif
  /* group boxes carry their captions */
  HWND g1 = GetDlgItem(hMain, 200), g2 = GetDlgItem(hMain, 201), g3 = GetDlgItem(hMain, 202), g4 = GetDlgItem(hMain, 203);
  SetWindowTextW(g1, T(S_G_TIMING)); SetWindowTextW(g2, T(S_G_POINTS));
  SetWindowTextW(g3, T(S_G_RUN));    SetWindowTextW(g4, T(S_G_PROFILE));
  SetWindowTextW(GetDlgItem(hMain, ID_WAIT_FROM_LBL), T(S_WAIT_FROM));
  SetWindowTextW(GetDlgItem(hMain, ID_TO_LBL), T(S_TO));
  SetWindowTextW(GetDlgItem(hMain, ID_MS_LBL), T(S_MS));
  SetWindowTextW(GetDlgItem(hMain, ID_MS2_LBL), T(S_MS));
  SetWindowTextW(hRand, T(S_RAND));
  SetWindowTextW(GetDlgItem(hMain, ID_REPEAT_LBL), T(S_REPEAT));
  SetWindowTextW(hInf, T(S_INF));
  SetWindowTextW(GetDlgItem(hMain, ID_CLICKS_LBL), T(S_CLICKS));
  SetWindowTextW(GetDlgItem(hMain, ID_CD_LBL), T(S_COUNTDOWN));
  SetWindowTextW(GetDlgItem(hMain, ID_SEC_LBL), T(S_SEC));
  SetWindowTextW(GetDlgItem(hMain, ID_X_LBL), T(S_X));
  SetWindowTextW(GetDlgItem(hMain, ID_Y_LBL), T(S_Y));
  SetWindowTextW(GetDlgItem(hMain, ID_WAIT_LBL), T(S_WAIT_AFTER));
  SetWindowTextW(hAdd, T(S_ADD_POINT));
  SetWindowTextW(hUpd, T(S_UPDATE));
  SetWindowTextW(hDel, T(S_DELETE));
  SetWindowTextW(hClear, T(S_CLEAR));
  SetWindowTextW(hUsePts, T(S_USE_POINTS));
  SetWindowTextW(hPtsHint, T(S_POINTS_HINT));
  SetStatusText(g_clicks, g_running ? 1 : 0);
  SetWindowTextW(hHot, T(S_HOT_HINT));
  SetWindowTextW(hSave, T(S_SAVE));
  SetWindowTextW(hDelProf, T(S_DELPROF));
  SetWindowTextW(hStart, (g_running ? T(S_STOP) : T(S_START)));
  wchar_t b[64]; _snwprintf(b, 63, T(S_CLICKS_N), g_clicks);
  SetWindowTextW(hClicks, b);
  RefreshRate(); RefreshPoints();
#ifdef STORE_BUILD
  ApplyProLock();
#endif
  ApplyLayout();
}

/* ---------- UI ---------- */
static void CreateUI(void) {
  hTitle = Mk(L"Static", SS_LEFT, ID_TITLE, T(S_TITLE), fTitle);
  hSub   = Mk(L"Static", SS_LEFT, ID_SUB, T(S_SUB), fSmall);
  hLang  = Mk(L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_LANG, T(S_LANG), fNorm);
  hShare = Mk(L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_BTN_SHARE, T(S_SHARE), fNorm);
#ifdef STORE_BUILD
  hBuy = Mk(L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_BTN_BUY, T(S_PRO_BUY), fNorm);
#endif

  HWND g1 = Mk(L"BUTTON", BS_GROUPBOX, 200, T(S_G_TIMING), fNorm);
  HWND l1 = Mk(L"Static", SS_LEFT, ID_WAIT_FROM_LBL, T(S_WAIT_FROM), fNorm);
  hMin = Mk(L"EDIT", ES_NUMBER | WS_BORDER | WS_TABSTOP, ID_EDIT_MIN, L"100", fNorm);
  HWND l2 = Mk(L"Static", SS_LEFT, ID_TO_LBL, T(S_TO), fNorm);
  hMax = Mk(L"EDIT", ES_NUMBER | WS_BORDER | WS_TABSTOP, ID_EDIT_MAX, L"100", fNorm);
  HWND l3 = Mk(L"Static", SS_LEFT, ID_MS_LBL, T(S_MS), fNorm);
  hRate = Mk(L"Static", SS_RIGHT, ID_RATE, L"", fSmall);
  hRand = Mk(L"BUTTON", BS_AUTOCHECKBOX | WS_TABSTOP, ID_CHK_RAND, T(S_RAND), fNorm);
  HWND l4 = Mk(L"Static", SS_LEFT, ID_REPEAT_LBL, T(S_REPEAT), fNorm);
  hInf  = Mk(L"BUTTON", BS_AUTOCHECKBOX | WS_TABSTOP, ID_CHK_INF, T(S_INF), fNorm);
  hRepeat = Mk(L"EDIT", ES_NUMBER | WS_BORDER | WS_TABSTOP, ID_EDIT_REPEAT, L"10", fNorm);
  HWND l5 = Mk(L"Static", SS_LEFT, ID_CLICKS_LBL, T(S_CLICKS), fNorm);
  HWND l6 = Mk(L"Static", SS_LEFT, ID_CD_LBL, T(S_COUNTDOWN), fNorm);
  hCount = Mk(L"EDIT", ES_NUMBER | WS_BORDER | WS_TABSTOP, ID_EDIT_COUNT, L"3", fNorm);
  HWND l7 = Mk(L"Static", SS_LEFT, ID_SEC_LBL, T(S_SEC), fNorm);

  HWND g2 = Mk(L"BUTTON", BS_GROUPBOX, 201, T(S_G_POINTS), fNorm);
  HWND lx = Mk(L"Static", SS_LEFT, ID_X_LBL, T(S_X), fNorm);
  hX = Mk(L"EDIT", ES_NUMBER | WS_BORDER | WS_TABSTOP, ID_EDIT_X, L"0", fNorm);
  HWND ly = Mk(L"Static", SS_LEFT, ID_Y_LBL, T(S_Y), fNorm);
  hY = Mk(L"EDIT", ES_NUMBER | WS_BORDER | WS_TABSTOP, ID_EDIT_Y, L"0", fNorm);
  HWND lw = Mk(L"Static", SS_LEFT, ID_WAIT_LBL, T(S_WAIT_AFTER), fNorm);
  hWait = Mk(L"EDIT", ES_NUMBER | WS_BORDER | WS_TABSTOP, ID_EDIT_WAIT, L"300", fNorm);
  HWND l8 = Mk(L"Static", SS_LEFT, ID_MS2_LBL, T(S_MS), fNorm);
  hAdd = Mk(L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_BTN_ADD, T(S_ADD_POINT), fNorm);
  hList = Mk(L"LISTBOX", LBS_NOTIFY | WS_BORDER | WS_VSCROLL | WS_TABSTOP, ID_LIST, L"", fNorm);
  hUsePts = Mk(L"BUTTON", BS_AUTOCHECKBOX | WS_TABSTOP, ID_CHK_POINTS, T(S_USE_POINTS), fNorm);
  hUpd = Mk(L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_BTN_UPDATE, T(S_UPDATE), fNorm);
  hDel = Mk(L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_BTN_DEL, T(S_DELETE), fNorm);
  hClear = Mk(L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_BTN_CLEAR, T(S_CLEAR), fNorm);
  hPtsHint = Mk(L"Static", SS_LEFT, ID_POINTS_HINT, T(S_POINTS_HINT), fSmall);

  HWND g3 = Mk(L"BUTTON", BS_GROUPBOX, 202, T(S_G_RUN), fNorm);
  hStart = Mk(L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_BTN_START, T(S_START), fBig);
  hStatus = Mk(L"Static", SS_LEFT, ID_LBL_STATUS, T(S_STATUS), fNorm);
  hClicks = Mk(L"Static", SS_LEFT, ID_LBL_CLICKS, L"", fNorm);
  hHot = Mk(L"Static", SS_LEFT, ID_HOT_HINT, T(S_HOT_HINT), fSmall);

  HWND g4 = Mk(L"BUTTON", BS_GROUPBOX, 203, T(S_G_PROFILE), fNorm);
  hCombo = Mk(L"COMBOBOX", CBS_DROPDOWN | WS_VSCROLL | WS_TABSTOP, ID_COMBO, L"", fNorm);
  hSave = Mk(L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_BTN_SAVE, T(S_SAVE), fNorm);
  hDelProf = Mk(L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_BTN_DELPROF, T(S_DELPROF), fNorm);

  /* geometry (LTR base; mirrored for Arabic) */
  AddL(hTitle, 24, 16, 240, 30);
  AddL(hLang, 470, 16, 66, 30);
  AddL(hShare, 392, 16, 70, 30);
#ifdef STORE_BUILD
  AddL(hBuy, 270, 16, 116, 30);
#endif
  AddL(hSub, 24, 50, 500, 20);

  AddL(g1, 16, 84, 528, 140);
  AddL(l1, 32, 112, 144, 20);   AddL(hMin, 180, 108, 64, 24);
  AddL(l2, 252, 112, 20, 20);   AddL(hMax, 276, 108, 64, 24);
  AddL(l3, 348, 112, 26, 20);   AddL(hRate, 376, 112, 150, 20);
  AddL(hRand, 32, 140, 300, 22);
  AddL(l4, 32, 172, 60, 20);    AddL(hInf, 96, 168, 112, 22);
  AddL(hRepeat, 212, 168, 64, 24); AddL(l5, 284, 172, 52, 20);
  AddL(l6, 32, 200, 190, 20);   AddL(hCount, 230, 196, 52, 24); AddL(l7, 290, 200, 34, 20);

  AddL(g2, 16, 232, 528, 250);
  AddL(lx, 32, 258, 14, 20);    AddL(hX, 48, 254, 52, 24);
  AddL(ly, 108, 258, 14, 20);   AddL(hY, 124, 254, 52, 24);
  AddL(lw, 184, 258, 82, 20);   AddL(hWait, 268, 254, 56, 24);
  AddL(l8, 330, 258, 26, 20);   AddL(hAdd, 360, 253, 170, 26);
  AddL(hList, 32, 288, 498, 112);
  AddL(hUsePts, 32, 404, 460, 22);
  AddL(hUpd, 32, 428, 124, 26); AddL(hDel, 164, 428, 90, 26); AddL(hClear, 262, 428, 100, 26);
  AddL(hPtsHint, 32, 456, 480, 20);

  AddL(g3, 16, 490, 528, 112);
  AddL(hStart, 32, 512, 220, 48);
  AddL(hStatus, 268, 516, 150, 20);
  AddL(hClicks, 268, 544, 240, 20);
  AddL(hHot, 32, 572, 500, 20);

  AddL(g4, 16, 610, 528, 74);
  AddL(hCombo, 32, 634, 250, 200);
  AddL(hSave, 292, 634, 80, 26);
  AddL(hDelProf, 380, 634, 90, 26);

  ApplyLayout();
  LoadUI();
}

/* ---------- profile file, full rewrite ---------- */
#define INI_MAXLINES 3000
static wchar_t *iniLines[INI_MAXLINES];
static int iniCount;

static void IniFree(void) {
  for (int i = 0; i < iniCount; i++) free(iniLines[i]);
  iniCount = 0;
}

static void IniLoad(void) {
  IniFree();
  wchar_t path[MAX_PATH]; ProfilePath(path, MAX_PATH);
  FILE *f = _wfopen(path, L"rt");
  if (!f) return;
  wchar_t buf[512];
  while (fgetws(buf, 512, f) && iniCount < INI_MAXLINES) {
    size_t L = wcslen(buf);
    while (L && (buf[L-1] == L'\n' || buf[L-1] == L'\r')) buf[--L] = 0;
    iniLines[iniCount++] = _wcsdup(buf);
  }
  fclose(f);
}

static int IsProfileHeader(const wchar_t *l, const wchar_t *name) {
  wchar_t tag[80]; _snwprintf(tag, 79, L"[profile:%s]", name);
  return _wcsicmp(l, tag) == 0;
}

/* write the whole ini: [general] last=..., every other profile block, then this one */
static int WriteProfile(const wchar_t *name, int dropOnly) {
  IniLoad();
  wchar_t path[MAX_PATH], tmp[MAX_PATH];
  ProfilePath(path, MAX_PATH);
  _snwprintf(tmp, MAX_PATH, L"%s.tmp", path);
  FILE *out = _wfopen(tmp, L"wt");
  if (!out) { IniFree(); return 0; }
  if (!dropOnly) fwprintf(out, L"[general]\nlast=%ls\n", name);
  int skipping = 0;
  for (int i = 0; i < iniCount; i++) {
    wchar_t *l = iniLines[i];
    if (l[0] == L'[') {
      skipping = IsProfileHeader(l, name) || !_wcsicmp(l, L"[general]");
      if (skipping) continue;
    } else if (skipping) continue;
    if (!_wcsicmp(l, L"[general]")) continue;
    fwprintf(out, L"%ls\n", l);
  }
  if (!dropOnly) {
    fwprintf(out, L"[profile:%ls]\n", name);
    fwprintf(out, L"min=%d\nmax=%d\nrandomise=%d\ninfinite=%d\nrepeat=%d\ncountdown=%d\nuse_points=%d\n",
             S.interval_min, S.interval_max, S.randomise, S.infinite, S.repeat, S.countdown, S.use_points);
    for (int i = 0; i < S.npoints; i++)
      fwprintf(out, L"point%d=%d,%d,%d\n", i, S.pts[i].x, S.pts[i].y, S.pts[i].wait);
  }
  fclose(out);
  IniFree();
  _wremove(path);
  if (_wrename(tmp, path) != 0) return 0;
  return 1;
}

static void ReadLastProfile(wchar_t *out, int n) {
  out[0] = 0;
  IniLoad();
  int inGeneral = 0;
  for (int i = 0; i < iniCount; i++) {
    wchar_t *l = iniLines[i];
    if (l[0] == L'[') { inGeneral = !_wcsicmp(l, L"[general]"); continue; }
    if (inGeneral && !wcsncmp(l, L"last=", 5)) { wcsncpy(out, l + 5, n - 1); out[n-1] = 0; }
  }
  IniFree();
}

/* ---------- screenshots ---------- */
static int SaveHwndBmp(HWND h, const wchar_t *path) {
  RECT r; GetWindowRect(h, &r);
  int w = r.right - r.left, hh = r.bottom - r.top;
  if (w <= 0 || hh <= 0) return 0;
  HDC sdc = GetDC(h);
  HDC mdc = CreateCompatibleDC(sdc);
  HBITMAP bmp = CreateCompatibleBitmap(sdc, w, hh);
  HGDIOBJ old = SelectObject(mdc, bmp);
  int ok = PrintWindow(h, mdc, 2);
  SelectObject(mdc, old);
  BITMAPINFO bi; ZeroMemory(&bi, sizeof(bi));
  bi.bmiHeader.biSize = sizeof(BITMAPINFOHEADER);
  bi.bmiHeader.biWidth = w; bi.bmiHeader.biHeight = hh;
  bi.bmiHeader.biPlanes = 1; bi.bmiHeader.biBitCount = 32; bi.bmiHeader.biCompression = BI_RGB;
  int stride = w * 4;
  unsigned char *buf = (unsigned char *)malloc(stride * hh);
  int got = GetDIBits(mdc, bmp, 0, hh, buf, &bi, DIB_RGB_COLORS);
  if (got > 0) for (int i = 3; i < stride * hh; i += 4) buf[i] = 255;
  int wrote = 0;
  if (got > 0) {
    FILE *f = _wfopen(path, L"wb");
    if (f) {
      unsigned int fsz = 54 + stride * hh;
      unsigned char hd[54] = {'B','M',0,0,0,0,0,0,0,0,54,0,0,0,40,0,0,0};
      hd[2] = (unsigned char)(fsz & 255); hd[3] = (unsigned char)((fsz >> 8) & 255);
      hd[4] = (unsigned char)((fsz >> 16) & 255); hd[5] = (unsigned char)((fsz >> 24) & 255);
      hd[18] = (unsigned char)(w & 255); hd[19] = (unsigned char)((w >> 8) & 255);
      hd[20] = (unsigned char)((w >> 16) & 255); hd[21] = (unsigned char)((w >> 24) & 255);
      hd[22] = (unsigned char)(hh & 255); hd[23] = (unsigned char)((hh >> 8) & 255);
      hd[24] = (unsigned char)((hh >> 16) & 255); hd[25] = (unsigned char)((hh >> 24) & 255);
      hd[26] = 1; hd[28] = 32;
      fwrite(hd, 1, 54, f);
      fwrite(buf, 1, stride * hh, f);
      fclose(f); wrote = 1;
    }
  }
  free(buf); DeleteObject(bmp); DeleteDC(mdc); ReleaseDC(h, sdc);
  return wrote && ok;
}

/* ---------- window procedure ---------- */
static int Sel(void) { return (int)SendMessageW(hList, LB_GETCURSEL, 0, 0); }

#ifdef STORE_BUILD
static void AddPointFromCursor(int move_single) {
#else
static void AddPointFromCursor(void) {
#endif
#ifdef STORE_BUILD
  if (g_pro != 1 && S.npoints > 0) {
    if (!move_single) {
      MessageBoxW(hMain, T(S_PRO_HINT), T(S_PRO_BUY), MB_ICONINFORMATION);
      return;
    }
    POINT p; GetCursorPos(&p);
    S.pts[0].x = p.x;
    S.pts[0].y = p.y;
    S.use_points = 1;
    CheckDlgButton(hMain, ID_CHK_POINTS, BST_CHECKED);
    RefreshPoints();
    SendMessageW(hList, LB_SETCURSEL, 0, 0);
    wchar_t b[32]; _snwprintf(b, 31, L"%d", p.x); SetWindowTextW(hX, b);
    _snwprintf(b, 31, L"%d", p.y); SetWindowTextW(hY, b);
    ApplyProLock();
    return;
  }
#endif
  if (S.npoints >= MAX_POINTS) return;
  POINT p; GetCursorPos(&p);
  S.pts[S.npoints].x = p.x;
  S.pts[S.npoints].y = p.y;
  S.pts[S.npoints].wait = GetInt(hWait, 300);
  if (S.pts[S.npoints].wait < 1) S.pts[S.npoints].wait = 1;
  S.npoints++;
  RefreshPoints();
  SendMessageW(hList, LB_SETCURSEL, S.npoints - 1, 0);
  wchar_t b[32]; _snwprintf(b, 31, L"%d", p.x); SetWindowTextW(hX, b);
  _snwprintf(b, 31, L"%d", p.y); SetWindowTextW(hY, b);
  if (!IsDlgButtonChecked(hMain, ID_CHK_POINTS))
    CheckDlgButton(hMain, ID_CHK_POINTS, BST_CHECKED);
#ifdef STORE_BUILD
  S.use_points = 1;
  ApplyProLock();
#endif
}

static void SetStatusText(int clicks, int state) {
  wchar_t b[160];
  if (state == 0) {
    _snwprintf(b, 159, L"%s %s", T(S_STATUS), g_clicks > 0 ? T(S_STOPPED) : T(S_STATUS_READY));
  } else if (state == 1) {
    _snwprintf(b, 159, L"%s %s", T(S_STATUS), T(S_RUNNING));
  } else {
    wchar_t t[96]; _snwprintf(t, 95, T(S_COUNTING), state - 1000);
    _snwprintf(b, 159, L"%s %s", T(S_STATUS), t);
  }
  SetWindowTextW(hStatus, b);
  wchar_t c[64]; _snwprintf(c, 63, T(S_CLICKS_N), clicks);
  SetWindowTextW(hClicks, c);
}

static void RegisterHotkeys(void) {
  wchar_t bad[32] = L"";
  if (!RegisterHotKey(hMain, ID_HK_TOGGLE, MOD_NOREPEAT, VK_F6)) wcscat(bad, L"F6 ");
  if (!RegisterHotKey(hMain, ID_HK_PANIC, MOD_NOREPEAT, VK_F7)) wcscat(bad, L"F7 ");
  if (!RegisterHotKey(hMain, ID_HK_CAPTURE, MOD_NOREPEAT, VK_F8)) wcscat(bad, L"F8 ");
  if (bad[0]) {
    wchar_t b[256]; _snwprintf(b, 255, T(S_HK_BUSY), bad);
    SetWindowTextW(hHot, b);
  }
}

static LRESULT CALLBACK WndProc(HWND h, UINT m, WPARAM w, LPARAM l) {
  switch (m) {
  case WM_PAINT: {
    PAINTSTRUCT ps; HDC dc = BeginPaint(h, &ps);
    RECT r; GetClientRect(h, &r);
    FillRect(dc, &r, bBg);
    HPEN p = CreatePen(PS_SOLID, 1, RGB(226, 229, 234));
    HGDIOBJ op = SelectObject(dc, p);
    MoveToEx(dc, 16, 78, NULL); LineTo(dc, 544, 78);
    MoveToEx(dc, 16, 692, NULL); LineTo(dc, 544, 692);
    SelectObject(dc, op); DeleteObject(p);
    EndPaint(h, &ps);
    return 0;
  }
  case WM_CTLCOLORSTATIC:
    SetBkMode((HDC)w, TRANSPARENT);
    return (LRESULT)bBg;
  case WM_CTLCOLORBTN:
    return (LRESULT)bBg;
  case WM_ERASEBKGND:
    return 1;
  case WM_HOTKEY:
    if (w == ID_HK_TOGGLE) {
      if (g_running) StopEngine(); else { SaveUI(); StartEngine(); }
    } else if (w == ID_HK_PANIC) {
      StopEngine();
    } else if (w == ID_HK_CAPTURE) {
#ifdef STORE_BUILD
      AddPointFromCursor(1);
#else
      AddPointFromCursor();
#endif
    }
    return 0;
  case WM_APP + 1:
    g_clicks = (int)w;
    SetStatusText((int)w, (int)l);
    if ((int)l == 0) SetWindowTextW(hStart, T(S_START));
    return 0;
  case WM_COMMAND: {
    int id = LOWORD(w), code = HIWORD(w);
    switch (id) {
    case ID_LANG:
      g_lang = !g_lang;
      ApplyLang();
      return 0;
    case ID_EDIT_MIN: case ID_EDIT_MAX:
      if (code == EN_CHANGE) RefreshRate();
      return 0;
    case ID_CHK_INF:
      EnableWindow(hRepeat, IsDlgButtonChecked(hMain, ID_CHK_INF) != BST_CHECKED);
      return 0;
    case ID_BTN_ADD:
#ifdef STORE_BUILD
      AddPointFromCursor(0);
#else
      AddPointFromCursor();
#endif
      return 0;
    case ID_BTN_UPDATE: {
      int i = Sel();
      if (i >= 0 && i < S.npoints) {
        S.pts[i].x = GetInt(hX, S.pts[i].x);
        S.pts[i].y = GetInt(hY, S.pts[i].y);
        S.pts[i].wait = GetInt(hWait, 300);
        if (S.pts[i].wait < 1) S.pts[i].wait = 1;
        RefreshPoints();
        SendMessageW(hList, LB_SETCURSEL, i, 0);
      }
      return 0;
    }
    case ID_BTN_DEL: {
      int i = Sel();
      if (i >= 0 && i < S.npoints) {
        for (int k = i; k < S.npoints - 1; k++) S.pts[k] = S.pts[k + 1];
        S.npoints--;
        RefreshPoints();
      }
      return 0;
    }
    case ID_BTN_CLEAR:
      S.npoints = 0; RefreshPoints();
      return 0;
    case ID_LIST:
      if (code == LBN_SELCHANGE) {
        int i = Sel();
        if (i >= 0 && i < S.npoints) {
          SetInt(hX, S.pts[i].x); SetInt(hY, S.pts[i].y); SetInt(hWait, S.pts[i].wait);
        }
      }
      return 0;
    case ID_BTN_START:
      if (g_running) StopEngine(); else { SaveUI(); StartEngine(); }
      return 0;
    case ID_COMBO:
      if (code == CBN_SELCHANGE) {
        wchar_t name[64]; GetWindowTextW(hCombo, name, 63);
        if (name[0]) { ReadProfile(name); LoadUI(); SetStatusText(0, 0); }
      }
      return 0;
    case ID_BTN_SAVE: {
      wchar_t name[64]; GetWindowTextW(hCombo, name, 63);
      if (!name[0]) { MessageBoxW(h, T(S_PROFILE_NEED_NAME), APP_NAME, MB_ICONINFORMATION); return 0; }
      SaveUI();
      if (WriteProfile(name, 0)) { ListProfiles(); SetWindowTextW(hCombo, name); SetStatusText(0, 0);
        SetWindowTextW(hStatus, T(S_PROFILE_SAVED)); }
      else MessageBoxW(h, T(S_ERR_WRITE), APP_NAME, MB_ICONWARNING);
      return 0;
    }
    case ID_BTN_DELPROF: {
      wchar_t name[64]; GetWindowTextW(hCombo, name, 63);
      if (name[0] && MessageBoxW(h, T(S_ASK_DELETE), APP_NAME, MB_YESNO | MB_ICONQUESTION) == IDYES) {
        WriteProfile(name, 1);
        ListProfiles();
        SetWindowTextW(hCombo, L"");
      }
      return 0;
    }
#ifdef STORE_BUILD
    case ID_BTN_BUY: {
      int r = ProBuy(hMain);
      if (r == 1) { g_pro = 1; ApplyProLock(); }
      return 0;
    }
#endif
    case ID_BTN_SHARE: {
      const wchar_t *url = L"https://tools-library.pages.dev/clickmate/";
      if (OpenClipboard(h)) {
        EmptyClipboard();
        size_t n = wcslen(url) + 1;
        HGLOBAL g = GlobalAlloc(GMEM_MOVEABLE, n * sizeof(wchar_t));
        if (g) {
          void *dst = GlobalLock(g);
          if (dst) { memcpy(dst, url, n * sizeof(wchar_t)); GlobalUnlock(g); SetClipboardData(CF_UNICODETEXT, g); }
        }
        CloseClipboard();
      }
      wchar_t msg[512]; _snwprintf(msg, 511, T(S_SHARE_TITLE), url);
      MessageBoxW(h, msg, APP_NAME, MB_ICONINFORMATION);
      return 0;
    }
    }
    return 0;
  }
  case WM_CLOSE:
    SaveUI();
#ifdef STORE_BUILD
    if (g_pro == 1) {
      wchar_t name[64]; GetWindowTextW(hCombo, name, 63);
      if (name[0]) WriteProfile(name, 0);
    }
#else
    { wchar_t name[64]; GetWindowTextW(hCombo, name, 63); if (name[0]) WriteProfile(name, 0); }
#endif
    StopEngine();
    DestroyWindow(h);
    return 0;
  case WM_DESTROY:
    PostQuitMessage(0);
    return 0;
  }
  return DefWindowProcW(h, m, w, l);
}

/* ---------- test pad window (used only by --selftest) ---------- */
static wchar_t g_padLog[MAX_PATH];
static int g_padCount = 0;

static LRESULT CALLBACK PadProc(HWND h, UINT m, WPARAM w, LPARAM l) {
  switch (m) {
  case WM_LBUTTONDOWN: {
    POINT p; GetCursorPos(&p); ScreenToClient(h, &p);
    g_padCount++;
    FILE *f = _wfopen(g_padLog, L"at");
    if (f) { fwprintf(f, L"%d,%d\n", p.x, p.y); fclose(f); }
    InvalidateRect(h, NULL, TRUE);
    return 0;
  }
  case WM_PAINT: {
    PAINTSTRUCT ps; HDC dc = BeginPaint(h, &ps);
    RECT r; GetClientRect(h, &r);
    FillRect(dc, &r, (HBRUSH)GetStockObject(WHITE_BRUSH));
    SetBkMode(dc, TRANSPARENT);
    SetTextColor(dc, RGB(30, 34, 40));
    wchar_t b[96]; _snwprintf(b, 95, L"ClickMate test pad\nclicks received: %d", g_padCount);
    DrawTextW(dc, b, -1, &r, DT_CENTER | DT_VCENTER | DT_NOPREFIX);
    EndPaint(h, &ps);
    return 0;
  }
  case WM_CLOSE: DestroyWindow(h); return 0;
  case WM_DESTROY: PostQuitMessage(0); return 0;
  }
  return DefWindowProcW(h, m, w, l);
}

static int RunPad(const wchar_t *logpath) {
  wcsncpy(g_padLog, logpath, MAX_PATH - 1);
  WNDCLASSW wc; ZeroMemory(&wc, sizeof(wc));
  wc.lpfnWndProc = PadProc; wc.hInstance = GetModuleHandleW(NULL);
  wc.lpszClassName = L"ClickMateTestPad";
  wc.hCursor = LoadCursorW(NULL, IDC_ARROW);
  wc.hbrBackground = (HBRUSH)GetStockObject(WHITE_BRUSH);
  RegisterClassW(&wc);
  HWND h = CreateWindowExW(WS_EX_TOPMOST, L"ClickMateTestPad", L"ClickMate test pad",
                           WS_OVERLAPPEDWINDOW | WS_VISIBLE, 60, 60, 520, 360,
                           NULL, NULL, wc.hInstance, NULL);
  if (!h) return 1;
  ShowWindow(h, SW_SHOW);
  MSG msg;
  while (GetMessageW(&msg, NULL, 0, 0) > 0) { TranslateMessage(&msg); DispatchMessageW(&msg); }
  return 0;
}

/* ---------- self test ---------- */
static int g_want = 0;
static int PredDone(void) { return (!g_running && g_clicks >= g_want); }
static int PredRunning(void) { return g_running != 0; }

static void Pump(int ms) {
  DWORD end = GetTickCount() + (DWORD)ms;
  MSG msg;
  do {
    while (PeekMessageW(&msg, NULL, 0, 0, PM_REMOVE)) { TranslateMessage(&msg); DispatchMessageW(&msg); }
    Sleep(5);
  } while ((int)(end - GetTickCount()) > 0);
}

static int WaitUntil(int (*pred)(void), int timeout_ms) {
  DWORD end = GetTickCount() + (DWORD)timeout_ms;
  while ((int)(end - GetTickCount()) > 0) {
    if (pred()) return 1;
    Pump(10);
  }
  return pred();
}

static void TapKey(WORD vk) {
  INPUT in[2]; ZeroMemory(in, sizeof(in));
  in[0].type = INPUT_KEYBOARD; in[0].ki.wVk = vk;
  in[1].type = INPUT_KEYBOARD; in[1].ki.wVk = vk; in[1].ki.dwFlags = KEYEVENTF_KEYUP;
  SendInput(2, in, sizeof(INPUT));
}

static int CountPadLines(const wchar_t *path, int *xs, int *ys, int maxn) {
  FILE *f = _wfopen(path, L"rt");
  if (!f) return 0;
  int n = 0; wchar_t line[128];
  while (fgetws(line, 128, f)) {
    int x = 0, y = 0;
    if (swscanf(line, L"%d,%d", &x, &y) == 2 && n < maxn) { xs[n] = x; ys[n] = y; n++; }
  }
  fclose(f);
  return n;
}

static int NextCmdArg(wchar_t **cursor, wchar_t *out, int cap) {
  wchar_t *p = *cursor;
  while (*p == L' ' || *p == L'\t') p++;
  if (!*p || cap <= 0) return 0;
  wchar_t *start, *end;
  if (*p == L'"') {
    start = ++p;
    end = wcschr(start, L'"');
    if (!end) return 0;
    p = end + 1;
  } else {
    start = p;
    while (*p && *p != L' ' && *p != L'\t') p++;
    end = p;
  }
  int len = (int)(end - start);
  if (len >= cap) len = cap - 1;
  wmemcpy(out, start, len); out[len] = 0;
  *cursor = p;
  return 1;
}

static int RunProfileProbe(const wchar_t *name, const wchar_t *logpath) {
  g_logf = _wfopen(logpath, L"at");
  if (!g_logf) return 2;
  int failures = 0;
  wchar_t path[MAX_PATH], line[512], cur[64] = L"";
  ProfilePath(path, MAX_PATH);
  Log("PROFILE PROBE: checking disk before loading in a fresh process");
  Log("PROFILE DISK PATH: %ls", path);
  int diskMin = -1, diskMax = -1, diskRandom = -1, diskInfinite = -1;
  int diskRepeat = -1, diskCountdown = -1, diskUsePoints = -1;
  int diskPointCount = 0, diskPx[2] = {-1, -1}, diskPy[2] = {-1, -1}, diskPw[2] = {-1, -1};
  int targetSeen = 0, inTarget = 0;
  FILE *f = _wfopen(path, L"rt");
  if (!f) {
    Log("FAIL profile file could not be opened before reload");
    failures++;
  } else {
    while (fgetws(line, 512, f)) {
      wchar_t *eol = wcspbrk(line, L"\r\n");
      if (eol) *eol = 0;
      Log("PROFILE DISK: %ls", line);
      if (wcsncmp(line, L"[profile:", 9) == 0) {
        wchar_t *end = wcschr(line, L']');
        if (end) { *end = 0; wcsncpy(cur, line + 9, 63); cur[63] = 0; }
        inTarget = !_wcsicmp(cur, name);
        if (inTarget) targetSeen = 1;
        continue;
      }
      if (line[0] == L'[') { inTarget = 0; continue; }
      if (!inTarget) continue;
      wchar_t *eq = wcschr(line, L'=');
      if (!eq) continue;
      *eq = 0;
      wchar_t *key = line, *value = eq + 1;
      if (!wcscmp(key, L"min")) diskMin = _wtoi(value);
      else if (!wcscmp(key, L"max")) diskMax = _wtoi(value);
      else if (!wcscmp(key, L"randomise")) diskRandom = _wtoi(value);
      else if (!wcscmp(key, L"infinite")) diskInfinite = _wtoi(value);
      else if (!wcscmp(key, L"repeat")) diskRepeat = _wtoi(value);
      else if (!wcscmp(key, L"countdown")) diskCountdown = _wtoi(value);
      else if (!wcscmp(key, L"use_points")) diskUsePoints = _wtoi(value);
      else if (!wcsncmp(key, L"point", 5)) {
        int x = -1, y = -1, wait = -1;
        if (swscanf(value, L"%d,%d,%d", &x, &y, &wait) == 3 && diskPointCount < 2) {
          diskPx[diskPointCount] = x; diskPy[diskPointCount] = y; diskPw[diskPointCount] = wait;
          diskPointCount++;
        }
      }
    }
    fclose(f);
  }
  int diskScalars = targetSeen && diskMin == 100 && diskMax == 100 &&
                    diskRandom == 0 && diskInfinite == 0 && diskRepeat == 10 &&
                    diskCountdown == 3 && diskUsePoints == 1;
  int diskPoints = diskPointCount == 2 &&
                   diskPx[0] == 17 && diskPy[0] == 23 && diskPw[0] == 31 &&
                   diskPx[1] == 47 && diskPy[1] == 59 && diskPw[1] == 61;
  Log("%s disk profile values before load: min=%d max=%d randomise=%d infinite=%d repeat=%d countdown=%d use_points=%d",
      diskScalars ? "PASS" : "FAIL", diskMin, diskMax, diskRandom,
      diskInfinite, diskRepeat, diskCountdown, diskUsePoints);
  Log("%s disk points before load: count=%d point0=%d,%d,%d point1=%d,%d,%d (order preserved)",
      diskPoints ? "PASS" : "FAIL", diskPointCount,
      diskPx[0], diskPy[0], diskPw[0], diskPx[1], diskPy[1], diskPw[1]);
  if (!diskScalars || !diskPoints) failures++;

  S.interval_min = S.interval_max = S.randomise = S.infinite = 0;
  S.repeat = S.countdown = S.use_points = S.npoints = 0;
  ZeroMemory(S.pts, sizeof(S.pts));
  S.profile[0] = 0;
  ReadProfile(name);
  int scalars = S.interval_min == 100 && S.interval_max == 100 &&
                S.randomise == 0 && S.infinite == 0 && S.repeat == 10 &&
                S.countdown == 3 && S.use_points == 1;
  int points = S.npoints == 2 &&
               S.pts[0].x == 17 && S.pts[0].y == 23 && S.pts[0].wait == 31 &&
               S.pts[1].x == 47 && S.pts[1].y == 59 && S.pts[1].wait == 61;
  Log("%s profile restart reload: min=%d max=%d randomise=%d infinite=%d repeat=%d countdown=%d use_points=%d",
      scalars ? "PASS" : "FAIL", S.interval_min, S.interval_max, S.randomise,
      S.infinite, S.repeat, S.countdown, S.use_points);
  Log("%s profile points: count=%d point0=%d,%d,%d point1=%d,%d,%d (order preserved)",
      points ? "PASS" : "FAIL", S.npoints,
      S.pts[0].x, S.pts[0].y, S.pts[0].wait,
      S.pts[1].x, S.pts[1].y, S.pts[1].wait);
  if (!scalars || !points) failures++;
  fclose(g_logf); g_logf = NULL;
  return failures ? 1 : 0;
}

static int RunProfileProbeChild(const wchar_t *name, const wchar_t *logpath) {
  wchar_t exe[MAX_PATH], cmd[MAX_PATH * 3 + 128];
  GetModuleFileNameW(NULL, exe, MAX_PATH);
  _snwprintf(cmd, MAX_PATH * 3 + 127, L"\"%ls\" --profile-probe \"%ls\" \"%ls\"", exe, name, logpath);
  STARTUPINFOW si; PROCESS_INFORMATION pi;
  ZeroMemory(&si, sizeof(si)); si.cb = sizeof(si);
  ZeroMemory(&pi, sizeof(pi));
  if (!CreateProcessW(NULL, cmd, NULL, NULL, FALSE, 0, NULL, NULL, &si, &pi)) return -1;
  DWORD wait = WaitForSingleObject(pi.hProcess, 15000);
  DWORD code = 1;
  if (wait == WAIT_OBJECT_0) GetExitCodeProcess(pi.hProcess, &code);
  else TerminateProcess(pi.hProcess, 1);
  CloseHandle(pi.hThread); CloseHandle(pi.hProcess);
  return wait == WAIT_OBJECT_0 ? (int)code : -2;
}

static int RunSelfTest(const wchar_t *logpath) {
  g_logf = _wfopen(logpath, L"wt");
  if (!g_logf) return 2;
  int failures = 0;
#ifdef STORE_BUILD
  {
    int st = ProQuery();
    Log("PRO STATE: %d (1 owned, 0 not owned, -1 unknown)", st);
    S.npoints = 1;
    S.pts[0].x = 0; S.pts[0].y = 0; S.pts[0].wait = 300;
    S.use_points = 1;
    LoadUI();
    g_pro = 0;
    ApplyProLock();
    int before = S.npoints;
    AddPointFromCursor(1);
    int singlePointFree = S.npoints == 1 && S.use_points;
    Log("%s free F8 target remains one point (%d points)", singlePointFree ? "PASS" : "FAIL", S.npoints);
    if (!singlePointFree || before != 1) failures++;
    int locked = !IsWindowEnabled(hList) && !IsWindowEnabled(hX) &&
                 !IsWindowEnabled(hY) && !IsWindowEnabled(hWait) &&
                 !IsWindowEnabled(hUpd) && !IsWindowEnabled(hDel) &&
                 !IsWindowEnabled(hClear) && IsWindowEnabled(hUsePts) &&
                 !IsWindowEnabled(hCombo) && !IsWindowEnabled(hSave) &&
                 !IsWindowEnabled(hDelProf) && IsWindowEnabled(hAdd) && hBuy != NULL;
    Log("%s locked UI: multi-point editor disabled=%d, single-point action enabled=%d, Pro button present=%d",
        locked ? "PASS" : "FAIL", (int)!IsWindowEnabled(hList),
        (int)IsWindowEnabled(hAdd), (int)(hBuy != NULL));
    if (!locked) failures++;
    wchar_t lockShot[MAX_PATH];
    _snwprintf(lockShot, MAX_PATH - 1, L"%s-locked.bmp", logpath);
    int saved = SaveHwndBmp(hMain, lockShot);
    Log("%s locked-state screenshot (%d)", saved ? "PASS" : "FAIL", saved);
    if (!saved) failures++;
    g_pro = 1;
    ApplyProLock();
  }
#endif
  Log("ClickMate %ls self test on Windows", APP_VER);
  wchar_t padlog[MAX_PATH]; _snwprintf(padlog, MAX_PATH - 1, L"%s.pad", logpath);
  _wremove(padlog);

  wchar_t exe[MAX_PATH]; GetModuleFileNameW(NULL, exe, MAX_PATH);
  wchar_t cmd[MAX_PATH + 80];
  _snwprintf(cmd, MAX_PATH + 79, L"\"%s\" --pad \"%s\"", exe, padlog);
  STARTUPINFOW si; PROCESS_INFORMATION pi;
  ZeroMemory(&si, sizeof(si)); si.cb = sizeof(si);
  ZeroMemory(&pi, sizeof(pi));
  if (!CreateProcessW(NULL, cmd, NULL, NULL, FALSE, 0, NULL, NULL, &si, &pi)) {
    Log("FAIL could not start the test pad");
    fclose(g_logf); return 1;
  }
  HWND pad = NULL;
  for (int i = 0; i < 60 && !pad; i++) { pad = FindWindowW(L"ClickMateTestPad", NULL); if (!pad) Pump(100); }
  if (!pad) { Log("FAIL test pad window not found"); TerminateProcess(pi.hProcess, 0); fclose(g_logf); return 1; }
  Log("PASS test pad window is up");
  SetWindowPos(hMain, HWND_TOP, 760, 20, 0, 0, SWP_NOSIZE | SWP_NOACTIVATE);
  SetForegroundWindow(pad);
  Pump(200);
  RECT pr; GetWindowRect(pad, &pr);
  SetCursorPos(pr.left + 60, pr.top + 80);
  int bx = pr.left + 40, by = pr.top + 60;
  int px[3] = {bx, bx + 120, bx + 240}, py[3] = {by, by + 90, by + 180};

  /* --- test 1: three points in order, 12 clicks total, started by the F6 hotkey --- */
  SaveUI();
  S.interval_min = 40; S.interval_max = 60; S.randomise = 1; S.infinite = 0; S.repeat = 12;
  S.countdown = 0; S.use_points = 1; S.npoints = 3;
  S.pts[0].x = px[0]; S.pts[0].y = py[0]; S.pts[0].wait = 40;
  S.pts[1].x = px[1]; S.pts[1].y = py[1]; S.pts[1].wait = 50;
  S.pts[2].x = px[2]; S.pts[2].y = py[2]; S.pts[2].wait = 60;
  LoadUI();
  g_clicks = 0; g_want = 12;
  DWORD t0 = GetTickCount();
  TapKey(VK_F6);
  int started = WaitUntil(PredRunning, 2000);
  int done = WaitUntil(PredDone, 15000);
  DWORD t1 = GetTickCount();
  Log("%s F6 hotkey started the run (running=%d)", started ? "PASS" : "FAIL", started);
  if (!started) failures++;
  Log("%s repeat count: engine reports %d clicks of 12", (g_clicks == 12 && done) ? "PASS" : "FAIL", g_clicks);
  if (g_clicks != 12 || !done) failures++;
  Pump(300);
  int xs[64], ys[64];
  int n = CountPadLines(padlog, xs, ys, 64);
  Log("%s target window received %d real clicks", n == 12 ? "PASS" : "FAIL", n);
  if (n != 12) failures++;
  POINT exp[3];
  for (int k = 0; k < 3; k++) { exp[k].x = px[k]; exp[k].y = py[k]; ScreenToClient(pad, &exp[k]); }
  int per[3] = {0, 0, 0};
  for (int i = 0; i < n; i++)
    for (int k = 0; k < 3; k++)
      if (abs(xs[i] - exp[k].x) <= 2 && abs(ys[i] - exp[k].y) <= 2) per[k]++;
  Log("point hit counts: %d / %d / %d (expected %d,%d %d,%d %d,%d in the target window)",
      per[0], per[1], per[2], exp[0].x, exp[0].y, exp[1].x, exp[1].y, exp[2].x, exp[2].y);
  int orderOk = 1;
  for (int i = 0; i < n; i++) {
    int k = i % 3;
    if (abs(xs[i] - exp[k].x) > 2 || abs(ys[i] - exp[k].y) > 2) orderOk = 0;
  }
  Log("%s the three points were clicked in the saved order", (per[0] == 4 && per[1] == 4 && per[2] == 4 && orderOk) ? "PASS" : "FAIL");
  if (!(per[0] == 4 && per[1] == 4 && per[2] == 4 && orderOk)) failures++;
  Log("sequence of 12 clicks took %lu ms", (unsigned long)(t1 - t0));

  /* --- test 2: F7 panic stop from another window --- */
  S.infinite = 1; S.use_points = 0; S.npoints = 0; S.interval_min = 30; S.interval_max = 30; S.randomise = 0;
  LoadUI();
  g_clicks = 0; g_want = 1;
  SetForegroundWindow(pad);
  TapKey(VK_F6);
  WaitUntil(PredRunning, 2000);
  Pump(500);
  int c1 = g_clicks;
  TapKey(VK_F7);
  Pump(400);
  int c2 = g_clicks;
  Pump(500);
  int c3 = g_clicks;
  Log("%s F7 panic stop: %d clicks before, %d after 400 ms, %d after 900 ms (running=%d)",
      (c1 > 5 && c3 == c2 && !g_running) ? "PASS" : "FAIL", c1, c2, c3, (int)g_running);
  if (!(c1 > 5 && c3 == c2 && !g_running)) failures++;

  /* --- test 3: countdown waits before the first click --- */
  S.infinite = 0; S.repeat = 3; S.countdown = 2; S.use_points = 1; S.npoints = 1;
  S.pts[0].x = px[0]; S.pts[0].y = py[0]; S.pts[0].wait = 50;
  LoadUI();
  g_clicks = 0; g_want = 3;
  TapKey(VK_F6);
  Pump(1500);
  int during = g_clicks;
  WaitUntil(PredDone, 8000);
  Log("%s countdown: %d clicks in the first 1.5 s of a 2 s countdown, %d in total",
      (during == 0 && g_clicks == 3) ? "PASS" : "FAIL", during, g_clicks);
  if (!(during == 0 && g_clicks == 3)) failures++;

  /* --- test 4: profile survives a fresh process and preserves every value --- */
  S.interval_min = 100; S.interval_max = 100; S.randomise = 0; S.infinite = 0; S.repeat = 10;
  S.countdown = 3; S.use_points = 1; S.npoints = 2;
  S.pts[0].x = 17; S.pts[0].y = 23; S.pts[0].wait = 31;
  S.pts[1].x = 47; S.pts[1].y = 59; S.pts[1].wait = 61;
  int saved = WriteProfile(L"selftest-profile", 0);
  Log("%s profile writer result", saved ? "PASS" : "FAIL");
  if (!saved) failures++;
  fflush(g_logf); fclose(g_logf); g_logf = NULL;
  int probe = RunProfileProbeChild(L"selftest-profile", logpath);
  g_logf = _wfopen(logpath, L"at");
  if (!g_logf) return 2;
  Log("%s fresh-process profile probe (exit=%d)", probe == 0 ? "PASS" : "FAIL", probe);
  if (probe != 0) failures++;
  WriteProfile(L"selftest-profile", 1);

  /* --- screenshots of the real window --- */
  S.interval_min = 100; S.interval_max = 140; S.randomise = 1; S.infinite = 0; S.repeat = 50;
  S.countdown = 3; S.use_points = 1; S.npoints = 3;
  S.pts[0].x = 820; S.pts[0].y = 430; S.pts[0].wait = 300;
  S.pts[1].x = 980; S.pts[1].y = 430; S.pts[1].wait = 500;
  S.pts[2].x = 1140; S.pts[2].y = 430; S.pts[2].wait = 800;
  g_lang = 0; ApplyLang(); LoadUI();
  wchar_t shot[MAX_PATH];
  _snwprintf(shot, MAX_PATH - 1, L"%s-en.bmp", logpath);
  int s1 = SaveHwndBmp(hMain, shot);
  g_lang = 1; ApplyLang(); LoadUI();
  _snwprintf(shot, MAX_PATH - 1, L"%s-ar.bmp", logpath);
  int s2 = SaveHwndBmp(hMain, shot);
  Log("%s screenshots written (en=%d ar=%d)", (s1 && s2) ? "PASS" : "WARN", s1, s2);

  Log("RESULT: %s (%d failures)", failures == 0 ? "ALL PASS" : "FAILURES", failures);
  if (pi.hProcess) { TerminateProcess(pi.hProcess, 0); CloseHandle(pi.hProcess); }
  fclose(g_logf); g_logf = NULL;
  return failures == 0 ? 0 : 1;
}

/* ---------- entry point ---------- */
static void InitGdi(void) {
  bBg = CreateSolidBrush(RGB(255, 255, 255));
  fTitle = CreateFontW(-26, 0, 0, 0, FW_SEMIBOLD, 0, 0, 0, DEFAULT_CHARSET, 0, 0, CLEARTYPE_QUALITY, 0, L"Segoe UI");
  fNorm  = CreateFontW(-15, 0, 0, 0, FW_NORMAL, 0, 0, 0, DEFAULT_CHARSET, 0, 0, CLEARTYPE_QUALITY, 0, L"Segoe UI");
  fSmall = CreateFontW(-13, 0, 0, 0, FW_NORMAL, 0, 0, 0, DEFAULT_CHARSET, 0, 0, CLEARTYPE_QUALITY, 0, L"Segoe UI");
  fBig   = CreateFontW(-20, 0, 0, 0, FW_SEMIBOLD, 0, 0, 0, DEFAULT_CHARSET, 0, 0, CLEARTYPE_QUALITY, 0, L"Segoe UI");
}

int WINAPI wWinMain(HINSTANCE hi, HINSTANCE hp, LPWSTR cmdline, int show) {
  (void)hp;
  SetProcessDPIAware();
  InitGdi();
  S.interval_min = 100; S.interval_max = 100; S.randomise = 0; S.infinite = 1;
  S.repeat = 10; S.countdown = 3; S.use_points = 0; S.npoints = 0;

  int selftest = 0, pad = 0, profileProbe = 0, forceLang = -1;
  wchar_t logpath[MAX_PATH] = L"", probeName[64] = L"", probeLog[MAX_PATH] = L"";
  if (cmdline) {
    wchar_t *probe = wcsstr(cmdline, L"--profile-probe");
    if (probe) {
      probe += wcslen(L"--profile-probe");
      profileProbe = NextCmdArg(&probe, probeName, 64) && NextCmdArg(&probe, probeLog, MAX_PATH);
    }
    if (wcsstr(cmdline, L"--selftest")) {
      selftest = 1;
      wchar_t *p = wcsstr(cmdline, L"--selftest");
      p += 10;
      while (*p == L' ') p++;
      if (*p == L'"') { p++; wchar_t *e = wcschr(p, L'"'); if (e) *e = 0; }
      else { wchar_t *e = p; while (*e && *e != L' ') e++; *e = 0; }
      wcsncpy(logpath, p, MAX_PATH - 1);
    }
    if (wcsstr(cmdline, L"--pad")) {
      pad = 1;
      wchar_t *p = wcsstr(cmdline, L"--pad") + 5;
      while (*p == L' ') p++;
      if (*p == L'"') { p++; wchar_t *e = wcschr(p, L'"'); if (e) *e = 0; }
      wcsncpy(logpath, p, MAX_PATH - 1);
    }
    if (wcsstr(cmdline, L"--lang ar")) forceLang = 1;
  }
  if (profileProbe) return RunProfileProbe(probeName, probeLog);
  if (pad) return RunPad(logpath);

  WNDCLASSW wc; ZeroMemory(&wc, sizeof(wc));
  wc.lpfnWndProc = WndProc; wc.hInstance = hi;
  wc.lpszClassName = L"ClickMateMain";
  wc.hCursor = LoadCursorW(NULL, IDC_ARROW);
  wc.hIcon = LoadIconW(hi, MAKEINTRESOURCEW(1));
  wc.hbrBackground = bBg;
  RegisterClassW(&wc);

  RECT rc = {0, 0, 560, 700};
  AdjustWindowRect(&rc, WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU | WS_MINIMIZEBOX, FALSE);
  hMain = CreateWindowExW(0, L"ClickMateMain", T(S_APP_TITLE),
                          WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU | WS_MINIMIZEBOX,
                          CW_USEDEFAULT, CW_USEDEFAULT, rc.right - rc.left, rc.bottom - rc.top,
                          NULL, NULL, hi, NULL);
  if (!hMain) return 1;

  CreateUI();
  wchar_t last[64]; ReadLastProfile(last, 64);
  ListProfiles();
  if (last[0]) { ReadProfile(last); LoadUI(); SetWindowTextW(hCombo, last); }
  if (forceLang >= 0) { g_lang = forceLang; ApplyLang(); }
  SetStatusText(0, 0);
  RegisterHotkeys();
#ifdef STORE_BUILD
  g_pro = ProQuery();
  ApplyProLock();
#endif
  ShowWindow(hMain, show);
  UpdateWindow(hMain);

  if (selftest) {
    int rc2 = RunSelfTest(logpath);
    DestroyWindow(hMain);
    return rc2;
  }

  MSG msg;
  while (GetMessageW(&msg, NULL, 0, 0) > 0) {
    if (!IsDialogMessageW(hMain, &msg)) { TranslateMessage(&msg); DispatchMessageW(&msg); }
  }
  return 0;
}
