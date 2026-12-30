#include "ts.h"
#include "pubkey.h"
#include <string.h>
#include <stdio.h>

/* Signature verification lives in rsa.c; the public key is public data.
   The private key never ships and is never in this repository. */
int LicenseVerify(const char *text, const char *mod_hex);

static const WCHAR *REG_PATH = L"Software\\ToolsLibrary\\Transcribe";

static DWORD Mix(DWORD v){ return (v ^ 0x5A5A5A5A) + 0x1F3D; }

static void ToUtf8(const WCHAR *w, char *out, int cap)
{
    if (!w || !w[0]){ out[0] = 0; return; }
    WideCharToMultiByte(CP_UTF8, 0, w, -1, out, cap, NULL, NULL);
}

int LicenseCheck(const WCHAR *text)
{
    char u8[4096];
    if (!text || !text[0]) return 0;
    ToUtf8(text, u8, sizeof(u8));
    return LicenseVerify(u8, PUBKEY_MODULUS_HEX);
}

static int ReadLicReg(WCHAR *buf, int cch)
{
    HKEY k; DWORD cb = (DWORD)(cch * sizeof(WCHAR));
    if (RegOpenKeyExW(HKEY_CURRENT_USER, REG_PATH, 0, KEY_READ, &k) != ERROR_SUCCESS) return 0;
    int ok = (RegQueryValueExW(k, L"L", NULL, NULL, (LPBYTE)buf, &cb) == ERROR_SUCCESS);
    RegCloseKey(k);
    if (ok) buf[cch-1] = 0;
    return ok;
}

int IsLicensed(void)
{
    WCHAR buf[4096];
    if (!ReadLicReg(buf, 4096)) return 0;
    return LicenseCheck(buf);
}

void LicenseInstall(const WCHAR *text)
{
    HKEY k;
    if (RegCreateKeyExW(HKEY_CURRENT_USER, REG_PATH, 0, NULL, 0, KEY_WRITE, NULL, &k, NULL) == ERROR_SUCCESS){
        RegSetValueExW(k, L"L", 0, REG_SZ, (const BYTE*)text, (DWORD)((lstrlenW(text)+1)*sizeof(WCHAR)));
        RegCloseKey(k);
    }
}

double GetTrialSec(void)
{
    HKEY k; DWORD t=0, c=0, sz=sizeof(t);
    if (RegOpenKeyExW(HKEY_CURRENT_USER, REG_PATH, 0, KEY_READ, &k) != ERROR_SUCCESS) return 0;
    RegQueryValueExW(k, L"T", NULL, NULL, (LPBYTE)&t, &sz);
    sz = sizeof(c);
    RegQueryValueExW(k, L"TC", NULL, NULL, (LPBYTE)&c, &sz);
    RegCloseKey(k);
    if (c != Mix(t)) return 0;
    return (double)t;
}

void AddTrialSec(double sec)
{
    HKEY k; DWORD t;
    t = (DWORD)(GetTrialSec() + sec);
    if (RegCreateKeyExW(HKEY_CURRENT_USER, REG_PATH, 0, NULL, 0, KEY_WRITE, NULL, &k, NULL) == ERROR_SUCCESS){
        DWORD c = Mix(t);
        RegSetValueExW(k, L"T", 0, REG_DWORD, (const BYTE*)&t, sizeof(t));
        RegSetValueExW(k, L"TC", 0, REG_DWORD, (const BYTE*)&c, sizeof(c));
        RegCloseKey(k);
    }
}

/* headless license check: Transcribe.exe --checklicense <file>  -> exit 0 ok, 1 bad */
int CheckLicenseFile(const WCHAR *path)
{
    FILE *f = NULL; char buf[4096]; size_t n;
    if (_wfopen_s(&f, path, L"rb") != 0 || !f) return 1;
    n = fread(buf, 1, sizeof(buf)-1, f); buf[n] = 0; fclose(f);
    for (size_t i = 0; i < n; i++) if (buf[i] == '\r' || buf[i] == '\n'){ buf[i] = 0; break; }
    return LicenseVerify(buf, PUBKEY_MODULUS_HEX) ? 0 : 1;
}
