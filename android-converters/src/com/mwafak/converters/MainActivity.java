package com.mwafak.converters;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.ConsoleMessage;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.ArrayList;

/* The two converters from the site, inside the phone: the pages and their
   libraries live in assets and are served from 127.0.0.1, so the app works with
   no internet at all. Picking a file opens the system picker; a finished .docx or
   .pdf is written straight into the phone's Downloads folder. */
public class MainActivity extends Activity {

    private static final int PICK_FILE = 11;
    private static final String TEST_PATH_EXTRA = "com.mwafak.converters.TEST_PATH";

    private WebView web;
    private LocalServer server;
    private ValueCallback<Uri[]> pending;

    /* Android 9 and older: writing to Downloads needs the user's yes first.
       The finished file waits here until they answer. */
    private static final int ASK_STORAGE = 12;
    private byte[] waitingBytes;
    private String waitingName;
    private String waitingMime;

    /* The page makes its file with a blob URL and clicks a link. A WebView will
       not download that, so the blob is read here and handed to Android. */
    private static final String HOOK =
        "(function(){if(window.__andHook)return;window.__andHook=1;" +
        "var c=HTMLAnchorElement.prototype.click;" +
        "HTMLAnchorElement.prototype.click=function(){" +
        " try{if(this.download&&this.href&&this.href.indexOf('blob:')===0){" +
        "  var name=this.download;" +
        "  fetch(this.href).then(function(r){return r.blob();}).then(function(b){" +
        "   var fr=new FileReader();" +
        "   fr.onload=function(){var s=String(fr.result);var i=s.indexOf(',');" +
        "    window.Android.save(s.substring(i+1),name,b.type||'application/octet-stream');};" +
        "   fr.readAsDataURL(b);" +
        "  }).catch(function(e){window.Android.failed(String(e));});" +
        "  return;" +
        " }}catch(e){}" +
        " return c.apply(this,arguments);};})();";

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
        s.setAllowFileAccess(false);
        s.setLoadWithOverviewMode(false);
        s.setUseWideViewPort(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        web.addJavascriptInterface(new Bridge(), "Android");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return openOutside(url);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return openOutside(req.getUrl().toString());
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                view.evaluateJavascript(HOOK, null);
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage message) {
                String text = message == null ? null : message.message();
                if (text != null && text.startsWith("CONVERTER_SMOKE_")) {
                    Log.i("ConvertersSmoke", text);
                    return true;
                }
                return super.onConsoleMessage(message);
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, WebChromeClient.FileChooserParams params) {
                if (pending != null) pending.onReceiveValue(null);
                pending = cb;
                try {
                    Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("*/*");
                    String[] accept = params.getAcceptTypes();
                    if (accept != null) {
                        ArrayList<String> mimes = new ArrayList<String>();
                        for (String a : accept) {
                            if (a != null && a.indexOf('/') > 0) mimes.add(a);
                        }
                        if (!mimes.isEmpty()) {
                            i.putExtra(Intent.EXTRA_MIME_TYPES, mimes.toArray(new String[0]));
                        }
                    }
                    startActivityForResult(Intent.createChooser(i, "Choose a file"), PICK_FILE);
                    return true;
                } catch (Exception e) {
                    pending = null;
                    return false;
                }
            }
        });

        web.setBackgroundColor(0xFFF6F7FB);
        setContentView(web);

        loadAppPage(getIntent());
    }

    private void loadAppPage(Intent intent) {
        int port = server == null ? 0 : server.getPort();
        if (port > 0) {
            String path = "/";
            String testPath = intent == null ? null : intent.getStringExtra(TEST_PATH_EXTRA);
            if ("/tests/converter-smoke.html".equals(testPath)
                    || "/tests/converter-smoke.html?only=word-to-pdf".equals(testPath)) {
                path = testPath;
            }
            web.loadUrl("http://127.0.0.1:" + port + path);
        } else {
            web.loadData("<html><body style='font-family:sans-serif;padding:24px'>"
                    + "The app could not open its own pages. Close it and open it again.</body></html>",
                    "text/html; charset=utf-8", "UTF-8");
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (web != null) loadAppPage(intent);
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        if (request == PICK_FILE) {
            Uri[] out = null;
            if (result == RESULT_OK && data != null && data.getData() != null) {
                out = new Uri[]{data.getData()};
            }
            if (pending != null) {
                pending.onReceiveValue(out);
                pending = null;
            }
            return;
        }
        super.onActivityResult(request, result, data);
    }

    private boolean openOutside(String url) {
        if (url == null) return true;
        if (url.startsWith("http://127.0.0.1")) return false;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (Exception ignored) {
        }
        return true;
    }

    private void toast(final String msg) {
        runOnUiThread(new Runnable() {
            public void run() { Toast.makeText(MainActivity.this, msg, Toast.LENGTH_LONG).show(); }
        });
    }

    public class Bridge {
        @JavascriptInterface
        public void save(String base64, String name, String mime) {
            try {
                final byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                if (Build.VERSION.SDK_INT >= 23 && Build.VERSION.SDK_INT < 29
                        && checkSelfPermission(android.Manifest.permission.WRITE_EXTERNAL_STORAGE)
                        != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    final String n = name;
                    final String m = mime;
                    runOnUiThread(new Runnable() {
                        public void run() {
                            waitingBytes = bytes;
                            waitingName = n;
                            waitingMime = m;
                            requestPermissions(new String[]{
                                    android.Manifest.permission.WRITE_EXTERNAL_STORAGE}, ASK_STORAGE);
                        }
                    });
                    return;
                }
                saveNow(bytes, name, mime);
            } catch (Exception e) {
                toast("Could not save the file: " + e.getMessage());
            }
        }

        @JavascriptInterface
        public void failed(String message) {
            toast("Conversion failed: " + message);
        }
    }

    private void saveNow(byte[] bytes, String name, String mime) {
        try {
            String where = write(bytes, name, mime);
            toast("Saved to " + where + "/" + name);
        } catch (Exception e) {
            toast("Could not save the file: " + e.getMessage());
        }
    }

    @Override
    public void onRequestPermissionsResult(int request, String[] permissions, int[] results) {
        if (request != ASK_STORAGE || waitingBytes == null) return;
        if (results.length > 0 && results[0] == android.content.pm.PackageManager.PERMISSION_GRANTED) {
            saveNow(waitingBytes, waitingName, waitingMime);
        } else {
            toast("Allow storage access to save the file, then tap Download again.");
        }
        waitingBytes = null;
    }

    private String write(byte[] bytes, String name, String mime) throws Exception {
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.Downloads.DISPLAY_NAME, name);
            v.put(MediaStore.Downloads.MIME_TYPE, mime);
            v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
            Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (uri == null) throw new Exception("no Downloads entry");
            OutputStream out = getContentResolver().openOutputStream(uri);
            if (out == null) throw new Exception("no stream");
            out.write(bytes);
            out.close();
            return "Downloads";
        }
        File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
        if (!dir.exists()) dir.mkdirs();
        File f = new File(dir, name);
        FileOutputStream out = new FileOutputStream(f);
        out.write(bytes);
        out.close();
        return "Downloads";
    }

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
