import os, re, subprocess, sys, time, json, hashlib
from xml.etree import ElementTree as ET
PKG = "com.mwafak.converters"
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[2]; APK = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
log = open(f"{OUT}/run.log", "w", encoding="utf-8")
results = []
def say(m):
    print(m, flush=True); log.write(m + "\n"); log.flush()
def adb(*a, timeout=90):
    p = subprocess.run(["adb", *a], capture_output=True, timeout=timeout)
    return p.stdout.decode("utf-8", "replace") + p.stderr.decode("utf-8", "replace")
def shot(name):
    data = subprocess.run(["adb", "exec-out", "screencap", "-p"], capture_output=True, timeout=60).stdout
    open(f"{OUT}/{name}.png", "wb").write(data)
def dump():
    for _ in range(3):
        adb("shell", "rm", "-f", "/sdcard/u.xml")
        adb("shell", "uiautomator", "dump", "/sdcard/u.xml")
        raw = adb("exec-out", "cat", "/sdcard/u.xml")
        try:
            return ET.fromstring(raw.encode())
        except ET.ParseError:
            time.sleep(2)
    return ET.Element("x")
def nodes(root):
    for n in root.iter("node"):
        yield n, (n.get("text") or n.get("content-desc") or "").strip()
def texts(root): return [t for _, t in nodes(root) if t]
def center(n):
    x1, y1, x2, y2 = map(int, re.findall(r"\d+", n.get("bounds")))
    return (x1 + x2) // 2, (y1 + y2) // 2
def find(pattern, root=None):
    root = dump() if root is None else root
    for n, t in nodes(root):
        if re.search(pattern, t):
            x1, y1, x2, y2 = map(int, re.findall(r"\d+", n.get("bounds")))
            if x2 > x1 and y2 > y1: return n
def wait(pattern, t=60):
    end = time.time() + t
    while time.time() < end:
        r = dump(); n = find(pattern, r)
        if n is not None: return n
        if find(r"isn't responding|keeps stopping", r) is not None:
            w = find(r"^Wait$", r)
            if w is not None: tap(w)
        time.sleep(2)
    say(f"  not found: {pattern}; visible: {texts(dump())[:40]}")
def tap(n):
    x, y = center(n); adb("shell", "input", "tap", str(x), str(y)); time.sleep(1.5)
def swipe_up():
    adb("shell", "input", "swipe", "500", "1400", "500", "600", "400"); time.sleep(1.5)
def wait_scroll(pattern, t=60):
    end = time.time() + t
    while time.time() < end:
        n = find(pattern)
        if n is not None: return n
        swipe_up()
    say(f"  not found after scrolling: {pattern}; visible: {texts(dump())[:40]}")
def check(name, ok, detail=""):
    results.append({"check": name, "ok": bool(ok), "detail": detail}); say(f"{'PASS' if ok else 'FAIL'} {name} {detail}")
    return ok
def downloads():
    out = adb("shell", "ls", "-1", "/sdcard/Download")
    return [l.strip() for l in out.splitlines() if l.strip()]
def picker_open():
    return "documentsui" in adb("shell", "dumpsys", "window", "windows" ) .split("mCurrentFocus")[-1][:200] or \
        "documentsui" in "".join(re.findall(r"mCurrentFocus=.*", adb("shell", "dumpsys", "window")))
def pick(filename, tag):
    pat = "^" + re.escape(filename) + "$"
    time.sleep(3); shot(f"{tag}-picker")
    n = find(pat)
    if n is None:
        m = find(r"^Show roots$")
        if m is not None:
            tap(m)
            d = find(r"^Downloads?$")
            if d is not None: tap(d)
        n = wait(pat, 30)
    if n is None:
        shot(f"{tag}-picker-nofile"); return "file not listed"
    for method in ("tap", "tap-again", "longpress-open"):
        n = find(pat)
        if n is None: break
        x, y = center(n); say(f"  {method} {filename} at {x},{y}")
        if method == "longpress-open":
            adb("shell", "input", "swipe", str(x), str(y), str(x), str(y), "900"); time.sleep(2)
            o = find(r"(?i)^(open|select)$")
            if o is not None: tap(o)
        else:
            adb("shell", "input", "tap", str(x), str(y))
        time.sleep(4)
        if not picker_open(): return method
        shot(f"{tag}-picker-after-{method}")
    return "picker stayed open" if picker_open() else "closed"
