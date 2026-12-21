package com.mwafak.converters;

import android.content.Context;
import android.content.res.AssetManager;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.RandomAccessFile;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URL;
import java.util.HashMap;
import java.util.Map;

/* سيرفر صغير جوّه التطبيق على 127.0.0.1، بيقدّم صفحات المصحف من الـ assets،
   وبيحمّل التلاوة من everyayah.com مرة واحدة ويخزّنها على الجهاز عشان تشتغل
   بعد كده من غير إنترنت. */
public class LocalServer {

    private static final String AUDIO_HOST = "https://everyayah.com/data/";
    private static final Map<String, String> TYPES = new HashMap<String, String>();
    private static final Map<String, Object> LOCKS = new HashMap<String, Object>();

    static {
        TYPES.put("html", "text/html; charset=utf-8");
        TYPES.put("js", "application/javascript; charset=utf-8");
        TYPES.put("json", "application/json; charset=utf-8");
        TYPES.put("css", "text/css; charset=utf-8");
        TYPES.put("png", "image/png");
        TYPES.put("webp", "image/webp");
        TYPES.put("jpg", "image/jpeg");
        TYPES.put("svg", "image/svg+xml");
        TYPES.put("ico", "image/x-icon");
        TYPES.put("mp3", "audio/mpeg");
        TYPES.put("woff2", "font/woff2");
        TYPES.put("txt", "text/plain; charset=utf-8");
    }

    private final Context ctx;
    private final AssetManager assets;
    private ServerSocket socket;
    private volatile boolean running = true;
    private int port;

    public LocalServer(Context c) {
        ctx = c.getApplicationContext();
        assets = ctx.getAssets();
    }

    public void start() throws IOException {
        socket = new ServerSocket(0, 50, InetAddress.getByName("127.0.0.1"));
        port = socket.getLocalPort();
        Thread t = new Thread(new Runnable() {
            public void run() { loop(); }
        });
        t.setDaemon(true);
        t.start();
    }

    public int getPort() { return port; }

    public void stop() {
        running = false;
        try { if (socket != null) socket.close(); } catch (IOException ignored) { }
    }

    private void loop() {
        while (running) {
            try {
                final Socket s = socket.accept();
                Thread th = new Thread(new Runnable() {
                    public void run() {
                        try { handle(s); }
                        catch (Exception ignored) { }
                        finally { try { s.close(); } catch (IOException ignored) { } }
                    }
                });
                th.setDaemon(true);
                th.start();
            } catch (IOException e) {
                if (!running) return;
            }
        }
    }

    private void handle(Socket s) throws IOException {
        InputStream raw = s.getInputStream();
        StringBuilder head = new StringBuilder();
        int c;
        while ((c = raw.read()) != -1) {
            head.append((char) c);
            int n = head.length();
            if (n >= 4 && head.charAt(n - 4) == '\r' && head.charAt(n - 3) == '\n'
                    && head.charAt(n - 2) == '\r' && head.charAt(n - 1) == '\n') break;
            if (n > 16384) break;
        }
        String[] lines = head.toString().split("\r\n");
        if (lines.length == 0) return;
        String[] parts = lines[0].split(" ");
        if (parts.length < 2) return;
        String path = parts[1];
        String range = null;
        for (int i = 1; i < lines.length; i++) {
            if (lines[i].toLowerCase().startsWith("range:")) {
                range = lines[i].substring(6).trim();
            }
        }
        int q = path.indexOf('?');
        if (q >= 0) path = path.substring(0, q);
        if (path.equals("/")) path = "/index.html";
        if (path.endsWith("/")) path = path + "index.html";

        OutputStream out = s.getOutputStream();
        try {
            if (path.startsWith("/audio/")) serveAudio(out, path.substring(7), range);
            else serveAsset(out, path);
        } catch (Exception e) {
            send(out, 500, "text/plain; charset=utf-8", ("error: " + e).getBytes("UTF-8"), null);
        }
    }

    /* ---------- ملفات الواجهة من الـ assets ---------- */

    private void serveAsset(OutputStream out, String path) throws IOException {
        String name = path.startsWith("/") ? path.substring(1) : path;
        InputStream in = null;
        try {
            in = assets.open(name);
        } catch (IOException e) {
            /* أي مسار مش موجود جوّه التطبيق يرجع لصفحة المصحف */
            send(out, 302, "text/plain; charset=utf-8", new byte[0], "Location: /index.html\r\n");
            return;
        }
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        byte[] chunk = new byte[16384];
        int r;
        while ((r = in.read(chunk)) != -1) buf.write(chunk, 0, r);
        in.close();
        send(out, 200, typeOf(name), buf.toByteArray(), null);
    }

    /* ---------- التلاوة: من الجهاز، ولو مش موجودة تتحمّل مرة واحدة ---------- */

