#include "ts.h"
#include <string.h>
#include <stdio.h>
#include <urlmon.h>

AppState g;
static WCHAR g_dir[MAX_PATH];

static void AppDir(void)
{
    if (g_dir[0]) return;
    GetModuleFileNameW(NULL, g_dir, MAX_PATH);
    WCHAR *p = wcsrchr(g_dir, L'\\');
    if (p) *p = 0;
}

/* run a command line; capture stdout into out, stderr into err, parse progress */
static int RunCmd(WCHAR *cmd, char *out, int outcap, char *err, int errcap, int wantPct)
{
    SECURITY_ATTRIBUTES sa; STARTUPINFOW si; PROCESS_INFORMATION pi;
    HANDLE rdO = NULL, wrO = NULL, rdE = NULL, wrE = NULL;
    int rc = -1; char buf[4096]; DWORD got; int total = 0, etot = 0;
    sa.nLength = sizeof(sa); sa.lpSecurityDescriptor = NULL; sa.bInheritHandle = TRUE;
    if (!CreatePipe(&rdO, &wrO, &sa, 0)) return -1;
    SetHandleInformation(rdO, HANDLE_FLAG_INHERIT, 0);
    if (!CreatePipe(&rdE, &wrE, &sa, 0)){ CloseHandle(rdO); CloseHandle(wrO); return -1; }
    SetHandleInformation(rdE, HANDLE_FLAG_INHERIT, 0);
    memset(&si, 0, sizeof(si)); si.cb = sizeof(si);
    si.dwFlags = STARTF_USESTDHANDLES | STARTF_USESHOWWINDOW;
    si.wShowWindow = SW_HIDE;
    si.hStdOutput = wrO; si.hStdError = wrE; si.hStdInput = NULL;
    memset(&pi, 0, sizeof(pi));
    if (CreateProcessW(NULL, cmd, NULL, NULL, TRUE, CREATE_NO_WINDOW, NULL, NULL, &si, &pi)){
        CloseHandle(wrO); CloseHandle(wrE); wrO = wrE = NULL;
        for (;;){
            DWORD avail = 0;
            if (PeekNamedPipe(rdE, NULL, 0, NULL, &avail, NULL) && avail){
                if (ReadFile(rdE, buf, sizeof(buf)-1 < avail ? sizeof(buf)-1 : avail, &got, NULL) && got){
                    buf[got] = 0;
                    if (err && etot < errcap - 1){
                        int cp = (int)((got < (DWORD)(errcap-1-etot)) ? got : (DWORD)(errcap-1-etot));
                        memcpy(err+etot, buf, cp); etot += cp; err[etot] = 0;
                    }
                    if (wantPct){
                        char *p = strstr(buf, "progress =");
                        if (p){ int v = atoi(p + 10); if (v >= 0 && v <= 100){ g.pct = v; if (g_hwnd) PostMessage(g_hwnd, WM_APP_STATE, 0, 0); } }
                    }
                }
            } else {
                if (WaitForSingleObject(pi.hProcess, 40) == WAIT_OBJECT_0){
                    while (PeekNamedPipe(rdE, NULL, 0, NULL, &avail, NULL) && avail){
                        if (!ReadFile(rdE, buf, sizeof(buf)-1 < avail ? sizeof(buf)-1 : avail, &got, NULL) || !got) break;
                        buf[got] = 0;
                        if (err && etot < errcap - 1){
                            int cp = (int)((got < (DWORD)(errcap-1-etot)) ? got : (DWORD)(errcap-1-etot));
                            memcpy(err+etot, buf, cp); etot += cp; err[etot] = 0;
                        }
                        if (wantPct){ char *p = strstr(buf, "progress ="); if (p){ int v = atoi(p+10); if (v>=0&&v<=100) g.pct = v; } }
                    }
                    break;
                }
                if (g.stopReq) TerminateProcess(pi.hProcess, 1);
            }
            if (out && total < outcap - 1){
                DWORD avail2 = 0;
                if (PeekNamedPipe(rdO, NULL, 0, NULL, &avail2, NULL) && avail2){
                    if (ReadFile(rdO, buf, sizeof(buf)-1 < avail2 ? sizeof(buf)-1 : avail2, &got, NULL) && got){
                        int cp = (int)((got < (DWORD)(outcap-1-total)) ? got : (DWORD)(outcap-1-total));
                        memcpy(out+total, buf, cp); total += cp; out[total] = 0;
                    }
                }
            }
        }
        DWORD ec = 1;
        GetExitCodeProcess(pi.hProcess, &ec);
        rc = (int)ec;
        CloseHandle(pi.hProcess); CloseHandle(pi.hThread);
    }
    if (rdO) CloseHandle(rdO);
    if (wrO) CloseHandle(wrO);
    if (rdE) CloseHandle(rdE);
    if (wrE) CloseHandle(wrE);
    return rc;
}