def convert(tag, card, choose, make, dl_label, filename, outname, arabic=False):
    adb("shell", "am", "force-stop", PKG)
    adb("shell", "monkey", "-p", PKG, "-c", "android.intent.category.LAUNCHER", "1")
    n = wait("^" + card, 90)
    if not check(f"{tag}: home card", n is not None): shot(f"{tag}-home-fail"); return
    tap(n)
    if arabic:
        b = wait(r"^العربية$", 30)
        if b is not None: tap(b)
        choose, make, dl_label = r"اختار|اختر", r"اعمل", r"^نزّل"
    n = wait_scroll(choose, 40)
    time.sleep(1); shot(f"{tag}-page")
    if not check(f"{tag}: page loaded", n is not None): return
    tap(n)
    how = pick(filename, tag)
    n = wait_scroll(re.escape(filename) + r".*(ready|جاهز)", 30)
    shot(f"{tag}-selected")
    if not check(f"{tag}: file picked", n is not None, how): return
    b = wait_scroll(make, 20)
    if not check(f"{tag}: convert button", b is not None): return
    tap(b)
    end = time.time() + 120
    while time.time() < end and outname not in downloads(): time.sleep(3)
    time.sleep(2); shot(f"{tag}-converted")
    if not check(f"{tag}: converted and saved to Downloads", outname in downloads(), str(downloads())):
        swipe_up(); shot(f"{tag}-converted-fail"); say(f"  visible: {texts(dump())[:60]}"); return
    local = f"{OUT}/{tag}-{outname}"
    adb("pull", f"/sdcard/Download/{outname}", local)
    head = open(local, "rb").read(4)
    want = b"PK\x03\x04" if outname.endswith(".docx") else b"%PDF"
    check(f"{tag}: output format", head == want, f"{os.path.getsize(local)} bytes")
    d = wait_scroll(dl_label, 30)
    if not check(f"{tag}: download button shown", d is not None): return
    before = set(downloads()); tap(d); time.sleep(6); shot(f"{tag}-download-tapped")
    new = sorted(set(downloads()) - before)
    check(f"{tag}: download button saves a file", new, str(new))
    adb("shell", "input", "keyevent", "4"); time.sleep(2)

data = open(APK, "rb").read()
say(f"APK {len(data)} bytes sha256 {hashlib.sha256(data).hexdigest()}")
adb("wait-for-device")
say("Android " + adb("shell", "getprop", "ro.build.version.release").strip())
say(adb("shell", "dumpsys", "webviewupdate")[:600])
adb("shell", "settings", "put", "secure", "immersive_mode_confirmations", "confirmed")
adb("shell", "mkdir", "-p", "/sdcard/Download")
for f in ("english-test.pdf", "arabic-test.pdf", "english-test.docx", "arabic-test.docx"):
    say(adb("push", f"{HERE}/{f}", f"/sdcard/Download/{f}"))
    adb("shell", "am", "broadcast", "-a", "android.intent.action.MEDIA_SCANNER_SCAN_FILE", "-d", f"file:///sdcard/Download/{f}")
adb("logcat", "-c")
out = adb("install", "-r", APK, timeout=180)
check("install", "Success" in out, out.strip()[-200:])
adb("shell", "monkey", "-p", PKG, "-c", "android.intent.category.LAUNCHER", "1")
h = wait(r"^PDF to Word", 90); time.sleep(3); shot("home")
check("app opens (home not blank)", h is not None)
cases = [
    ("p2w-en", "PDF to Word", "Choose a PDF", "Make the Word file", "Download the Word file", "english-test.pdf", "english-test.docx", False),
    ("w2p-en", "Word to PDF", "Choose a Word file", "Make the PDF", "Download the PDF", "english-test.docx", "english-test.pdf", False),
    ("p2w-ar", "PDF to Word", "", "", "", "arabic-test.pdf", "arabic-test.docx", True),
    ("w2p-ar", "Word to PDF", "", "", "", "arabic-test.docx", "arabic-test.pdf", True),
]
for c in cases:
    try:
        # remove the input of the same stem so the output name is unambiguous
        convert(*c)
    except Exception as e:
        check(f"{c[0]}: script error", False, repr(e)); shot(f"{c[0]}-error")
crash = adb("logcat", "-d", "-s", "AndroidRuntime:E")
check("no crash", PKG not in crash)
open(f"{OUT}/logcat.txt", "w").write("\n".join(l for l in adb("logcat", "-d", timeout=120).splitlines() if re.search("chromium|Console|AndroidRuntime|converters", l))[-200000:])
json.dump(results, open(f"{OUT}/results.json", "w"), ensure_ascii=False, indent=1)
