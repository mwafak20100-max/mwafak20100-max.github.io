/* ClickMate 2.0 - portable auto clicker for Windows.
   Single file, no installer, no network, offline. English + Arabic.
   Built with mingw-w64:  x86_64-w64-mingw32-gcc -O2 -municode -mwindows */
#define WIN32_LEAN_AND_MEAN
#define _WIN32_WINNT 0x0601
#include <windows.h>
#include <bcrypt.h>
#include <shellapi.h>
#include <stdio.h>
#include <stdlib.h>
#include <wchar.h>
#include <time.h>
#include <stdarg.h>
#include <string.h>
#include <stdint.h>

#define APP_NAME L"ClickMate"
#define APP_VER  L"2.1"
#define MAX_POINTS 40

/* PRO_FULL builds the itch.io edition: Pro tools are always on, no key, no
   activation window, and none of the activation text is compiled in. */
#ifdef PRO_FULL
#define PRO_UNLOCKED 1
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
  ID_WAIT_FROM_LBL, ID_TO_LBL, ID_MS_LBL, ID_MS2_LBL, ID_RAND_LBL, ID_REPEAT_LBL,
  ID_INF_LBL, ID_CLICKS_LBL, ID_CD_LBL, ID_SEC_LBL, ID_X_LBL, ID_Y_LBL, ID_WAIT_LBL,
  ID_USEPTS_LBL,
  ID_BTN_PRO, ID_PRO_PICK, ID_PRO_FIND, ID_PRO_TOL, ID_PRO_TOL_LBL, ID_PRO_STATUS,
  ID_ACT_KEY = 410, ID_ACT_GO, ID_ACT_STATUS,
  ID_PRO_TEXT, ID_PRO_SPEED, ID_PRO_SPEED_LBL, ID_PRO_TYPE, ID_PRO_TYPED,
  ID_PRO_REC, ID_PRO_PLAY, ID_PRO_CLR, ID_PRO_EVENTS, ID_PRO_HINT,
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
  S_G_PRO_TOOLS, S_PRO_OPEN, S_PICK_IMG, S_FIND_CLICK, S_TOL, S_NO_IMAGE, S_IMAGE_FOUND,
  S_IMAGE_MISS, S_TYPE_LABEL, S_TYPE_SPEED, S_TYPE_BTN, S_TYPED_N, S_REC, S_REC_ON, S_PLAY,
  S_MACRO_CLEAR, S_EVENTS_N, S_MACRO_HINT, S_PRO_TITLE, S_IMG_LBL,
  S_G_IMG, S_G_MACRO,
  S_ACT_TITLE, S_ACT_BODY, S_ACT_BTN, S_ACT_HINT, S_ACT_BAD, S_ACT_ON, S_ACT_ON2, S_ACT_SAVEFAIL,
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
  {L"wait after", L"انتظار"},
  {L"Add from cursor (F8)", L"أضف من المؤشر"},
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
  {L"ClickMate 2.1", L"ClickMate 2.1"},
  {L"Ready.", L"جاهز."},
  {L"Share", L"شارك"},
  {L"Link copied to the clipboard:\n%s\n\nSend it to anyone who needs a portable auto clicker.", L"اللينك اتنسخ:\n%s\n\nابعته لأي حد محتاج أوتو كليكر محمول."},
  {L"Pro tools", L"أدوات احترافية"},
  {L"Pro tools...", L"أدوات احترافية..."},
  {L"Pick image from screen", L"اختار صورة من الشاشة"},
  {L"Find and click it", L"دوّر عليها واضغط"},
  {L"tolerance", L"السماحية"},
  {L"No image picked yet. Press the pick button, then drag a box around the target on screen.", L"مفيش صورة مختارة. دوس زرار الاختيار واسحب مستطيل حوالين الهدف على الشاشة."},
  {L"Found at %d, %d and clicked.", L"اتلاقت عند %d، %d واتضغط عليها."},
  {L"Not on screen right now.", L"مش موجودة على الشاشة دلوقتي."},
  {L"Text to type", L"النص اللي هيتكتب"},
  {L"speed", L"السرعة"},
  {L"Type it", L"اكتبه"},
  {L"Typed %d characters.", L"اتكتب %d حرف."},
  {L"Record", L"سجّل"},
  {L"Stop recording", L"وقّف التسجيل"},
  {L"Play it back", L"شغّله تاني"},
  {L"Clear", L"مسح"},
  {L"%d events recorded", L"%d حدث متسجل"},
  {L"Record mouse and keys, then play them back with the same timing. The recording is not saved to disk.", L"سجّل الماوس والكيبورد، وبعدين شغّلهم تاني بنفس التوقيت. التسجيل مش بيتحفظ على القرص."},
#ifndef PRO_FULL
  {L"ClickMate Pro tools", L"أدوات ClickMate الاحترافية"},
  {L"image:", L"الصورة:"},
  {L"Click on an image", L"كليك على صورة"},
  {L"Macro", L"تسجيل وإعادة"},
  {L"ClickMate Pro", L"ClickMate Pro"},
  {L"Three extras, all inside this same app:\n\n• Click on a picture: pick it once, then ClickMate finds it on the screen and clicks it.\n• Type text: writes whatever you paste into any program.\n• Macro: records your mouse and keys, then plays them back with the same timing.\n\nPro is unlocked with a key, and the key comes with your purchase.",
   L"تلات إضافات، كلها جوه نفس البرنامج:\n\n• كليك على صورة: اختارها مرة، وClickMate يدوّر عليها على الشاشة ويضغطها.\n• كتابة نص: بيكتب أي نص تلزقه في أي برنامج.\n• ماكرو: بيسجل الماوس والكيبورد وبيشغلهم تاني بنفس التوقيت.\n\nالـPro بيتفعّل بمفتاح، والمفتاح بييجي مع الشراء."},
  {L"I have a key", L"عندي مفتاح"},
  {L"Paste your key in the box above, then press the button.", L"الزق المفتاح في الخانة اللي فوق، وبعدين دوس الزرار."},
  {L"That key does not work. Copy the whole key and try again.", L"المفتاح ده مش شغال. انسخ المفتاح كله وجرب تاني."},
  {L"Pro is on. Key %ls.", L"نسخة Pro مفعّلة. المفتاح %ls."},
  {L"Pro is on.", L"نسخة Pro مفعّلة."},
  {L"Could not save the key. Run ClickMate from a folder you can write to.", L"مقدرتش أحفظ المفتاح. شغّل ClickMate من فولدر تقدر تكتب فيه."}
#else
  {L"", L""},
  {L"", L""},
  {L"", L""},
  {L"", L""},
  {L"", L""},
  {L"", L""},
  {L"", L""},
  {L"", L""},
#endif
};

static int g_lang = 0;   /* 0 = en, 1 = ar */
#define T(id) STR[(id)][g_lang]
#define RTL() (g_lang == 1)

/* ---------- settings ---------- */
typedef struct { int x, y, wait; } Point;

static struct {
  int interval_min, interval_max, randomise, infinite, repeat, countdown, use_points, npoints;
  int tol, type_speed;
  Point pts[MAX_POINTS];
  wchar_t profile[64];
} S;

static HWND hMain, hLang, hShare, hMin, hMax, hRate, hRand, hInf, hRepeat, hCount,
    hX, hY, hWait, hAdd, hList, hUsePts, hUpd, hDel, hClear, hPtsHint,
    hStart, hStatus, hClicks, hHot, hCombo, hSave, hDelProf,
    hTitle, hSub, hProBtn;