/* duration from ffmpeg banner: "Duration: 00:01:23.45" */
double ProbeDuration(const WCHAR *path)
{
    WCHAR cmd[1400]; static char err[8192];
    AppDir();
    err[0] = 0;
    _snwprintf(cmd, 1400, L"\"%s\\engine\\ffmpeg.exe\" -hide_banner -i \"%s\"", g_dir, path);
    RunCmd(cmd, NULL, 0, err, sizeof(err), 0);
    char *p = strstr(err, "Duration:");
    if (!p) return 0;
    int h = 0, m = 0; double s = 0;
    if (sscanf(p + 9, "%d:%d:%lf", &h, &m, &s) != 3) return 0;
    return h*3600.0 + m*60.0 + s;
}

static const WCHAR *ModelFile(void)
{
    return (g.model == 0) ? L"ggml-tiny.bin" : (g.model == 1 ? L"ggml-base.bin" : L"ggml-small.bin");
}

int EnsureModel(void)
{
    WCHAR path[MAX_PATH], url[512];
    AppDir();
    _snwprintf(path, MAX_PATH, L"%s\\models\\%s", g_dir, ModelFile());
    if (GetFileAttributesW(path) != INVALID_FILE_ATTRIBUTES) return 1;
    CreateDirectoryW(L"models", NULL);
    WCHAR mdir[MAX_PATH];
    _snwprintf(mdir, MAX_PATH, L"%s\\models", g_dir);
    CreateDirectoryW(mdir, NULL);
    _snwprintf(url, 512, L"https://huggingface.co/ggerganov/whisper.cpp/resolve/main/%s", ModelFile());
    if (g_hwnd){
        WCHAR msg[512];
        _snwprintf(msg, 512, L"%s\n%s", T(S_NOMODEL), url);
        lstrcpynW(g.status, msg, 512);
        PostMessage(g_hwnd, WM_APP_STATE, 0, 0);
    }
    HRESULT hr = URLDownloadToFileW(NULL, url, path, 0, NULL);
    return SUCCEEDED(hr);
}

static void MakeStem(const WCHAR *path, WCHAR *stem)
{
    const WCHAR *b = wcsrchr(path, L'\\'); if (!b) b = path; else b++;
    lstrcpynW(stem, b, MAX_PATH);
    WCHAR *dot = wcsrchr(stem, L'.');
    if (dot && dot != stem) *dot = 0;
}

static void JoinDir(const WCHAR *path, WCHAR *dir)
{
    lstrcpynW(dir, path, MAX_PATH);
    WCHAR *p = wcsrchr(dir, L'\\');
    if (p) *p = 0;
}

