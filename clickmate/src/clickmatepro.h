/* clickmatepro.h - C side of the ClickMate Pro entitlement helper.
   Only compiled into the Store build (STORE_BUILD); the portable build
   includes nothing and stays a single self-contained exe. */
#ifndef CLICKMATE_PRO_H
#define CLICKMATE_PRO_H

#include <windows.h>

typedef int (__stdcall *CM_PRO_INIT)(void);
typedef int (__stdcall *CM_PRO_STATE)(void);
typedef int (__stdcall *CM_PRO_BUY)(HWND);

/* 1 = Pro owned, 0 = not owned, -1 = unknown (no helper, Store unavailable). */
static int ProQuery(void) {
  HMODULE dll = LoadLibraryW(L"ClickMatePro.dll");
  if (!dll) return -1;
  CM_PRO_INIT init = (CM_PRO_INIT)(void *)GetProcAddress(dll, "cm_pro_init");
  CM_PRO_STATE state = (CM_PRO_STATE)(void *)GetProcAddress(dll, "cm_pro_state");
  if (!init || !state) return -1;
  init();
  return state();
}

/* Opens the Store purchase dialog. 1 = bought, 0 = cancelled, -1 = error. */
static int ProBuy(HWND owner) {
  HMODULE dll = LoadLibraryW(L"ClickMatePro.dll");
  if (!dll) return -1;
  CM_PRO_BUY buy = (CM_PRO_BUY)(void *)GetProcAddress(dll, "cm_pro_buy");
  if (!buy) return -1;
  return buy(owner);
}

#endif /* CLICKMATE_PRO_H */