/* pro tools window */
static HWND hPro, hProPick, hProFind, hProTol, hProStatus, hProText, hProSpeed,
    hProType, hProTyped, hProRec, hProPlay, hProClr, hProEvents, hProHint;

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
    if (S.use_points && S.npoints > 0) {
      for (int i = 0; i < S.npoints && !g_stop; i++) {
        if (ClickAt(S.pts[i].x, S.pts[i].y, 0)) sent++;
        PostStatus(sent, 1);
        if (target && sent >= target) goto done;
        int w = S.pts[i].wait;
        if (S.randomise) w = (int)(w * (0.8 + 0.4 * ((RndNext() % 1000) / 1000.0)));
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
typedef struct { HWND h; int x, y, w, hh; int xr, wr; } LItem;   /* xr < 0: no Arabic box */
static LItem LI[80];
static int nLI = 0;

static void AddL(HWND h, int x, int y, int w, int hh) {
  if (!h || nLI >= 80) return;
  LI[nLI].h = h; LI[nLI].x = x; LI[nLI].y = y; LI[nLI].w = w; LI[nLI].hh = hh;
  LI[nLI].xr = -1; LI[nLI].wr = 0;
  nLI++;
}

static HWND g_row[8];   /* x label, x box, y label, y box, wait label, wait box, ms label, button */

/* how wide a control's own text is, in its own font */
static int TextW(HWND h, int fallback) {
  wchar_t t[128] = L"";
  if (!h) return fallback;
  GetWindowTextW(h, t, 127);
  if (!t[0]) return fallback;
  HDC dc = GetDC(h);
  if (!dc) return fallback;
  HGDIOBJ old = SelectObject(dc, (HGDIOBJ)SendMessageW(h, WM_GETFONT, 0, 0));
  SIZE sz; sz.cx = 0; sz.cy = 0;
  GetTextExtentPoint32W(dc, t, (int)wcslen(t), &sz);
  SelectObject(dc, old);
  ReleaseDC(h, dc);
  return sz.cx > 0 ? sz.cx + 8 : fallback;
}

/* Arabic labels are wider than their English boxes, so the Arabic row is built
   from the right edge with the real text widths */
static void LayoutPointsRow(void) {
  if (!g_row[0]) return;
  int right = CARDW - 30;
  for (int i = 0; i < 8; i++) {
    HWND h = g_row[i];
    if (!h) continue;
    int w, y = 258, hh = 20;
    if (i == 1 || i == 3) { w = 48; y = 254; hh = 24; }
    else if (i == 5) { w = 48; y = 254; hh = 24; }
    else if (i == 7) { w = TextW(h, 120) + 26; y = 253; hh = 26; }
    else w = TextW(h, 40);
    int x = right - w;
    if (x < 16) x = 16;
    SetWindowPos(h, NULL, x, y, w, hh, SWP_NOZORDER | SWP_NOACTIVATE);
    right = x - 8;   /* never closer than 8 px to the next control */
  }
}

/* one box for English and a separate one for Arabic, applied on every layout pass */
static void AddLR(HWND h, int xL, int y, int wL, int hh, int xR, int wR) {
  AddL(h, xL, y, wL, hh);
  if (h && nLI > 0) { LI[nLI - 1].xr = xR; LI[nLI - 1].wr = wR; }
}

static void ApplyLayout(void) {
  for (int i = 0; i < nLI; i++) {
    int x = LI[i].x, w = LI[i].w;
    if (RTL()) {
      if (LI[i].xr >= 0) { x = LI[i].xr; w = LI[i].wr; }
      else x = CARDW - LI[i].x - LI[i].w;
    }
    SetWindowPos(LI[i].h, NULL, x, LI[i].y, w, LI[i].hh,
                 SWP_NOZORDER | SWP_NOACTIVATE);
  }
  if (RTL()) LayoutPointsRow();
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
}

static void SetStatusText(int clicks, int state);

static void ActLang(void);   /* the activation window is built further down */
static void ProLang(void);   /* the pro tools window is built further down */

static void ApplyLang(void) {
  SetWindowTextW(hMain, T(S_APP_TITLE));
  SetWindowTextW(hTitle, T(S_TITLE));
  SetWindowTextW(hSub, T(S_SUB));
  SetWindowTextW(hLang, T(S_LANG));
  SetWindowTextW(hShare, T(S_SHARE));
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
  SetWindowTextW(hProBtn, T(S_PRO_OPEN));
  ActLang();
  if (hPro) ProLang();
  SetWindowTextW(hSave, T(S_SAVE));
  SetWindowTextW(hDelProf, T(S_DELPROF));
  SetWindowTextW(hStart, (g_running ? T(S_STOP) : T(S_START)));
  wchar_t b[64]; _snwprintf(b, 63, T(S_CLICKS_N), g_clicks);
  SetWindowTextW(hClicks, b);
  RefreshRate(); RefreshPoints();
  ApplyLayout();
}

/* ================= pro tools: image clicker, auto typer, macro ================= */

#define MAX_TMPL 96
#define MAX_MACRO 4000

#ifndef PRO_FULL
/* ================= offline activation ================= */
/* A key is CMP1-<serial>-<sig>: an ECDSA P-256 signature (SHA-256) over
   "CMP1|<serial>", written as base64url without padding. Only the public
   point lives here, so the app checks a key with no server and no internet,
   using the CNG/bcrypt that ships with Windows. */
#define AK_SERIAL_LEN 6
#define AK_SIG_BYTES 64
#define AK_SIG_CHARS 86
#define AK_KEY_LEN (5 + AK_SERIAL_LEN + 1 + AK_SIG_CHARS)   /* 98 characters */
#define AK_PAYLOAD_MAX 32

static const unsigned char AK_X[32] = {
  0xD0, 0x2E, 0x66, 0x09, 0x94, 0xF2, 0xAF, 0x65, 0x85, 0x33, 0xC5, 0x39,
  0x91, 0x5A, 0xD5, 0x45, 0x74, 0xE5, 0xDD, 0x99, 0x49, 0xB6, 0x1D, 0x7B,
  0xEE, 0x07, 0x8C, 0xC7, 0x49, 0xC0, 0x48, 0x99,
};
static const unsigned char AK_Y[32] = {
  0x2E, 0x40, 0x63, 0x63, 0xC4, 0xFF, 0x86, 0x5A, 0x1C, 0x7B, 0x59, 0x7C,
  0x13, 0x17, 0xCD, 0xED, 0x35, 0xFC, 0xCE, 0x95, 0xD3, 0xC6, 0xB0, 0xA1,
  0x54, 0x8A, 0x91, 0xBA, 0xCF, 0xD1, 0x13, 0x91,
};
static const unsigned char AK_TEST_X[32] = {
  0x05, 0x5D, 0xAE, 0x95, 0x7E, 0xF8, 0x1E, 0x73, 0x6C, 0x52, 0x08, 0x0D,
  0x63, 0xF2, 0x8D, 0x63, 0x7E, 0xA8, 0x25, 0xD0, 0xC8, 0x4D, 0xF9, 0x5D,
  0x55, 0x78, 0x93, 0x30, 0xFD, 0xEF, 0xE4, 0x4C,
};
static const unsigned char AK_TEST_Y[32] = {
  0x8D, 0x49, 0xD2, 0x7D, 0xD0, 0xA6, 0x46, 0x03, 0x0D, 0xC6, 0x09, 0xC5,
  0x6A, 0x7B, 0x3D, 0x14, 0xA0, 0xF6, 0x11, 0xB5, 0xD0, 0x85, 0x1D, 0xEF,
  0xD1, 0x7E, 0x2F, 0x2B, 0x6E, 0xDF, 0x7B, 0xEB,
};
static const wchar_t AK_TEST_KEY[] = L"CMP1-TST001-cU50RDDziQl1BeBh9iQwuIv7L35S-k85w5-2lvKrUlpW22x9r4iYaBWbTV2zrMjuTE1nMxTkTZut13FTUbOldw";

static const unsigned char *g_akX = AK_X, *g_akY = AK_Y;   /* the self test swaps in a throwaway point */

static int AkB64Val(wchar_t c) {
  if (c >= L'A' && c <= L'Z') return (int)(c - L'A');
  if (c >= L'a' && c <= L'z') return (int)(c - L'a') + 26;
  if (c >= L'0' && c <= L'9') return (int)(c - L'0') + 52;
  if (c == L'-') return 62;
  if (c == L'_') return 63;
  return -1;
}

/* base64url without padding -> bytes; returns the byte count or -1 */
static int AkB64Decode(const wchar_t *s, int n, unsigned char *out, int max) {
  int bits = 0, w = 0;
  uint32_t acc = 0;
  for (int i = 0; i < n; i++) {
    int v = AkB64Val(s[i]);
    if (v < 0) return -1;
    acc = (acc << 6) | (uint32_t)v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      if (w >= max) return -1;
      out[w++] = (unsigned char)((acc >> bits) & 0xFF);
    }
  }
  return w;
}

/* CMP1-<serial>-<sig> -> serial + 64 raw signature bytes; 0 when the shape is wrong */
static int AkSplitKey(const wchar_t *key, wchar_t *serial, unsigned char *sig) {
  wchar_t buf[AK_KEY_LEN + 1];
  int n = 0;
  for (const wchar_t *p = key; *p; p++) {
    if (*p == L' ' || *p == L'\t' || *p == L'\r' || *p == L'\n') continue;
    if (n >= AK_KEY_LEN) return 0;
    buf[n++] = *p;
  }
  buf[n] = 0;
  if (n != AK_KEY_LEN) return 0;
  if (wcsncmp(buf, L"CMP1-", 5) != 0) return 0;
  for (int i = 5; i < 5 + AK_SERIAL_LEN; i++) {
    wchar_t c = buf[i];
    if (c >= L'a' && c <= L'z') c -= 32;
    if (!((c >= L'0' && c <= L'9') || (c >= L'A' && c <= L'Z'))) return 0;
    serial[i - 5] = c;
  }
  serial[AK_SERIAL_LEN] = 0;
  if (buf[5 + AK_SERIAL_LEN] != L'-') return 0;
  if (AkB64Decode(buf + 6 + AK_SERIAL_LEN, AK_SIG_CHARS, sig, AK_SIG_BYTES) != AK_SIG_BYTES) return 0;
  return 1;
}

/* ECDSA P-256 over SHA-256, checked through CNG (bcrypt), part of Windows */
static int AkVerifySig(const unsigned char *sig, const wchar_t *serial) {
  char payload[AK_PAYLOAD_MAX];
  int n = 0;
  BCRYPT_ALG_HANDLE hEcdsa = NULL, hSha = NULL;
  BCRYPT_HASH_HANDLE hHash = NULL;
  BCRYPT_KEY_HANDLE hKey = NULL;
  BCRYPT_ECCKEY_BLOB blob;
  unsigned char keyblob[sizeof(BCRYPT_ECCKEY_BLOB) + 64];
  unsigned char hash[32];
  int ok = 0;
  const char *pre = "CMP1|";
  for (int i = 0; pre[i] && n < AK_PAYLOAD_MAX - 1; i++) payload[n++] = pre[i];
  for (int i = 0; serial[i] && n < AK_PAYLOAD_MAX - 1; i++) payload[n++] = (char)serial[i];
  blob.dwMagic = BCRYPT_ECDSA_PUBLIC_P256_MAGIC;
  blob.cbKey = 32;
  memcpy(keyblob, &blob, sizeof(blob));
  memcpy(keyblob + sizeof(blob), g_akX, 32);
  memcpy(keyblob + sizeof(blob) + 32, g_akY, 32);
  if (BCryptOpenAlgorithmProvider(&hEcdsa, BCRYPT_ECDSA_P256_ALGORITHM, NULL, 0) < 0) goto done;
  if (BCryptOpenAlgorithmProvider(&hSha, BCRYPT_SHA256_ALGORITHM, NULL, 0) < 0) goto done;
  if (BCryptImportKeyPair(hEcdsa, NULL, BCRYPT_ECCPUBLIC_BLOB, &hKey, keyblob, (ULONG)sizeof(keyblob), 0) < 0) goto done;
  if (BCryptCreateHash(hSha, &hHash, NULL, 0, NULL, 0, 0) < 0) goto done;
  if (BCryptHashData(hHash, (PUCHAR)payload, (ULONG)n, 0) < 0) goto done;
  if (BCryptFinishHash(hHash, hash, 32, 0) < 0) goto done;
  ok = (BCryptVerifySignature(hKey, NULL, hash, 32, (PUCHAR)sig, AK_SIG_BYTES, 0) == 0);
done:
  if (hHash) BCryptDestroyHash(hHash);
  if (hKey) BCryptDestroyKey(hKey);
  if (hSha) BCryptCloseAlgorithmProvider(hSha, 0);
  if (hEcdsa) BCryptCloseAlgorithmProvider(hEcdsa, 0);
  return ok;
}

#endif

typedef struct { int w, h; DWORD px[MAX_TMPL * MAX_TMPL]; } Tmpl;
static Tmpl g_tmpl;

/* grab a rectangle of the screen into the template */
static int CaptureTemplate(int sx, int sy, int w, int h) {
  if (w < 4 || h < 4 || w > MAX_TMPL || h > MAX_TMPL) return 0;
  HDC screen = GetDC(NULL);
  if (!screen) return 0;
  HDC mem = CreateCompatibleDC(screen);
  HBITMAP bmp = CreateCompatibleBitmap(screen, w, h);
  HGDIOBJ old = SelectObject(mem, bmp);
  BitBlt(mem, 0, 0, w, h, screen, sx, sy, SRCCOPY);
  BITMAPINFO bi; ZeroMemory(&bi, sizeof(bi));
  bi.bmiHeader.biSize = sizeof(BITMAPINFOHEADER);
  bi.bmiHeader.biWidth = w;
  bi.bmiHeader.biHeight = -h;   /* top-down */
  bi.bmiHeader.biPlanes = 1;
  bi.bmiHeader.biBitCount = 32;
  bi.bmiHeader.biCompression = BI_RGB;
  DWORD buf[MAX_TMPL * MAX_TMPL];
  int got = GetDIBits(mem, bmp, 0, h, buf, &bi, DIB_RGB_COLORS) != 0;
  SelectObject(mem, old);
  DeleteObject(bmp);
  DeleteDC(mem);
  ReleaseDC(NULL, screen);
  if (!got) return 0;
  g_tmpl.w = w; g_tmpl.h = h;
  for (int i = 0; i < w * h; i++) g_tmpl.px[i] = buf[i] & 0x00FFFFFF;
  return 1;
}

/* compare the template against a bitmap of sw x sh pixels; returns the centre */
static int MatchInPixels(const DWORD *scr, int sw, int sh, int tol, int *outx, int *outy) {
  if (g_tmpl.w < 4 || g_tmpl.h < 4) return 0;
  if (sw < g_tmpl.w || sh < g_tmpl.h) return 0;
  int total = g_tmpl.w * g_tmpl.h;
  int step = total / 64; if (step < 1) step = 1;
  for (int y = 0; y <= sh - g_tmpl.h; y++) {
    for (int x = 0; x <= sw - g_tmpl.w; x++) {
      int ok = 1;
      for (int k = 0; k < total; k += step) {
        int tx = k % g_tmpl.w, ty = k / g_tmpl.w;
        DWORD a = g_tmpl.px[k];
        DWORD b = scr[(size_t)(y + ty) * sw + (x + tx)];
        int dr = abs((int)((a >> 16) & 255) - (int)((b >> 16) & 255));
        int dg = abs((int)((a >> 8) & 255) - (int)((b >> 8) & 255));
        int db = abs((int)(a & 255) - (int)(b & 255));
        if (dr > tol || dg > tol || db > tol) { ok = 0; break; }
      }
      if (ok) { *outx = x + g_tmpl.w / 2; *outy = y + g_tmpl.h / 2; return 1; }
    }
  }
  return 0;
}

/* look for the template on the whole virtual screen; returns 1 and the centre */
static int FindTemplate(int tol, int *outx, int *outy) {
  if (g_tmpl.w < 4 || g_tmpl.h < 4) return 0;
  int vx = GetSystemMetrics(SM_XVIRTUALSCREEN), vy = GetSystemMetrics(SM_YVIRTUALSCREEN);
  int vw = GetSystemMetrics(SM_CXVIRTUALSCREEN), vh = GetSystemMetrics(SM_CYVIRTUALSCREEN);
  if (vw < g_tmpl.w || vh < g_tmpl.h) return 0;
  HDC screen = GetDC(NULL);
  if (!screen) return 0;
  HDC mem = CreateCompatibleDC(screen);
  HBITMAP bmp = CreateCompatibleBitmap(screen, vw, vh);
  HGDIOBJ old = SelectObject(mem, bmp);
  BitBlt(mem, 0, 0, vw, vh, screen, vx, vy, SRCCOPY);
  BITMAPINFO bi; ZeroMemory(&bi, sizeof(bi));
  bi.bmiHeader.biSize = sizeof(BITMAPINFOHEADER);
  bi.bmiHeader.biWidth = vw;
  bi.bmiHeader.biHeight = -vh;
  bi.bmiHeader.biPlanes = 1;
  bi.bmiHeader.biBitCount = 32;
  bi.bmiHeader.biCompression = BI_RGB;
  DWORD *scr = (DWORD *)malloc((size_t)vw * vh * sizeof(DWORD));
  int got = scr && GetDIBits(mem, bmp, 0, vh, scr, &bi, DIB_RGB_COLORS) != 0;
  SelectObject(mem, old);
  DeleteObject(bmp);
  DeleteDC(mem);
  ReleaseDC(NULL, screen);
  if (!got) { free(scr); return 0; }

  int fx = 0, fy = 0;
  int found = MatchInPixels(scr, vw, vh, tol, &fx, &fy);
  if (found) { *outx = vx + fx; *outy = vy + fy; }
  free(scr);
  return found;
}

/* render a window's client area into pixels: works even when the desktop draws nothing */
static DWORD *CaptureWindowPixels(HWND hwnd, int *pw, int *ph) {
  RECT cr; GetClientRect(hwnd, &cr);
  int w = cr.right - cr.left, h = cr.bottom - cr.top;
  if (w < 1 || h < 1) return NULL;
  HDC wdc = GetDC(hwnd);
  if (!wdc) return NULL;
  HDC mdc = CreateCompatibleDC(wdc);
  HBITMAP bmp = CreateCompatibleBitmap(wdc, w, h);
  HGDIOBJ old = SelectObject(mdc, bmp);
  int ok = PrintWindow(hwnd, mdc, 3);   /* client area only, full content */
  BITMAPINFO bi; ZeroMemory(&bi, sizeof(bi));
  bi.bmiHeader.biSize = sizeof(BITMAPINFOHEADER);
  bi.bmiHeader.biWidth = w;
  bi.bmiHeader.biHeight = -h;
  bi.bmiHeader.biPlanes = 1;
  bi.bmiHeader.biBitCount = 32;
  bi.bmiHeader.biCompression = BI_RGB;
  DWORD *buf = (DWORD *)malloc((size_t)w * h * sizeof(DWORD));
  int got = buf && ok && GetDIBits(mdc, bmp, 0, h, buf, &bi, DIB_RGB_COLORS) != 0;
  SelectObject(mdc, old);
  DeleteObject(bmp);
  DeleteDC(mdc);
  ReleaseDC(hwnd, wdc);
  if (!got) { free(buf); return NULL; }
  for (int i = 0; i < w * h; i++) buf[i] &= 0x00FFFFFF;
  *pw = w; *ph = h;
  return buf;
}

/* type a Unicode string into whatever window has focus */
static int TypeText(const wchar_t *s, int delay_ms) {
  int n = 0;
  for (const wchar_t *p = s; *p && !g_stop; p++) {
    INPUT in[2]; ZeroMemory(in, sizeof(in));
    in[0].type = INPUT_KEYBOARD; in[0].ki.wVk = 0; in[0].ki.wScan = *p; in[0].ki.dwFlags = KEYEVENTF_UNICODE;
    in[1].type = INPUT_KEYBOARD; in[1].ki.wVk = 0; in[1].ki.wScan = *p; in[1].ki.dwFlags = KEYEVENTF_UNICODE | KEYEVENTF_KEYUP;
    SendInput(2, in, sizeof(INPUT));
    n++;
    if (delay_ms > 0) SleepStop(delay_ms);
  }
  return n;
}

/* ---- macro record and playback ---- */
typedef struct { DWORD t; int kind; int x, y; int vk; int up; } MEV;  /* 1 move, 2 mouse button, 3 key */
static MEV g_mac[MAX_MACRO];
static int g_macN = 0, g_rec = 0, g_play = 0;
static DWORD g_recT0 = 0;
static HHOOK g_hookM = NULL, g_hookK = NULL;
static DWORD g_lastMoveT = 0;

static void MacroAdd(int kind, int x, int y, int vk, int up) {
  if (!g_rec || g_play) return;
  if (g_macN >= MAX_MACRO) return;
  if (kind == 1) {
    DWORD now = GetTickCount();
    if (g_macN > 0 && now - g_lastMoveT < 8) return;   /* keep moves sparse */
    g_lastMoveT = now;
  }
  g_mac[g_macN].t = GetTickCount() - g_recT0;
  g_mac[g_macN].kind = kind;
  g_mac[g_macN].x = x; g_mac[g_macN].y = y;
  g_mac[g_macN].vk = vk; g_mac[g_macN].up = up;
  g_macN++;
}

static LRESULT CALLBACK MacroMouseProc(int code, WPARAM w, LPARAM l) {
  if (code == HC_ACTION) {
    MSLLHOOKSTRUCT *m = (MSLLHOOKSTRUCT *)l;
    if (w == WM_MOUSEMOVE) MacroAdd(1, m->pt.x, m->pt.y, 0, 0);
    else if (w == WM_LBUTTONDOWN) MacroAdd(2, m->pt.x, m->pt.y, VK_LBUTTON, 0);
    else if (w == WM_LBUTTONUP) MacroAdd(2, m->pt.x, m->pt.y, VK_LBUTTON, 1);
    else if (w == WM_RBUTTONDOWN) MacroAdd(2, m->pt.x, m->pt.y, VK_RBUTTON, 0);
    else if (w == WM_RBUTTONUP) MacroAdd(2, m->pt.x, m->pt.y, VK_RBUTTON, 1);
  }
  return CallNextHookEx(g_hookM, code, w, l);
}

static LRESULT CALLBACK MacroKeyProc(int code, WPARAM w, LPARAM l) {
  if (code == HC_ACTION) {
    KBDLLHOOKSTRUCT *k = (KBDLLHOOKSTRUCT *)l;
    int up = (w == WM_KEYUP || w == WM_SYSKEYUP);
    MacroAdd(3, 0, 0, (int)k->vkCode, up);
  }
  return CallNextHookEx(g_hookK, code, w, l);
}

static void MacroStart(void) {
  if (g_rec) return;
  g_macN = 0; g_play = 0; g_rec = 1;
  g_recT0 = GetTickCount();
  g_hookM = SetWindowsHookExW(WH_MOUSE_LL, MacroMouseProc, GetModuleHandleW(NULL), 0);
  g_hookK = SetWindowsHookExW(WH_KEYBOARD_LL, MacroKeyProc, GetModuleHandleW(NULL), 0);
}

static void MacroStop(void) {
  g_rec = 0;
  if (g_hookM) { UnhookWindowsHookEx(g_hookM); g_hookM = NULL; }
  if (g_hookK) { UnhookWindowsHookEx(g_hookK); g_hookK = NULL; }
}

static int MacroPlay(void) {
  if (g_macN <= 0) return 0;
  g_play = 1;
  DWORD t0 = GetTickCount();
  int sent = 0;
  for (int i = 0; i < g_macN && !g_stop; i++) {
    DWORD due = g_mac[i].t;
    DWORD now = GetTickCount() - t0;
    if (due > now) SleepStop((int)(due - now));
    INPUT in; ZeroMemory(&in, sizeof(in));
    if (g_mac[i].kind == 1) {
      in.type = INPUT_MOUSE; in.mi.dx = g_mac[i].x; in.mi.dy = g_mac[i].y;
      in.mi.dwFlags = MOUSEEVENTF_MOVE | MOUSEEVENTF_ABSOLUTE | MOUSEEVENTF_VIRTUALDESK;
      in.mi.dx = (g_mac[i].x * 65535) / (GetSystemMetrics(SM_CXVIRTUALSCREEN) > 1 ? GetSystemMetrics(SM_CXVIRTUALSCREEN) - 1 : 1);
      in.mi.dy = (g_mac[i].y * 65535) / (GetSystemMetrics(SM_CYVIRTUALSCREEN) > 1 ? GetSystemMetrics(SM_CYVIRTUALSCREEN) - 1 : 1);
    } else if (g_mac[i].kind == 2) {
      in.type = INPUT_MOUSE;
      DWORD f = 0;
      if (g_mac[i].vk == VK_LBUTTON) f = g_mac[i].up ? MOUSEEVENTF_LEFTUP : MOUSEEVENTF_LEFTDOWN;
      else f = g_mac[i].up ? MOUSEEVENTF_RIGHTUP : MOUSEEVENTF_RIGHTDOWN;
      in.mi.dwFlags = f;
      SetCursorPos(g_mac[i].x, g_mac[i].y);   /* the click lands where it was recorded */
    } else {
      in.type = INPUT_KEYBOARD; in.ki.wVk = (WORD)g_mac[i].vk;
      if (g_mac[i].up) in.ki.dwFlags = KEYEVENTF_KEYUP;
    }
    SendInput(1, &in, sizeof(INPUT));
    sent++;
  }
  g_play = 0;
  return sent;
}

/* ---------- UI ---------- */
static void CreateUI(void) {
  hTitle = Mk(L"Static", SS_LEFT, ID_TITLE, T(S_TITLE), fTitle);
  hSub   = Mk(L"Static", SS_LEFT, ID_SUB, T(S_SUB), fSmall);
  hLang  = Mk(L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_LANG, T(S_LANG), fNorm);
  hShare = Mk(L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_BTN_SHARE, T(S_SHARE), fNorm);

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
  hProBtn = Mk(L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_BTN_PRO, T(S_PRO_OPEN), fNorm);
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
  g_row[0] = lx; g_row[1] = hX; g_row[2] = ly; g_row[3] = hY;
  g_row[4] = lw; g_row[5] = hWait; g_row[6] = l8; g_row[7] = hAdd;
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
  AddL(hProBtn, 268, 16, 120, 30);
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

/* ---------- pro tools window ---------- */
static HWND MkP(HWND parent, const wchar_t *cls, DWORD style, int id, const wchar_t *txt, HFONT f) {
  HWND h = CreateWindowExW(0, cls, txt, WS_CHILD | WS_VISIBLE | style,
                           0, 0, 10, 10, parent, (HMENU)(INT_PTR)id,
                           GetModuleHandleW(NULL), NULL);
  SendMessageW(h, WM_SETFONT, (WPARAM)f, TRUE);
  return h;
}

static void ProRefresh(void) {
  if (!hPro) return;
  wchar_t b[128];
  _snwprintf(b, 127, T(S_EVENTS_N), g_macN);
  SetWindowTextW(hProEvents, b);
  SetWindowTextW(hProRec, g_rec ? T(S_REC_ON) : T(S_REC));
  EnableWindow(hProPlay, g_macN > 0 && !g_rec);
  EnableWindow(hProClr, g_macN > 0 && !g_rec);
}

static void ProLang(void) {
  if (!hPro) return;
  SetWindowTextW(hPro, T(S_PRO_TITLE));
  SetWindowTextW(GetDlgItem(hPro, 300), T(S_G_IMG));
  SetWindowTextW(GetDlgItem(hPro, 301), T(S_TYPE_LABEL));
  SetWindowTextW(GetDlgItem(hPro, 302), T(S_G_MACRO));
  SetWindowTextW(GetDlgItem(hPro, ID_PRO_TOL_LBL), T(S_TOL));
  SetWindowTextW(GetDlgItem(hPro, ID_PRO_SPEED_LBL), T(S_TYPE_SPEED));
  SetWindowTextW(hProPick, T(S_PICK_IMG));
  SetWindowTextW(hProFind, T(S_FIND_CLICK));
  SetWindowTextW(hProType, T(S_TYPE_BTN));
  SetWindowTextW(hProPlay, T(S_PLAY));
  SetWindowTextW(hProClr, T(S_MACRO_CLEAR));
  SetWindowTextW(hProHint, T(S_MACRO_HINT));
  ProRefresh();
}

static int g_pickX, g_pickY, g_pickW, g_pickH, g_picking = 0;
static HWND hPickWnd = NULL;
static POINT g_pickStart;

static LRESULT CALLBACK PickProc(HWND h, UINT m, WPARAM w, LPARAM l) {
  switch (m) {
  case WM_LBUTTONDOWN:
    GetCursorPos(&g_pickStart);
    g_picking = 1;
    SetCapture(h);
    return 0;
  case WM_MOUSEMOVE:
    if (g_picking) { InvalidateRect(h, NULL, TRUE); }
    return 0;
  case WM_LBUTTONUP: {
    POINT e; GetCursorPos(&e);
    ReleaseCapture();
    g_picking = 0;
    int x1 = g_pickStart.x < e.x ? g_pickStart.x : e.x;
    int y1 = g_pickStart.y < e.y ? g_pickStart.y : e.y;
    int x2 = g_pickStart.x > e.x ? g_pickStart.x : e.x;
    int y2 = g_pickStart.y > e.y ? g_pickStart.y : e.y;
    g_pickX = x1; g_pickY = y1; g_pickW = x2 - x1; g_pickH = y2 - y1;
    DestroyWindow(h);
    hPickWnd = NULL;
    return 0;
  }
  case WM_PAINT: {
    PAINTSTRUCT ps; HDC dc = BeginPaint(h, &ps);
    RECT r; GetClientRect(h, &r);
    HBRUSH b = CreateSolidBrush(RGB(40, 44, 52));
    FillRect(dc, &r, b); DeleteObject(b);
    if (g_picking) {
      POINT e; GetCursorPos(&e);
      HBRUSH hl = CreateSolidBrush(RGB(255, 214, 10));
      HPEN pn = CreatePen(PS_SOLID, 2, RGB(255, 214, 10));
      HGDIOBJ ob = SelectObject(dc, hl), op = SelectObject(dc, pn);
      Rectangle(dc, g_pickStart.x, g_pickStart.y, e.x, e.y);
      SelectObject(dc, ob); SelectObject(dc, op);
      DeleteObject(hl); DeleteObject(pn);
    }
    SetBkMode(dc, TRANSPARENT);
    SetTextColor(dc, RGB(240, 240, 240));
    wchar_t b2[160];
    _snwprintf(b2, 159, L"%s", T(S_PICK_IMG));
    DrawTextW(dc, b2, -1, &r, DT_CENTER | DT_TOP | DT_NOPREFIX);
    EndPaint(h, &ps);
    return 0;
  }
  case WM_KEYDOWN:
    if (w == VK_ESCAPE) { DestroyWindow(h); hPickWnd = NULL; }
    return 0;
  }
  return DefWindowProcW(h, m, w, l);
}

static void ProPickImage(void) {
  if (hPickWnd) return;
  WNDCLASSW wc; ZeroMemory(&wc, sizeof(wc));
  wc.lpfnWndProc = PickProc; wc.hInstance = GetModuleHandleW(NULL);
  wc.lpszClassName = L"ClickMatePick";
  wc.hCursor = LoadCursorW(NULL, IDC_CROSS);
  wc.hbrBackground = (HBRUSH)GetStockObject(BLACK_BRUSH);
  RegisterClassW(&wc);
  int vx = GetSystemMetrics(SM_XVIRTUALSCREEN), vy = GetSystemMetrics(SM_YVIRTUALSCREEN);
  int vw = GetSystemMetrics(SM_CXVIRTUALSCREEN), vh = GetSystemMetrics(SM_CYVIRTUALSCREEN);
  hPickWnd = CreateWindowExW(WS_EX_TOPMOST | WS_EX_TOOLWINDOW, L"ClickMatePick", L"pick",
                             WS_POPUP | WS_VISIBLE, vx, vy, vw, vh, NULL, NULL, wc.hInstance, NULL);
  if (hPickWnd) { SetForegroundWindow(hPickWnd); SetFocus(hPickWnd); }
}

static LRESULT CALLBACK ProProc(HWND h, UINT m, WPARAM w, LPARAM l) {
  switch (m) {
  case WM_CTLCOLORSTATIC: SetBkMode((HDC)w, TRANSPARENT); return (LRESULT)bBg;
  case WM_ERASEBKGND: return 1;
  case WM_PAINT: {
    PAINTSTRUCT ps; HDC dc = BeginPaint(h, &ps);
    RECT r; GetClientRect(h, &r); FillRect(dc, &r, bBg);
    EndPaint(h, &ps); return 0;
  }
  case WM_CLOSE: ShowWindow(h, SW_HIDE); return 0;
  case WM_COMMAND: {
    int id = LOWORD(w);
    switch (id) {
    case ID_PRO_PICK:
      ProPickImage();
      return 0;
    case ID_PRO_FIND: {
      if (g_pickW >= 4 && !g_tmpl.w) CaptureTemplate(g_pickX, g_pickY, g_pickW, g_pickH);
      if (g_tmpl.w < 4) { SetWindowTextW(hProStatus, T(S_NO_IMAGE)); return 0; }
      int tol = GetInt(hProTol, 12);
      int x = 0, y = 0;
      if (FindTemplate(tol, &x, &y)) {
        ClickAt(x, y, 0);
        wchar_t b[128]; _snwprintf(b, 127, T(S_IMAGE_FOUND), x, y);
        SetWindowTextW(hProStatus, b);
      } else {
        SetWindowTextW(hProStatus, T(S_IMAGE_MISS));
      }
      return 0;
    }
    case ID_PRO_TYPE: {
      wchar_t text[4096] = L"";
      GetWindowTextW(hProText, text, 4095);
      int sp = GetInt(hProSpeed, 20); if (sp < 0) sp = 0;
      int n = TypeText(text, sp);
      wchar_t b[128]; _snwprintf(b, 127, T(S_TYPED_N), n);
      SetWindowTextW(hProTyped, b);
      return 0;
    }
    case ID_PRO_REC:
      if (g_rec) { MacroStop(); } else { MacroStart(); }
      ProRefresh();
      return 0;
    case ID_PRO_PLAY:
      if (!g_rec && g_macN > 0) { g_stop = 0; MacroPlay(); }
      return 0;
    case ID_PRO_CLR:
      g_macN = 0; ProRefresh();
      return 0;
    }
    return 0;
  }
  }
  return DefWindowProcW(h, m, w, l);
}

static void CreateProWindow(void) {
  if (hPro) return;
  WNDCLASSW wc; ZeroMemory(&wc, sizeof(wc));
  wc.lpfnWndProc = ProProc; wc.hInstance = GetModuleHandleW(NULL);
  wc.lpszClassName = L"ClickMatePro";
  wc.hCursor = LoadCursorW(NULL, IDC_ARROW);
  wc.hIcon = LoadIconW(GetModuleHandleW(NULL), MAKEINTRESOURCEW(1));
  wc.hbrBackground = bBg;
  RegisterClassW(&wc);
  RECT rc = {0, 0, 520, 470};
  AdjustWindowRect(&rc, WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU, FALSE);
  hPro = CreateWindowExW(0, L"ClickMatePro", T(S_PRO_TITLE),
                         WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU,
                         CW_USEDEFAULT, CW_USEDEFAULT, rc.right - rc.left, rc.bottom - rc.top,
                         NULL, NULL, wc.hInstance, NULL);
  if (!hPro) return;

  MkP(hPro, L"BUTTON", BS_GROUPBOX, 300, T(S_G_IMG), fNorm);
  MkP(hPro, L"Static", SS_LEFT, ID_PRO_TOL_LBL, T(S_TOL), fNorm);
  hProPick = MkP(hPro, L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_PRO_PICK, T(S_PICK_IMG), fNorm);
  hProFind = MkP(hPro, L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_PRO_FIND, T(S_FIND_CLICK), fNorm);
  hProTol = MkP(hPro, L"EDIT", ES_NUMBER | WS_BORDER | WS_TABSTOP, ID_PRO_TOL, L"12", fNorm);
  hProStatus = MkP(hPro, L"Static", SS_LEFT, ID_PRO_STATUS, L"", fSmall);

  MkP(hPro, L"BUTTON", BS_GROUPBOX, 301, T(S_TYPE_LABEL), fNorm);
  hProText = MkP(hPro, L"EDIT", ES_MULTILINE | ES_AUTOVSCROLL | WS_BORDER | WS_VSCROLL | WS_TABSTOP, ID_PRO_TEXT, L"", fNorm);
  MkP(hPro, L"Static", SS_LEFT, ID_PRO_SPEED_LBL, T(S_TYPE_SPEED), fNorm);
  hProSpeed = MkP(hPro, L"EDIT", ES_NUMBER | WS_BORDER | WS_TABSTOP, ID_PRO_SPEED, L"20", fNorm);
  hProType = MkP(hPro, L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_PRO_TYPE, T(S_TYPE_BTN), fNorm);
  hProTyped = MkP(hPro, L"Static", SS_LEFT, ID_PRO_TYPED, L"", fSmall);

  MkP(hPro, L"BUTTON", BS_GROUPBOX, 302, T(S_G_MACRO), fNorm);
  hProRec = MkP(hPro, L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_PRO_REC, T(S_REC), fNorm);
  hProPlay = MkP(hPro, L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_PRO_PLAY, T(S_PLAY), fNorm);
  hProClr = MkP(hPro, L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_PRO_CLR, T(S_MACRO_CLEAR), fNorm);
  hProEvents = MkP(hPro, L"Static", SS_LEFT, ID_PRO_EVENTS, L"", fSmall);
  hProHint = MkP(hPro, L"Static", SS_LEFT, ID_PRO_HINT, T(S_MACRO_HINT), fSmall);

  struct { HWND h; int x, y, w, hh; } P[] = {
    {GetDlgItem(hPro, 300), 12, 10, 496, 96},
    {GetDlgItem(hPro, ID_PRO_TOL_LBL), 24, 36, 70, 20},
    {hProTol, 96, 32, 50, 24},
    {hProPick, 160, 30, 170, 28},
    {hProFind, 338, 30, 160, 28},
    {hProStatus, 24, 66, 474, 32},
    {GetDlgItem(hPro, 301), 12, 114, 496, 186},
    {hProText, 24, 138, 472, 100},
    {GetDlgItem(hPro, ID_PRO_SPEED_LBL), 24, 248, 60, 20},
    {hProSpeed, 88, 244, 54, 24},
    {hProType, 160, 242, 130, 28},
    {hProTyped, 300, 246, 200, 20},
    {GetDlgItem(hPro, 302), 12, 308, 496, 130},
    {hProRec, 24, 332, 150, 30},
    {hProPlay, 184, 332, 150, 30},
    {hProClr, 344, 332, 150, 30},
    {hProEvents, 24, 370, 460, 20},
    {hProHint, 24, 394, 472, 34}
  };
  for (int i = 0; i < (int)(sizeof(P) / sizeof(P[0])); i++)
    if (P[i].h) SetWindowPos(P[i].h, NULL, P[i].x, P[i].y, P[i].w, P[i].hh, SWP_NOZORDER | SWP_NOACTIVATE);
  ProLang();
  ProRefresh();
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

static wchar_t g_proKey[512];
static wchar_t g_proBuyer[64];
static int g_proOn = 0;

#ifndef PRO_FULL
static int ProCheckKey(const wchar_t *key, wchar_t *buyer, int bn) {
  unsigned char sig[AK_SIG_BYTES];
  wchar_t serial[AK_SERIAL_LEN + 1];
  buyer[0] = 0;
  if (!AkSplitKey(key, serial, sig)) return 0;
  if (!AkVerifySig(sig, serial)) return 0;
  wcsncpy(buyer, serial, (size_t)bn - 1);
  buyer[bn - 1] = 0;
  return 1;
}
#endif

static void ProLoad(void) {
  g_proOn = 0; g_proKey[0] = 0; g_proBuyer[0] = 0;
  IniLoad();
  int in = 0;
  for (int i = 0; i < iniCount; i++) {
    wchar_t *l = iniLines[i];
    if (l[0] == L'[') { in = !_wcsicmp(l, L"[pro]"); continue; }
    if (in && !wcsncmp(l, L"key=", 4)) {
      wcsncpy(g_proKey, l + 4, 511);
      g_proKey[511] = 0;
    }
  }
  IniFree();
#ifdef PRO_FULL
  g_proOn = 1;   /* the itch.io build: Pro is always on and no key is ever read */
#else
  if (g_proKey[0] && ProCheckKey(g_proKey, g_proBuyer, 64)) g_proOn = 1;
#endif
}

#ifdef PRO_FULL
static int ProKeySave(const wchar_t *key) { (void)key; return 1; }   /* nothing to save: no key */
#else
/* store the key in the same ini the profiles live in, keeping everything else */
static int ProKeySave(const wchar_t *key) {
  IniLoad();
  wchar_t path[MAX_PATH], tmp[MAX_PATH];
  ProfilePath(path, MAX_PATH);
  _snwprintf(tmp, MAX_PATH, L"%s.tmp", path);
  FILE *out = _wfopen(tmp, L"wt");
  if (!out) { IniFree(); return 0; }
  int skipping = 0;
  for (int i = 0; i < iniCount; i++) {
    wchar_t *l = iniLines[i];
    if (l[0] == L'[') {
      skipping = !_wcsicmp(l, L"[pro]");
      if (skipping) continue;
    } else if (skipping) continue;
    fwprintf(out, L"%ls\n", l);
  }
  fwprintf(out, L"[pro]\nkey=%ls\n", key);
  fclose(out);
  IniFree();
  _wremove(path);
  return _wrename(tmp, path) == 0;
}

#endif

/* ---------- pro tools window ---------- */
static void OpenProTools(void) {
  CreateProWindow();
  if (hPro) { ProLang(); ShowWindow(hPro, SW_SHOW); SetForegroundWindow(hPro); }
}

#ifndef PRO_FULL
/* ---------- activation window ---------- */
static HWND hAct, hActBody, hActKey, hActGo, hActStatus;
#define ACTW 520

static void ActLang(void) {
  if (!hAct) return;
  SetWindowTextW(hAct, T(S_ACT_TITLE));
  SetWindowTextW(hActBody, T(S_ACT_BODY));
  SetWindowTextW(hActGo, T(S_ACT_BTN));
  if (g_proOn) {
    wchar_t b[160];
    if (g_proBuyer[0]) _snwprintf(b, 159, T(S_ACT_ON), g_proBuyer);
    else _snwprintf(b, 159, L"%ls", T(S_ACT_ON2));
    SetWindowTextW(hActStatus, b);
  } else if (!GetWindowTextLengthW(hActStatus)) {
    SetWindowTextW(hActStatus, T(S_ACT_HINT));
  }
}

static LRESULT CALLBACK ActProc(HWND h, UINT m, WPARAM w, LPARAM l) {
  switch (m) {
  case WM_COMMAND:
    if (LOWORD(w) == ID_ACT_GO) {
      wchar_t key[600] = L"";
      GetWindowTextW(hActKey, key, 599);
      wchar_t buyer[64] = L"";
      if (ProCheckKey(key, buyer, 64)) {
        if (!ProKeySave(key)) { SetWindowTextW(hActStatus, T(S_ACT_SAVEFAIL)); return 0; }
        ProLoad();
        wchar_t b[160];
        if (g_proBuyer[0]) _snwprintf(b, 159, T(S_ACT_ON), g_proBuyer);
        else _snwprintf(b, 159, L"%ls", T(S_ACT_ON2));
        SetWindowTextW(hActStatus, b);
        DestroyWindow(h);
        OpenProTools();
      } else {
        SetWindowTextW(hActStatus, T(S_ACT_BAD));
      }
      return 0;
    }
    return 0;
  case WM_CLOSE:
    DestroyWindow(h);
    return 0;
  case WM_DESTROY:
    hAct = NULL;
    return 0;
  }
  return DefWindowProcW(h, m, w, l);
}

static void CreateActWindow(void) {
  if (hAct) { ShowWindow(hAct, SW_SHOW); SetForegroundWindow(hAct); return; }
  WNDCLASSW wc; ZeroMemory(&wc, sizeof(wc));
  wc.lpfnWndProc = ActProc; wc.hInstance = GetModuleHandleW(NULL);
  wc.lpszClassName = L"ClickMateAct";
  wc.hCursor = LoadCursorW(NULL, IDC_ARROW);
  wc.hIcon = LoadIconW(GetModuleHandleW(NULL), MAKEINTRESOURCEW(1));
  wc.hbrBackground = bBg;
  RegisterClassW(&wc);
  RECT rc = {0, 0, ACTW, 366};
  AdjustWindowRect(&rc, WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU, FALSE);
  hAct = CreateWindowExW(0, L"ClickMateAct", T(S_ACT_TITLE),
                         WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU,
                         CW_USEDEFAULT, CW_USEDEFAULT, rc.right - rc.left, rc.bottom - rc.top,
                         NULL, NULL, wc.hInstance, NULL);
  if (!hAct) return;
  hActBody = MkP(hAct, L"Static", SS_LEFT, 0, T(S_ACT_BODY), fNorm);
  hActKey = MkP(hAct, L"EDIT", ES_LEFT | ES_AUTOHSCROLL | WS_BORDER | WS_TABSTOP, ID_ACT_KEY, L"", fNorm);
  hActGo = MkP(hAct, L"BUTTON", BS_PUSHBUTTON | WS_TABSTOP, ID_ACT_GO, T(S_ACT_BTN), fNorm);
  hActStatus = MkP(hAct, L"Static", SS_LEFT, ID_ACT_STATUS, L"", fSmall);
  struct { HWND h; int x, y, w, hh; } A[] = {
    {hActBody, 20, 12, 480, 190},
    {hActKey, 20, 210, 480, 26},
    {hActGo, 20, 248, 170, 32},
    {hActStatus, 20, 292, 480, 60}
  };
  for (int i = 0; i < (int)(sizeof(A) / sizeof(A[0])); i++) {
    int x = RTL() ? (ACTW - A[i].x - A[i].w) : A[i].x;
    SetWindowPos(A[i].h, NULL, x, A[i].y, A[i].w, A[i].hh, SWP_NOZORDER | SWP_NOACTIVATE);
    wchar_t cls[16]; GetClassNameW(A[i].h, cls, 16);
    if (!_wcsicmp(cls, L"Static")) {
      LONG st = GetWindowLongW(A[i].h, GWL_STYLE);
      st &= ~(SS_LEFT | SS_RIGHT); st |= RTL() ? SS_RIGHT : SS_LEFT;
      SetWindowLongW(A[i].h, GWL_STYLE, st);
    }
  }
  ActLang();
  ShowWindow(hAct, SW_SHOW);
  SetForegroundWindow(hAct);
}

#else
static void ActLang(void) {}
static void CreateActWindow(void) { OpenProTools(); }
#endif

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

static void AddPointFromCursor(void) {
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
      AddPointFromCursor();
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
      AddPointFromCursor();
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
    case ID_BTN_PRO:
#ifdef PRO_FULL
      OpenProTools();
#else
      if (g_proOn) OpenProTools(); else CreateActWindow();
#endif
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
    { wchar_t name[64]; GetWindowTextW(hCombo, name, 63); if (name[0]) WriteProfile(name, 0); }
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

static void PadPaint(HWND h, HDC dc) {
  RECT r; GetClientRect(h, &r);
  FillRect(dc, &r, (HBRUSH)GetStockObject(WHITE_BRUSH));
  /* four-colour block: the target the image clicker has to find */
  HBRUSH br = CreateSolidBrush(RGB(220, 30, 30));
  RECT q = {300, 200, 320, 220}; FillRect(dc, &q, br);
  DeleteObject(br); br = CreateSolidBrush(RGB(30, 160, 60));
  q.left = 320; q.right = 340; FillRect(dc, &q, br);
  DeleteObject(br); br = CreateSolidBrush(RGB(40, 70, 210));
  q.left = 300; q.right = 320; q.top = 220; q.bottom = 240; FillRect(dc, &q, br);
  DeleteObject(br); br = CreateSolidBrush(RGB(240, 200, 40));
  q.left = 320; q.right = 340; FillRect(dc, &q, br);
  DeleteObject(br);
  SetBkMode(dc, TRANSPARENT);
  SetTextColor(dc, RGB(30, 34, 40));
  wchar_t b[96]; _snwprintf(b, 95, L"ClickMate test pad\nclicks received: %d", g_padCount);
  DrawTextW(dc, b, -1, &r, DT_CENTER | DT_TOP | DT_NOPREFIX);
}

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
  case WM_COMMAND:
    if (LOWORD(w) == 5001 && HIWORD(w) == EN_CHANGE) {
      wchar_t t[512] = L"";
      HWND e = GetDlgItem(h, 5001);
      if (e) GetWindowTextW(e, t, 511);
      wchar_t path[MAX_PATH]; _snwprintf(path, MAX_PATH - 1, L"%s.typed", g_padLog);
      FILE *f = _wfopen(path, L"wt, ccs=UTF-8");
      if (f) { fwprintf(f, L"%ls", t); fclose(f); }
    }
    return 0;
  case WM_PAINT: {
    PAINTSTRUCT ps; HDC dc = BeginPaint(h, &ps);
    PadPaint(h, dc);
    EndPaint(h, &ps);
    return 0;
  }
  case WM_PRINTCLIENT:
    PadPaint(h, (HDC)w);
    return 0;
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
  HWND ed = CreateWindowExW(0, L"EDIT", L"", WS_CHILD | WS_VISIBLE | WS_BORDER | ES_LEFT,
                            20, 300, 460, 26, h, (HMENU)(INT_PTR)5001, wc.hInstance, NULL);
  SendMessageW(ed, WM_SETFONT, (WPARAM)GetStockObject(DEFAULT_GUI_FONT), TRUE);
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

static HWND g_btnSelf = NULL;
static int g_btnOverlap = 0;
static BOOL CALLBACK OverlapProc(HWND h, LPARAM l) {
  (void)l;
  if (h == g_btnSelf || !IsWindowVisible(h)) return TRUE;
  RECT a, b;
  if (!GetWindowRect(g_btnSelf, &a) || !GetWindowRect(h, &b)) return TRUE;
  if (b.right <= a.left || b.left >= a.right || b.bottom <= a.top || b.top >= a.bottom) return TRUE;
  g_btnOverlap++;
  return TRUE;
}

static int RunSelfTest(const wchar_t *logpath) {
  g_logf = _wfopen(logpath, L"wt");
  if (!g_logf) return 2;
  int failures = 0;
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

  /* --- test 5: image clicker finds the four-colour block and clicks it --- */
  {
    POINT marker = {320, 220};          /* centre of the block, pad client coords */
    ClientToScreen(pad, &marker);
    /* the product path grabs the real screen; a headless test desktop may draw nothing,
       so this line is information, not a pass or a fail */
    {
      int scap = CaptureTemplate(marker.x - 12, marker.y - 12, 24, 24);
      int sf = 0, sfx = 0, sfy = 0;
      if (scap) sf = FindTemplate(10, &sfx, &sfy);
      Log("INFO screen grab on this desktop: captured=%d found=%d at %d,%d", scap, sf, sfx, sfy);
      g_tmpl.w = 0; g_tmpl.h = 0;
    }
    /* the same search on pixels taken straight from the pad window */
    int cw = 0, ch = 0, cap = 0, found = 0, fx = -1, fy = -1;
    DWORD *win = CaptureWindowPixels(pad, &cw, &ch);
    if (win && cw >= 340 && ch >= 240) {
      int tw = 24, th = 24, ox, oy;
      ScreenToClient(pad, &marker);
      ox = marker.x - 12; oy = marker.y - 12;
      g_tmpl.w = tw; g_tmpl.h = th;
      for (int y = 0; y < th; y++)
        for (int x = 0; x < tw; x++)
          g_tmpl.px[y * tw + x] = win[(oy + y) * cw + (ox + x)];
      cap = 1;
      found = MatchInPixels(win, cw, ch, 10, &fx, &fy);
    }
    free(win);
    int off = found ? (abs(fx - marker.x) <= 2 && abs(fy - marker.y) <= 2) : 0;
    int clicked = 0, hit = 0;
    if (off) {
      POINT pt = {fx, fy}; ClientToScreen(pad, &pt);
      clicked = ClickAt(pt.x, pt.y, 0);
      Pump(300);
      int xs5[128], ys5[128];
      int n5 = CountPadLines(padlog, xs5, ys5, 128);
      for (int i = 0; i < n5; i++)
        if (abs(xs5[i] - marker.x) <= 4 && abs(ys5[i] - marker.y) <= 4) hit = 1;
    }
    Log("%s image clicker: captured=%d found=%d at %d,%d off target=%d clicked=%d block hit=%d (want %d,%d)",
        (cap && found && off && clicked && hit) ? "PASS" : "FAIL",
        cap, found, fx, fy, !off, clicked, hit, marker.x, marker.y);
    if (!(cap && found && off && clicked && hit)) failures++;
    g_tmpl.w = 0; g_tmpl.h = 0;
  }

  /* --- test 6: auto typer writes into the pad's edit box --- */
  {
    HWND ed = GetDlgItem(pad, 5001);
    if (ed) {
      RECT er; GetWindowRect(ed, &er);
      SetForegroundWindow(pad);
      ClickAt((er.left + er.right) / 2, (er.top + er.bottom) / 2, 0);
      Pump(250);
      const wchar_t *msg = L"ClickMate OK 1.2";
      g_stop = 0;
      int typed = TypeText(msg, 5);
      Pump(500);
      wchar_t got[512] = L"";
      wchar_t tpath[MAX_PATH]; _snwprintf(tpath, MAX_PATH - 1, L"%s.typed", padlog);
      FILE *tf = _wfopen(tpath, L"rt, ccs=UTF-8");
      if (tf) { if (!fgetws(got, 511, tf)) got[0] = 0; fclose(tf); }
      int ok = typed == (int)wcslen(msg) && !wcscmp(got, msg);
      Log("%s auto typer: sent %d of %d characters, pad edit holds \"%ls\"",
          ok ? "PASS" : "FAIL", typed, (int)wcslen(msg), got);
      if (!ok) failures++;
    } else {
      Log("FAIL auto typer: the pad has no edit box"); failures++;
    }
  }

  /* --- test 7: macro records two clicks and plays them back --- */
  {
    RECT pr7; GetWindowRect(pad, &pr7);
    POINT a = {pr7.left + 80, pr7.top + 140};
    POINT b = {pr7.left + 240, pr7.top + 140};
    SetForegroundWindow(pad);
    _wremove(padlog);
    MacroStart();
    Pump(120);
    for (int k = 0; k < 2; k++) {
      POINT p = k ? b : a;
      SetCursorPos(p.x, p.y);
      Pump(140);
      INPUT in[2]; ZeroMemory(in, sizeof(in));
      in[0].type = INPUT_MOUSE; in[0].mi.dwFlags = MOUSEEVENTF_LEFTDOWN;
      in[1].type = INPUT_MOUSE; in[1].mi.dwFlags = MOUSEEVENTF_LEFTUP;
      SendInput(2, in, sizeof(INPUT));
      Pump(160);
    }
    MacroStop();
    int recorded = g_macN;
    _wremove(padlog);
    Pump(120);
    int played = MacroPlay();
    Pump(400);
    int xs7[64], ys7[64];
    int n7 = CountPadLines(padlog, xs7, ys7, 64);
    POINT ca = a, cb = b; ScreenToClient(pad, &ca); ScreenToClient(pad, &cb);
    int ha = 0, hb = 0;
    for (int i = 0; i < n7; i++) {
      if (abs(xs7[i] - ca.x) <= 4 && abs(ys7[i] - ca.y) <= 4) ha = 1;
      if (abs(xs7[i] - cb.x) <= 4 && abs(ys7[i] - cb.y) <= 4) hb = 1;
    }
    Log("%s macro: recorded %d events, played %d, pad got %d clicks (first=%d second=%d)",
        (recorded > 2 && played > 2 && n7 == 2 && ha && hb) ? "PASS" : "FAIL", recorded, played, n7, ha, hb);
    if (!(recorded > 2 && played > 2 && n7 == 2 && ha && hb)) failures++;
    g_macN = 0;
  }

  /* --- test 8: the Pro button sits on the window and nothing covers it --- */
  {
    int vis = IsWindowVisible(hProBtn) && IsWindowEnabled(hProBtn);
    g_btnSelf = hProBtn; g_btnOverlap = 0;
    EnumChildWindows(hMain, OverlapProc, 0);
    Log("%s pro button: on the window=%d covered by %d controls",
        (vis && g_btnOverlap == 0) ? "PASS" : "FAIL", vis, g_btnOverlap);
    if (!(vis && g_btnOverlap == 0)) failures++;
  }

#ifdef PRO_FULL
  /* --- test 9 (itch.io build): Pro is on from the start, no key, no activation window --- */
  {
    int on = g_proOn;
    int nokey = g_proKey[0] == 0;
    if (hPro) { DestroyWindow(hPro); hPro = NULL; }
    SendMessageW(hProBtn, BM_CLICK, 0, 0);
    Pump(500);
    int opened = hPro != NULL;
    Log("%s unlocked build: pro on at start=%d, no key stored=%d, the button opened the tools=%d",
        (on && nokey && opened) ? "PASS" : "FAIL", on, nokey, opened);
    if (!(on && nokey && opened)) failures++;
  }
#else
  /* --- test 9: a key is checked offline, refused when wrong, and remembered --- */
  {
    wchar_t buyer[64] = L"";
    int junk = ProCheckKey(L"NOT-A-KEY", buyer, 64);
    int half = ProCheckKey(L"ABCD-EFGH-JKMN", buyer, 64);
    const unsigned char *keepX = g_akX, *keepY = g_akY;
    g_akX = AK_TEST_X; g_akY = AK_TEST_Y;
    wchar_t buyer2[64] = L"";
    int good = ProCheckKey(AK_TEST_KEY, buyer2, 64);
    int keylen = (int)wcslen(AK_TEST_KEY);
    /* flip one character of the signature: the key must be refused */
    wchar_t broken[512];
    wcsncpy(broken, AK_TEST_KEY, 511); broken[511] = 0;
    int flip = 40;
    broken[flip] = (broken[flip] == L'A') ? L'B' : L'A';
    wchar_t buyer3[64] = L"";
    int tampered = ProCheckKey(broken, buyer3, 64);
    /* change the serial: the signature no longer covers it */
    wchar_t moved[512];
    wcsncpy(moved, AK_TEST_KEY, 511); moved[511] = 0;
    moved[5] = (moved[5] == L'A') ? L'B' : L'A';
    wchar_t buyer4[64] = L"";
    int reserialled = ProCheckKey(moved, buyer4, 64);
    /* cut one character off the end: the shape is wrong */
    wchar_t shortkey[512];
    wcsncpy(shortkey, AK_TEST_KEY, 511); shortkey[511] = 0;
    shortkey[keylen - 1] = 0;
    wchar_t buyer5[64] = L"";
    int truncated = ProCheckKey(shortkey, buyer5, 64);
    int saved = ProKeySave(AK_TEST_KEY);
    ProLoad();
    int on = g_proOn;
    wchar_t b2[64]; wcsncpy(b2, g_proBuyer, 63); b2[63] = 0;
    ProKeySave(L"");
    ProLoad();
    int off = !g_proOn;
    g_akX = keepX; g_akY = keepY;
    int ok9 = !junk && !half && good && !tampered && !reserialled && !truncated &&
              keylen == AK_KEY_LEN && saved && on && off && !wcscmp(b2, L"TST001");
    Log("%s activation: junk refused=%d, half refused=%d, good accepted=%d (serial %ls, %d chars), flipped sig refused=%d, changed serial refused=%d, truncated refused=%d, saved and read back=%d, off again=%d",
        ok9 ? "PASS" : "FAIL", !junk, !half, good, b2, keylen, !tampered, !reserialled, !truncated, saved && on, off);
    if (!ok9) failures++;
  }

  /* --- test 10: with no key the Pro button opens the activation window and a wrong key changes nothing --- */
  {
    if (hPro) { DestroyWindow(hPro); hPro = NULL; }
    if (hAct) { DestroyWindow(hAct); hAct = NULL; }
    SendMessageW(hProBtn, BM_CLICK, 0, 0);
    Pump(400);
    int opened = hAct != NULL;
    int proShut = hPro == NULL;
    int refused = 0;
    if (opened) {
      SetWindowTextW(hActKey, L"WRONG-KEY-123");
      SendMessageW(hActGo, BM_CLICK, 0, 0);
      Pump(300);
      refused = !g_proOn && hPro == NULL;
    }
    wchar_t path[MAX_PATH];
    _snwprintf(path, MAX_PATH - 1, L"%s-act.bmp", logpath);
    int shot = opened ? SaveHwndBmp(hAct, path) : 0;
    Log("%s activation window: opens from the button=%d, pro tools stays shut=%d, wrong key changes nothing=%d, screenshot=%d",
        (opened && proShut && refused) ? "PASS" : "FAIL", opened, proShut, refused, shot);
    if (!(opened && proShut && refused)) failures++;
  }

  /* --- test 11: a real key turns Pro on and opens the Pro tools window --- */
  {
    const unsigned char *keepX = g_akX, *keepY = g_akY;
    g_akX = AK_TEST_X; g_akY = AK_TEST_Y;
    if (hAct) {
      SetWindowTextW(hActKey, AK_TEST_KEY);
      SendMessageW(hActGo, BM_CLICK, 0, 0);
      Pump(500);
    }
    int on = g_proOn;
    int opened = hPro != NULL;
    Log("%s activation with a key: pro on=%d, pro tools opened=%d, buyer read as %ls",
        (on && opened) ? "PASS" : "FAIL", on, opened, g_proBuyer);
    if (!(on && opened)) failures++;
    g_akX = keepX; g_akY = keepY;   /* the shipped key is the real one; the test key only proved the path */
  }

#endif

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

  /* pro tools window, for the listing screenshots */
  if (hPro) {
    SetWindowTextW(hProText, L"ClickMate Pro: image clicker, auto typer, macro recorder.");
    ProLang();
    ShowWindow(hPro, SW_SHOW);
    Pump(400);
    _snwprintf(shot, MAX_PATH - 1, L"%s-pro.bmp", logpath);
    int s3 = SaveHwndBmp(hPro, shot);
    Log("%s pro tools window screenshot (%d)", s3 ? "PASS" : "WARN", s3);
    ShowWindow(hPro, SW_HIDE);
  }

  /* leave the machine unactivated: the test key is not the shipped one */
  ProKeySave(L"");
  ProLoad();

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
  ProLoad();
  wchar_t last[64]; ReadLastProfile(last, 64);
  ListProfiles();
  if (last[0]) { ReadProfile(last); LoadUI(); SetWindowTextW(hCombo, last); }
  if (forceLang >= 0) { g_lang = forceLang; ApplyLang(); }
  SetStatusText(0, 0);
  RegisterHotkeys();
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