/* process one queued file; returns 0 on success */
int ProcessOne(int i)
{
    AppDir();
    WCHAR tmp[MAX_PATH], wav[MAX_PATH], base[MAX_PATH], cmd[2400], stem[MAX_PATH], outdir[MAX_PATH];
    GetTempPathW(MAX_PATH, tmp);
    const WCHAR *lang = (g.lang == 1) ? L"en" : (g.lang == 2 ? L"ar" : L"auto");

    g.cur = i; g.pct = 0;
    g.jobs[i].state = 1;
    lstrcpynW(g.status, g.jobs[i].path, 512);
    if (g_hwnd) PostMessage(g_hwnd, WM_APP_STATE, 0, 0);

    _snwprintf(wav, MAX_PATH, L"%sts_%u.wav", tmp, (unsigned)GetCurrentProcessId());
    _snwprintf(cmd, 2400, L"\"%s\\engine\\ffmpeg.exe\" -y -v error -i \"%s\" -vn -ar 16000 -ac 1 -c:a pcm_s16le \"%s\"", g_dir, g.jobs[i].path, wav);
    if (RunCmd(cmd, NULL, 0, NULL, 0, 0) != 0 || g.stopReq){
        g.jobs[i].state = 3;
        if (g_hwnd) PostMessage(g_hwnd, WM_APP_STATE, 0, 0);
        DeleteFileW(wav);
        return 3;
    }

    _snwprintf(base, MAX_PATH, L"%sts_out_%u", tmp, (unsigned)GetCurrentProcessId());
    WCHAR f1[MAX_PATH];
    const WCHAR *exts[3] = { L".txt", L".srt", L".vtt" };
    for (int k = 0; k < 3; k++){ lstrcpynW(f1, base, MAX_PATH); lstrcatW(f1, exts[k]); DeleteFileW(f1); }

    _snwprintf(cmd, 2400, L"\"%s\\engine\\whisper-cli.exe\" -m \"%s\\models\\%s\" -f \"%s\" -l %s -otxt -osrt -ovtt -of \"%s\"",
               g_dir, g_dir, ModelFile(), wav, lang, base);
    int rc = RunCmd(cmd, NULL, 0, NULL, 0, 1);
    DeleteFileW(wav);
    if (rc != 0 || g.stopReq){
        g.jobs[i].state = 3;
        if (g_hwnd) PostMessage(g_hwnd, WM_APP_STATE, 0, 0);
        return 3;
    }

    if (g.outDir[0]) lstrcpynW(outdir, g.outDir, MAX_PATH); else JoinDir(g.jobs[i].path, outdir);
    MakeStem(g.jobs[i].path, stem);
    struct { const WCHAR *ext; int want; } outs[3] = { { L".txt", g.outTxt }, { L".srt", g.outSrt }, { L".vtt", g.outVtt } };
    for (int k = 0; k < 3; k++){
        WCHAR src[MAX_PATH], dst[MAX_PATH];
        _snwprintf(src, MAX_PATH, L"%s%s", base, outs[k].ext);
        _snwprintf(dst, MAX_PATH, L"%s\\%s%s", outdir, stem, outs[k].ext);
        if (outs[k].want){
            DWORD moveFlags = MOVEFILE_REPLACE_EXISTING | MOVEFILE_COPY_ALLOWED;
            if (!MoveFileExW(src, dst, moveFlags)){
                _snwprintf(dst, MAX_PATH, L"%s\\%s_out%s", outdir, stem, outs[k].ext);
                if (!MoveFileExW(src, dst, moveFlags)){
                    g.jobs[i].state = 3;
                    if (g_hwnd) PostMessage(g_hwnd, WM_APP_STATE, 0, 0);
                    return 3;
                }
            }
        } else DeleteFileW(src);
    }
    g.jobs[i].state = 2;
    g.jobs[i].pct = 100;
    AddTrialSec(g.jobs[i].dur > 0 ? g.jobs[i].dur : 0);
    if (g_hwnd) PostMessage(g_hwnd, WM_APP_STATE, 0, 0);
    return 0;
}

static DWORD WINAPI Worker(LPVOID unused)
{
    (void)unused;
    if (!EnsureModel()){
        lstrcpynW(g.status, T(S_NOMODEL), 512);
        g.running = 0;
        if (g_hwnd){ PostMessage(g_hwnd, WM_APP_STATE, 0, 0); PostMessage(g_hwnd, WM_APP_STATE + 1, 0, 0); }
        return 0;
    }
    for (int i = 0; i < g.count; i++){
        if (g.stopReq) break;
        if (g.jobs[i].state == 2) continue;
        if (!IsLicensed() && GetTrialSec() >= TRIAL_SEC){
            lstrcpynW(g.status, T(S_TRIALOVER), 512);
            if (g_hwnd) PostMessage(g_hwnd, WM_APP_STATE, 0, 0);
            break;
        }
        ProcessOne(i);
    }
    g.running = 0;
    if (!g.stopReq) lstrcpynW(g.status, T(S_DONEALL), 512);
    else lstrcpynW(g.status, T(S_STOPPED), 512);
    if (g_hwnd){ PostMessage(g_hwnd, WM_APP_STATE, 0, 0); PostMessage(g_hwnd, WM_APP_STATE + 1, 0, 0); }
    return 0;
}

void JobStart(void)
{
    if (InterlockedCompareExchange(&g.running, 1, 0) != 0) return;
    g.stopReq = 0;
    for (int i = 0; i < g.count; i++) if (g.jobs[i].state == 1) g.jobs[i].state = 0;
    CreateThread(NULL, 0, Worker, NULL, 0, NULL);
}

void JobStop(void)
{
    g.stopReq = 1;
}

