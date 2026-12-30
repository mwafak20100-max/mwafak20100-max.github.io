#pragma once
#ifndef UNICODE
#define UNICODE
#endif
#ifndef _UNICODE
#define _UNICODE
#endif
#include <windows.h>
#include <commctrl.h>

#define APP_NAME    L"Transcribe"
#define APP_TITLE   L"Transcribe 1.0"
#define APP_VER     L"1.0.0"
#define MAX_FILES   64
#define TRIAL_SEC   600.0
#define WM_APP_STATE (WM_APP + 1)

typedef struct {
    WCHAR path[MAX_PATH];
    double dur;
    int state;   /* 0 pending, 1 running, 2 done, 3 error, 4 skipped */
    int pct;
} Job;

typedef struct {
    Job  jobs[MAX_FILES];
    int  count;
    int  lang;    /* 0 auto, 1 en, 2 ar */
    int  model;   /* 0 tiny, 1 base, 2 small */
    int  outTxt, outSrt, outVtt;
    WCHAR outDir[MAX_PATH];
    volatile LONG running;
    volatile LONG stopReq;
    int  cur;
    int  pct;
    WCHAR status[512];
} AppState;

/* string ids */
enum {
    S_TITLE = 0, S_ADD, S_REMOVE, S_CLEAR, S_START, S_STOP,
    S_LANG, S_LANGAUTO, S_LANGEN, S_LANGAR,
    S_MODEL, S_MODEL_TINY, S_MODEL_BASE, S_MODEL_SMALL,
    S_FORMATS, S_OUTDIR, S_BROWSE, S_BESIDE,
    S_TRIAL, S_ACTIVATE, S_ACTIVATED, S_DRAGHINT,
    S_COLFILE, S_COLDUR, S_COLSTAT, S_COLPROG,
    S_ST_PENDING, S_ST_RUN, S_ST_DONE, S_ST_ERR,
    S_READY, S_WORKING, S_DONEALL, S_STOPPED,
    S_NEEDKEY, S_BADKEY, S_KEYOK, S_TRIALOVER, S_ENTERKEY,
    S_NOMODEL, S_NOENGINE, S_TITLE_SHORT, S_COUNT
};

const WCHAR *T(int id);
void  ApplyLanguage(void);
void  Layout(void);
void  RefreshUI(void);
void  ActivateDialog(void);
void  AddFilesDialog(void);
void  RefreshList(void);
void  UpdateTrialLabel(void);

int   IsLicensed(void);
int   LicenseCheck(const WCHAR *text);
int   CheckLicenseFile(const WCHAR *path);
void  LicenseInstall(const WCHAR *text);
double GetTrialSec(void);
void  AddTrialSec(double sec);


/* control ids */
enum { ID_ADD=1001, ID_REM, ID_CLEAR, ID_START, ID_ACT, ID_LANGBTN, ID_CBLANG,
       ID_CBMODEL, ID_TXT, ID_SRT, ID_VTT, ID_OUT, ID_BROWSE, ID_TMR };
extern HWND g_lblLang, g_lblModel, g_lblFmt, g_lblOut, g_btnClear;
extern HFONT g_font;

void  JobStart(void);
void  JobStop(void);
double ProbeDuration(const WCHAR *path);

extern AppState g;
extern int   g_uiLang;   /* 0 en, 1 ar */
extern HWND  g_hwnd, g_list, g_btnAdd, g_btnRem, g_btnStart, g_btnAct,
             g_btnLang, g_cbLang, g_cbModel, g_chkTxt, g_chkSrt, g_chkVtt,
             g_edOut, g_btnBrowse, g_prog, g_status, g_lblTrial, g_lblHint;