    private void serveAudio(OutputStream out, String rel, String range) throws IOException {
        if (rel.contains("..") || rel.startsWith("/")) {
            send(out, 400, "text/plain; charset=utf-8", "bad path".getBytes("UTF-8"), null);
            return;
        }
        File f = new File(ctx.getFilesDir(), "audio/" + rel);
        if (!f.exists() || f.length() == 0) {
            Object lock;
            synchronized (LOCKS) {
                lock = LOCKS.get(rel);
                if (lock == null) { lock = new Object(); LOCKS.put(rel, lock); }
            }
            synchronized (lock) {
                if (!f.exists() || f.length() == 0) {
                    boolean ok = download(AUDIO_HOST + rel, f);
                    if (!ok) {
                        send(out, 404, "text/plain; charset=utf-8", "audio not available".getBytes("UTF-8"), null);
                        return;
                    }
                }
            }
        }
        serveFile(out, f, range);
    }

    private boolean download(String url, File dest) {
        HttpURLConnection conn = null;
        try {
            File dir = dest.getParentFile();
            if (dir != null && !dir.exists()) dir.mkdirs();
            File tmp = new File(dest.getAbsolutePath() + ".part");
            URL u = new URL(url);
            conn = (HttpURLConnection) u.openConnection();
            conn.setConnectTimeout(15000);
            conn.setReadTimeout(30000);
            conn.setInstanceFollowRedirects(true);
            conn.setRequestProperty("User-Agent", "Adhkari/1.0");
            int code = conn.getResponseCode();
            if (code != 200) return false;
            InputStream in = new BufferedInputStream(conn.getInputStream());
            FileOutputStream fos = new FileOutputStream(tmp);
            byte[] buf = new byte[32768];
            int r;
            long total = 0;
            while ((r = in.read(buf)) != -1) { fos.write(buf, 0, r); total += r; }
            fos.close();
            in.close();
            if (total <= 0) { tmp.delete(); return false; }
            if (dest.exists()) dest.delete();
            return tmp.renameTo(dest);
        } catch (Exception e) {
            return false;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private void serveFile(OutputStream out, File f, String range) throws IOException {
        long len = f.length();
        long start = 0, end = len - 1;
        boolean partial = false;
        if (range != null && range.startsWith("bytes=")) {
            String spec = range.substring(6);
            int dash = spec.indexOf('-');
            if (dash > 0) {
                try {
                    start = Long.parseLong(spec.substring(0, dash).trim());
                    String tail = spec.substring(dash + 1).trim();
                    if (tail.length() > 0) end = Long.parseLong(tail);
                    if (end >= len) end = len - 1;
                    if (start <= end) partial = true;
                } catch (NumberFormatException ignored) { }
            }
        }
        long count = end - start + 1;
        StringBuilder h = new StringBuilder();
        h.append(partial ? "HTTP/1.1 206 Partial Content\r\n" : "HTTP/1.1 200 OK\r\n");
        h.append("Content-Type: ").append(typeOf(f.getName())).append("\r\n");
        h.append("Content-Length: ").append(count).append("\r\n");
        h.append("Accept-Ranges: bytes\r\n");
        if (partial) {
            h.append("Content-Range: bytes ").append(start).append("-").append(end)
                    .append("/").append(len).append("\r\n");
        }
        h.append("Cache-Control: no-store\r\n");
        h.append("Connection: close\r\n\r\n");
        out.write(h.toString().getBytes("UTF-8"));

        RandomAccessFile raf = new RandomAccessFile(f, "r");
        try {
            raf.seek(start);
            byte[] buf = new byte[32768];
            long left = count;
            while (left > 0) {
                int want = (int) Math.min(buf.length, left);
                int r = raf.read(buf, 0, want);
                if (r <= 0) break;
                out.write(buf, 0, r);
                left -= r;
            }
        } finally {
            raf.close();
        }
        out.flush();
    }

    private void send(OutputStream out, int code, String type, byte[] body, String extra) throws IOException {
        String head = "HTTP/1.1 " + code + (code == 200 ? " OK" : code == 302 ? " Found"
                : code == 404 ? " Not Found" : code == 400 ? " Bad Request" : " Error") + "\r\n"
                + "Content-Type: " + type + "\r\n"
                + "Content-Length: " + body.length + "\r\n"
                + (extra == null ? "" : extra)
                + "Cache-Control: no-store\r\nConnection: close\r\n\r\n";
        out.write(head.getBytes("UTF-8"));
        out.write(body);
        out.flush();
    }

    private String typeOf(String name) {
        int dot = name.lastIndexOf('.');
        String ext = dot >= 0 ? name.substring(dot + 1).toLowerCase() : "";
        String t = TYPES.get(ext);
        return t == null ? "application/octet-stream" : t;
    }
}