/* headless self test: Transcribe.exe --selftest <file> <lang> <outdir> <report> */
int Selftest(const WCHAR *file, const WCHAR *lang, const WCHAR *outdir, const WCHAR *report)
{
    FILE *f;
    g.count = 1; g.cur = 0; g.pct = 0; g.stopReq = 0;
    g.outTxt = g.outSrt = g.outVtt = 1;
    g.lang = (lstrcmpiW(lang, L"ar") == 0) ? 2 : (lstrcmpiW(lang, L"en") == 0 ? 1 : 0);
    g.model = 1;
    lstrcpynW(g.outDir, outdir, MAX_PATH);
    lstrcpynW(g.jobs[0].path, file, MAX_PATH);
    g.jobs[0].state = 0;

    ULONGLONG t0 = GetTickCount64();
    double dur = ProbeDuration(file);
    ULONGLONG t1 = GetTickCount64();
    int ok = 0;
    if (EnsureModel()){
        int r = ProcessOne(0);
        ok = (r == 0);
    }
    WCHAR checkStem[MAX_PATH], checkTxt[MAX_PATH];
    MakeStem(file, checkStem);
    _snwprintf(checkTxt, MAX_PATH, L"%s\\%s.txt", outdir, checkStem);
    char checkHead[1200] = {0};
    FILE *checkFile = NULL;
    if (ok && _wfopen_s(&checkFile, checkTxt, L"rb") == 0 && checkFile){
        size_t n = fread(checkHead, 1, sizeof(checkHead)-1, checkFile);
        checkHead[n] = 0;
        fclose(checkFile);
        if (n == 0) ok = 0;
    } else ok = 0;
    if (ok && lstrcmpiW(lang, L"en") == 0){
        char lower[1200]; size_t k = 0;
        for (; checkHead[k] && k < sizeof(lower)-1; k++){
            char c = checkHead[k];
            lower[k] = (c >= 'A' && c <= 'Z') ? (char)(c + ('a' - 'A')) : c;
        }
        lower[k] = 0;
        if (!strstr(lower, "ask not what your country")) ok = 0;
    } else if (ok && lstrcmpiW(lang, L"ar") == 0){
        int hasArabic = 0;
        for (size_t k = 0; checkHead[k] && checkHead[k+1]; k++){
            unsigned char a = (unsigned char)checkHead[k];
            unsigned char b = (unsigned char)checkHead[k+1];
            if (a >= 0xD8 && a <= 0xDB && (b & 0xC0) == 0x80){ hasArabic = 1; break; }
        }
        if (!hasArabic) ok = 0;
    }
    ULONGLONG t2 = GetTickCount64();

    _wfopen_s(&f, report, L"wb");
    if (f){
        fprintf(f, "selftest\n");
        fprintf(f, "input=%ls\n", file);
        fprintf(f, "lang=%ls model=base\n", lang);
        fprintf(f, "audio_seconds=%.2f\n", dur);
        fprintf(f, "probe_ms=%llu\n", (unsigned long long)(t1 - t0));
        fprintf(f, "transcribe_ms=%llu\n", (unsigned long long)(t2 - t1));
        if (dur > 0) fprintf(f, "realtime_factor=%.2fx\n", dur / ((t2 - t1) / 1000.0));
        fprintf(f, "exit=%d\n", ok ? 0 : 1);
        WCHAR stem[MAX_PATH]; MakeStem(file, stem);
        const WCHAR *exts[3] = { L".txt", L".srt", L".vtt" };
        for (int k = 0; k < 3; k++){
            WCHAR p[MAX_PATH]; WIN32_FILE_ATTRIBUTE_DATA fa;
            _snwprintf(p, MAX_PATH, L"%s\\%s%s", outdir, stem, exts[k]);
            if (GetFileAttributesExW(p, GetFileExInfoStandard, &fa))
                fprintf(f, "out%ls bytes=%lu\n", exts[k], (unsigned long)fa.nFileSizeLow);
            else fprintf(f, "out%ls MISSING\n", exts[k]);
        }
        WCHAR tp[MAX_PATH]; char head[1200] = {0};
        _snwprintf(tp, MAX_PATH, L"%s\\%s.txt", outdir, stem);
        FILE *tf = NULL;
        if (_wfopen_s(&tf, tp, L"rb") == 0 && tf){
            size_t n = fread(head, 1, sizeof(head)-1, tf); head[n] = 0; fclose(tf);
            fprintf(f, "text_head=%s\n", head);
        }
        fclose(f);
    }
    return ok ? 0 : 1;
}
