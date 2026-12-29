// ClickMatePro.cpp - Microsoft Store entitlement helper for the ClickMate Store build.
//
// Built with MSVC + C++/WinRT (headers ship with the Windows SDK under
// Include\<sdk-version>\cppwinrt, and windowsapp.lib ships with the SDK too).
// clickmate.c loads this DLL with LoadLibraryW + GetProcAddress, so the portable
// website build never links it and keeps working with no Store at all.
//
// Exports (all __stdcall, plain C ABI):
//   int cm_pro_init(void);          initialise WinRT once; returns 0 on success
//   int cm_pro_state(void);         1 = Pro owned, 0 = not owned, -1 = could not tell
//   int cm_pro_buy(HWND owner);     1 = now owned, 0 = customer cancelled, -1 = error
//
// Nothing here talks to the network directly: StoreContext reads the cached
// licence that the Store client keeps on the device, so the check also works
// offline (the Store refreshes the cache when the machine is online).

#include <windows.h>
#include <shobjidl_core.h>
#include <winrt/base.h>
#include <winrt/Windows.Foundation.h>
#include <winrt/Windows.Services.Store.h>

using namespace winrt;
using namespace Windows::Services::Store;

namespace {

// Partner Center -> your app -> Add-ons -> Identity: the 12-character Store ID
// of the durable "ClickMate Pro" add-on. Replace before building the Store MSIX.
constexpr wchar_t kAddOnStoreId[] = L"9XXXXXXXXXXX";

StoreContext ContextFor(HWND owner) {
  auto context = StoreContext::GetDefault();
  if (owner) {
    auto initializeWithWindow = context.as<::IInitializeWithWindow>();
    initializeWithWindow->Initialize(owner);
  }
  return context;
}

}  // namespace

extern "C" __declspec(dllexport) int __stdcall cm_pro_init(void) {
  try {
    winrt::init_apartment(winrt::apartment_type::single_threaded);
  } catch (...) {
    // Already initialised on this thread: that is fine.
  }
  return 0;
}

extern "C" __declspec(dllexport) int __stdcall cm_pro_state(void) {
  try {
    auto context = ContextFor(nullptr);
    auto licence = context.GetAppLicenseAsync().get();
    auto licenses = licence.AddOnLicenses();
    auto expected = winrt::hstring(kAddOnStoreId);
    auto iterator = licenses.First();
    while (iterator.HasCurrent()) {
      auto entry = iterator.Current();
      if (entry.Key() == expected && entry.Value().IsActive()) return 1;
      iterator.MoveNext();
    }
    return 0;
  } catch (...) {
    return -1;
  }
}

extern "C" __declspec(dllexport) int __stdcall cm_pro_buy(HWND owner) {
  try {
    auto context = ContextFor(owner);
    StorePurchaseProperties properties(L"ClickMate Pro");
    auto result = context.RequestPurchaseAsync(kAddOnStoreId, properties).get();
    switch (result.Status()) {
      case StorePurchaseStatus::Succeeded:
      case StorePurchaseStatus::AlreadyPurchased:
        return 1;
      case StorePurchaseStatus::NotPurchased:
        return 0;
      default:
        return -1;
    }
  } catch (...) {
    return -1;
  }
}
