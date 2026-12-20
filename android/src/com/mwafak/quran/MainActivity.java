package com.mwafak.quran;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/* التطبيق كله صفحة القرآن نفسها اللي على الموقع، لكن من جوه الجهاز:
   الملفات كلها في الـ assets، والتلاوة بتتحمّل مرة واحدة وتتخزن على الجهاز. */
public class MainActivity extends Activity {

    private WebView web;
    private LocalServer server;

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

        web.setBackgroundColor(0xFFF6F7FB);
        setContentView(web);

        int port = server == null ? 0 : server.getPort();
        if (port > 0) {
            web.loadUrl("http://127.0.0.1:" + port + "/quran/");
        } else {
            web.loadData("<html dir=rtl><body style='font-family:sans-serif;padding:24px'>"
                    + "مش قادر أشغّل القرآن. اقفل التطبيق وافتحه تاني.</body></html>",
                    "text/html; charset=utf-8", "UTF-8");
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

    /* زرار الرجوع: يقفل الفهرس أو يرجع للصفحة اللي قبلها، ولو مفيش حاجة يخرج */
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
