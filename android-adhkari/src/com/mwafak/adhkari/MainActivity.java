package com.mwafak.adhkari;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.GeolocationPermissions;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/* التطبيق كله صفحات «أذكار الصباح والمساء» نفسها اللي على الموقع، لكن من جوه
   الجهاز: الملفات كلها في الـ assets، وبيشتغل بدون إنترنت. */
public class MainActivity extends Activity {

    private WebView web;
    private LocalServer server;

    /* إذن الموقع بيتطلب بس لما الصفحة نفسها تطلبه (تبويب القبلة)، مش أول ما التطبيق يفتح. */
    private GeolocationPermissions.Callback geoCb;
    private String geoOrigin;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);

        try {
            server = new LocalServer(getApplicationContext());
            server.start();
        } catch (Exception e) {
            server = null;
        }

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(false);
        s.setUseWideViewPort(false);
        s.setAllowFileAccess(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return openOutside(url);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return openOutside(req.getUrl().toString());
            }
        });

        /* الموقع محتاج إذن الموقع الجغرافي عشان يحسب القبلة.
           الإذن بيتطلب وقت الحاجة بس: أول ما المستخدم يفتح تبويب القبلة ويضغط «حدد موقعي». */
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
                boolean fineGranted = checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION) == android.content.pm.PackageManager.PERMISSION_GRANTED;
                boolean coarseGranted = checkSelfPermission(android.Manifest.permission.ACCESS_COARSE_LOCATION) == android.content.pm.PackageManager.PERMISSION_GRANTED;
                if (fineGranted || coarseGranted) {
                    cb.invoke(origin, true, false);
                    return;
                }
                geoCb = cb;
                geoOrigin = origin;
                requestPermissions(new String[]{
                        android.Manifest.permission.ACCESS_FINE_LOCATION,
                        android.Manifest.permission.ACCESS_COARSE_LOCATION}, 7);
            }
        });

        web.setBackgroundColor(0xFFFBF8F0);
        setContentView(web);

        int port = server == null ? 0 : server.getPort();
        if (port > 0) {
            web.loadUrl("http://127.0.0.1:" + port + "/islamic/");
        } else {
            web.loadData("<html dir=rtl><body style='font-family:sans-serif;padding:24px'>"
                    + "مش قادر أفتح أذكاري. اقفل التطبيق وافتحه تاني.</body></html>",
                    "text/html; charset=utf-8", "UTF-8");
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        super.onRequestPermissionsResult(code, perms, results);
        if (code != 7) return;
        boolean fineGranted = checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION) == android.content.pm.PackageManager.PERMISSION_GRANTED;
        boolean coarseGranted = checkSelfPermission(android.Manifest.permission.ACCESS_COARSE_LOCATION) == android.content.pm.PackageManager.PERMISSION_GRANTED;
        boolean granted = fineGranted || coarseGranted;
        if (geoCb != null) {
            geoCb.invoke(geoOrigin, granted, false);
            geoCb = null;
            geoOrigin = null;
        }
    }

    /* أي لينك برّه التطبيق يفتح في المتصفح */
    private boolean openOutside(String url) {
        if (url == null) return true;
        if (url.startsWith("http://127.0.0.1")) return false;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (Exception ignored) {
        }
        return true;
    }

    /* زرار الرجوع في الأندرويد بيرجع خطوة في صفحات التطبيق، وبيقفل لو مفيش صفحة قبلها */
    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) {
            web.goBack();
            return;
        }
        finish();
    }

    @Override
    protected void onDestroy() {
        if (server != null) server.stop();
        if (web != null) {
            web.loadUrl("about:blank");
            web.destroy();
        }
        super.onDestroy();
    }
}
