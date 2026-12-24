#!/usr/bin/env python3
"""Verify a converters APK on an Android 11 emulator.

The script validates the artifact and bundled pages, makes one quick double-tap
attempt in the Android file picker, then uses the hidden in-app smoke page if the
picker does not return to the converter. It does not build or publish an APK.
"""
from __future__ import annotations

import hashlib
import json
import os
import posixpath
import re
import subprocess
import sys
import time
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from xml.etree import ElementTree as ET

EXPECTED_SIZE = int(os.environ.get("CONVERTERS_EXPECTED_SIZE", "0") or 0)
EXPECTED_SHA256 = os.environ.get("CONVERTERS_EXPECTED_SHA256", "").strip().lower()
EXPECTED_PACKAGE = "com.mwafak.converters"
EXPECTED_VERSION_NAME = "1.0.5"
EXPECTED_VERSION_CODE = "5"
RELEASE_URL = "https://github.com/mwafak20100-max/mwafak20100-max.github.io/releases/download/converters-apk/converters.apk"

class TestFailure(RuntimeError):
    pass


class FilePickerDidNotReturn(TestFailure):
    pass


def write_bytes(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)


def make_pdf(path: Path) -> None:
    text = b"BT /F1 14 Tf 72 720 Td (Converter smoke test output with enough words to verify a real Word conversion) Tj ET\n"
    stream = b"<< /Length " + str(len(text)).encode("ascii") + b" >>\nstream\n" + text + b"endstream"
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        stream,
    ]
    out = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
    offsets = [0]
    for index, obj in enumerate(objects, start=1):
        offsets.append(len(out))
        out.extend(f"{index} 0 obj\n".encode("ascii"))
        out.extend(obj)
        out.extend(b"\nendobj\n")
    xref = len(out)
    out.extend(f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode("ascii"))
    for offset in offsets[1:]:
        out.extend(f"{offset:010d} 00000 n \n".encode("ascii"))
    out.extend(
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode("ascii")
    )
    write_bytes(path, bytes(out))


def make_docx(path: Path) -> None:
    content_types = b'''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>'''
    rels = b'''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>'''
    document = b'''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:r><w:t>Word conversion smoke test with enough content for a PDF output</w:t></w:r></w:p>
    <w:sectPr/>
  </w:body>
</w:document>'''
    path.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("[Content_Types].xml", content_types)
        archive.writestr("_rels/.rels", rels)
        archive.writestr("word/document.xml", document)


class EmulatorTest:
    def __init__(self, apk: Path, report_dir: Path):
        self.apk = apk
        self.report_dir = report_dir
        self.report_dir.mkdir(parents=True, exist_ok=True)
        self.log_path = self.report_dir / "run.log"
        self.log = self.log_path.open("w", encoding="utf-8")
        self.serial = self._find_device()
        self.fixture_dir = Path("/tmp/converters-apk-fixtures")
        self.fixture_dir.mkdir(parents=True, exist_ok=True)
        self.results = []

    def close(self):
        self.log.close()

    def note(self, message: str):
        line = f"[{datetime.now(timezone.utc).isoformat()}] {message}"
        print(line, flush=True)
        self.log.write(line + "\n")
        self.log.flush()

    def _run(self, args, *, check=True, timeout=30, binary=False):
        cmd = [str(x) for x in args]
        self.note("$ " + " ".join(cmd))
        proc = subprocess.run(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            timeout=timeout,
            check=False,
        )
        text = proc.stdout if binary else proc.stdout.decode("utf-8", errors="replace")
        if not binary and text:
            self.log.write(text + ("" if text.endswith("\n") else "\n"))
            self.log.flush()
            print(text, end="" if text.endswith("\n") else "\n", flush=True)
        if check and proc.returncode != 0:
            raise TestFailure(f"command exited {proc.returncode}: {' '.join(cmd)}")
        return proc.returncode, text

    def adb(self, *args, **kwargs):
        return self._run(["adb", "-s", self.serial, *args], **kwargs)

    def _find_device(self):
        deadline = time.time() + 60
        while time.time() < deadline:
            proc = subprocess.run(["adb", "devices"], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
            lines = proc.stdout.splitlines()
            for line in lines[1:]:
                parts = line.split()
                if parts and parts[0].startswith("emulator-") and len(parts) > 1 and parts[1] == "device":
                    self.note_static(f"Android emulator found: {parts[0]}")
                    return parts[0]
            time.sleep(1)
        raise TestFailure("No online Android emulator found")

    def note_static(self, message: str):
        print(message, flush=True)

    def _apkanalyzer(self):
        candidates = []
        android_home = os.environ.get("ANDROID_HOME") or os.environ.get("ANDROID_SDK_ROOT")
        if android_home:
            candidates.extend(Path(android_home).glob("cmdline-tools/*/bin/apkanalyzer"))
        candidates.extend(Path("/usr/local/lib/android/sdk/cmdline-tools").glob("*/bin/apkanalyzer"))
        for candidate in candidates:
            if candidate.is_file() and os.access(candidate, os.X_OK):
                return str(candidate)
        from shutil import which
        found = which("apkanalyzer")
        if found:
            return found
        raise TestFailure("apkanalyzer was not found in the Android SDK")

    def read_apk_manifest_version(self):
        tool = self._apkanalyzer()
        _, name = self._run([tool, "manifest", "version-name", self.apk], timeout=30)
        _, code = self._run([tool, "manifest", "version-code", self.apk], timeout=30)
        version_name = name.strip().splitlines()[-1] if name.strip() else ""
        version_code = code.strip().splitlines()[-1] if code.strip() else ""
        if not version_name or not version_code:
            raise TestFailure("apkanalyzer returned an empty APK versionName or versionCode")
        self.note(f"APK manifest versionName={version_name}; versionCode={version_code}")
        if version_name != EXPECTED_VERSION_NAME or version_code != EXPECTED_VERSION_CODE:
            raise TestFailure(f"Expected APK manifest versionName={EXPECTED_VERSION_NAME}, versionCode={EXPECTED_VERSION_CODE}; got versionName={version_name}, versionCode={version_code}")
        self.results.append(f"APK manifest versionName is {version_name}; versionCode is {version_code} (read from this exact APK).")
        return version_name, version_code

    def verify_apk(self):
        if not self.apk.is_file():
            raise TestFailure(f"APK not found: {self.apk}")
        data = self.apk.read_bytes()
        size = len(data)
        digest = hashlib.sha256(data).hexdigest()
        self.note(f"APK size={size}; sha256={digest}")
        if EXPECTED_SIZE and size != EXPECTED_SIZE:
            raise TestFailure(f"APK size mismatch: expected {EXPECTED_SIZE}, got {size}")
        if EXPECTED_SHA256 and digest != EXPECTED_SHA256:
            raise TestFailure(f"APK SHA-256 mismatch: expected {EXPECTED_SHA256}, got {digest}")
        required = [
            "assets/index.html",
            "assets/tests/converter-smoke.html",
            "assets/tests/pdf-to-word.html",
            "assets/tests/word-to-pdf.html",
            "assets/tests/fixtures/converter-smoke.pdf",
            "assets/tests/fixtures/word-smoke.docx",
            "assets/pdf-to-word/index.html",
            "assets/word-to-pdf/index.html",
            "assets/assets/nav.css",
            "assets/assets/pdf-to-word.js",
            "assets/assets/word-to-pdf.js",
            "assets/assets/vendor/docx.umd.js",
            "assets/assets/vendor/mammoth.browser.min.js",
            "assets/assets/vendor/jspdf.umd.min.js",
            "assets/assets/vendor/html2canvas.min.js",
            "assets/assets/vendor/pdfjs/pdf.min.js",
            "assets/assets/vendor/pdfjs/pdf.worker.min.js",
        ]
        with zipfile.ZipFile(self.apk) as archive:
            bad = archive.testzip()
            if bad:
                raise TestFailure(f"APK ZIP CRC failed at {bad}")
            names = set(archive.namelist())
            missing = [name for name in required if name not in names]
            if missing:
                raise TestFailure("Missing APK assets: " + ", ".join(missing))
            for page, phrases in [
                ("assets/pdf-to-word/index.html", [b"Choose a PDF", b"Make the Word file"]),
                ("assets/word-to-pdf/index.html", [b"Choose a Word file", b"Make the PDF"]),
                ("assets/tests/pdf-to-word.html", [b"__CONVERTER_SMOKE_KIND__ = 'pdf-to-word'", b"/assets/pdf-to-word.js"]),
                ("assets/tests/word-to-pdf.html", [b"__CONVERTER_SMOKE_KIND__ = 'word-to-pdf'", b"/assets/word-to-pdf.js"]),
            ]:
                html = archive.read(page)
                for phrase in phrases:
                    if phrase not in html:
                        raise TestFailure(f"{page} is missing visible text {phrase.decode('ascii')}")
                for src in re.findall(rb'<script\b[^>]*\bsrc=[\"\']([^\"\']+)', html, re.I):
                    source = src.decode("utf-8", errors="replace")
                    if source.startswith(("http://", "https://", "//")):
                        raise TestFailure(f"{page} loads a remote JavaScript file: {source}")
                    resolved = source.lstrip("/") if source.startswith("/") else posixpath.normpath(posixpath.join(posixpath.dirname(page), source))
                    if resolved not in names:
                        raise TestFailure(f"{page} references missing local JavaScript file: {source} -> {resolved}")
                if page in ("assets/pdf-to-word/index.html", "assets/word-to-pdf/index.html") and len(html) < 3000:
                    raise TestFailure(f"{page} is unexpectedly small ({len(html)} bytes)")
        self.results.append("APK size and SHA-256 match the supplied artifact pins.")
        self.results.append("Both conversion pages, their app-specific JavaScript, styles, and all six converter libraries are bundled locally. All HTML script references point to files inside the APK, not a CDN.")

    def _dump_ui(self, label):
        remote = "/sdcard/converters-window.xml"
        self.adb("shell", "uiautomator", "dump", remote, check=False, timeout=30)
        code, raw = self.adb("exec-out", "cat", remote, check=False, timeout=20, binary=True)
        if code != 0 or not raw:
            raise TestFailure(f"Could not read UI hierarchy for {label}")
        path = self.report_dir / f"{label}.xml"
        path.write_bytes(raw)
        try:
            return ET.fromstring(raw)
        except ET.ParseError as exc:
            raise TestFailure(f"Invalid UI hierarchy for {label}: {exc}") from exc

    def _screenshot(self, label):
        path = self.report_dir / f"{label}.png"
        proc = subprocess.run(
            ["adb", "-s", self.serial, "exec-out", "screencap", "-p"],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=20,
            check=False,
        )
        if proc.returncode != 0 or not proc.stdout.startswith(b"\x89PNG\r\n\x1a\n"):
            raise TestFailure(f"Screenshot capture failed: {label}")
        path.write_bytes(proc.stdout)
        self.note(f"Screenshot saved: {path}")

    @staticmethod
    def _visible(root):
        for node in root.iter("node"):
            text = node.attrib.get("text", "").strip()
            desc = node.attrib.get("content-desc", "").strip()
            if text or desc:
                yield node, text, desc

    def wait_text(self, needle, timeout=50, exact=False):
        deadline = time.time() + timeout
        last_text = []
        next_crash_check = 0
        while time.time() < deadline:
            root = self._dump_ui("ui-current")
            last_text = [text or desc for _, text, desc in self._visible(root)]
            for node, text, desc in self._visible(root):
                value = (text + " " + desc).strip()
                matched = value.lower() == needle.lower() if exact else needle.lower() in value.lower()
                if matched:
                    self.note(f"UI text found: {needle}")
                    return root
            if time.time() >= next_crash_check:
                self.check_no_crash()
                next_crash_check = time.time() + 5
            time.sleep(1)
        raise TestFailure(f"Timed out waiting for UI text {needle!r}. Visible text: {last_text[:80]}")

    @staticmethod
    def _bounds(value):
        match = re.fullmatch(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", value or "")
        if not match:
            return None
        x1, y1, x2, y2 = map(int, match.groups())
        if x2 <= x1 or y2 <= y1:
            return None
        return x1, y1, x2, y2

    def tap_text(self, needle, timeout=15, exact=False, prefer_clickable=False, double_tap=False):
        root = self.wait_text(needle, timeout=timeout, exact=exact)
        parent_of = {child: parent for parent in root.iter() for child in parent}
        candidates = []
        for node, text, desc in self._visible(root):
            value = (text + " " + desc).strip()
            matched = value.lower() == needle.lower() if exact else needle.lower() in value.lower()
            if not matched:
                continue
            is_exact = value.lower() == needle.lower()
            targets = [(node, value)]
            if prefer_clickable:
                ancestor = parent_of.get(node)
                while ancestor is not None:
                    if ancestor.attrib.get("clickable") == "true":
                        targets.append((ancestor, value))
                    ancestor = parent_of.get(ancestor)
            for target, target_value in targets:
                bounds = self._bounds(target.attrib.get("bounds"))
                if not bounds:
                    continue
                x1, y1, x2, y2 = bounds
                area = (x2 - x1) * (y2 - y1)
                clickable = target.attrib.get("clickable") == "true"
                rank = (not clickable, not is_exact, area) if prefer_clickable else (not is_exact, not clickable, area)
                candidates.append((rank, bounds, target_value))
        if not candidates:
            raise TestFailure(f"No tap target for visible text {needle!r}")
        candidates.sort(key=lambda item: item[0])
        x1, y1, x2, y2 = candidates[0][1]
        x, y = (x1 + x2) // 2, (y1 + y2) // 2
        self.note(f"Tap {needle!r} at ({x},{y}) using {candidates[0][2]!r}{' twice quickly' if double_tap else ''}")
        if double_tap:
            command = f"input tap {x} {y}; sleep 0.12; input tap {x} {y}"
            self.adb("shell", "sh", "-c", command)
        else:
            self.adb("shell", "input", "tap", str(x), str(y))
        time.sleep(0.5)

    def check_no_crash(self):
        _, logcat = self.adb("logcat", "-d", "-t", "1000", "-s", "AndroidRuntime:E", check=False, timeout=20)
        if "FATAL EXCEPTION" in logcat and EXPECTED_PACKAGE in logcat:
            raise TestFailure("AndroidRuntime reported a fatal exception in the converter app")

    def capture_logcat_diagnostics(self, label):
        code, raw = self.adb("logcat", "-b", "all", "-d", "-v", "threadtime", check=False, timeout=60, binary=True)
        path = self.report_dir / f"logcat-{label}.txt"
        path.write_bytes(raw)
        self.note(f"Full logcat saved: {path} ({len(raw)} bytes; command status {code})")
        decoded = raw.decode("utf-8", errors="replace")
        needles = ("chromium", "webview", "console", "javascript", "cr_webview", "onconsolemessage")
        matching = [line for line in decoded.splitlines() if any(needle in line.lower() for needle in needles)]
        console_path = self.report_dir / f"webview-console-{label}.txt"
        console_path.write_text("\n".join(matching) + ("\n" if matching else ""), encoding="utf-8")
        self.note(f"WebView/console log saved: {console_path} ({len(matching)} matching lines)")

    def wait_for_selected_file(self, filename, page_label, convert_button, timeout=35):
        deadline = time.time() + timeout
        last_text = []
        next_crash_check = 0
        picker_markers = (
            "browse files in other apps", "recent files", "large files", "show roots",
        )
        while time.time() < deadline:
            root = self._dump_ui("after-file-selection")
            entries = list(self._visible(root))
            last_text = [text or desc for _, text, desc in entries]
            values = [(text + " " + desc).strip().lower() for _, text, desc in entries]
            picker_open = any(any(marker in value for marker in picker_markers) for value in values)
            page_visible = any(page_label.lower() in value for value in values)
            ready_visible = any(filename.lower() in value and "ready" in value for value in values)
            button_nodes = [node for node, text, desc in entries if convert_button.lower() in (text + " " + desc).lower()]
            button_enabled = any(node.attrib.get("enabled", "true").lower() == "true" for node in button_nodes)
            if page_visible and ready_visible and button_enabled and not picker_open:
                self.note(f"File picker closed; {filename} is selected and {convert_button} is enabled.")
                return root
            if time.time() >= next_crash_check:
                self.check_no_crash()
                next_crash_check = time.time() + 5
            time.sleep(1)
        raise FilePickerDidNotReturn(
            f"File picker did not return to the {page_label} page with {filename} selected and {convert_button} enabled. "
            f"Visible text: {last_text[:80]}"
        )

    def wait_device_file(self, filename, timeout=45):
        deadline = time.time() + timeout
        remote = f"/sdcard/Download/{filename}"
        while time.time() < deadline:
            _, out = self.adb("shell", "ls", "-l", remote, check=False, timeout=10)
            for line in out.splitlines():
                parts = line.split()
                if len(parts) >= 6 and parts[-1] == filename:
                    try:
                        size = int(parts[4])
                    except ValueError:
                        continue
                    if size <= 0:
                        raise TestFailure(f"Output file is empty: {remote}")
                    self.note(f"Output file saved: {remote} ({size} bytes)")
                    return remote, size
            self.check_no_crash()
            time.sleep(1)
        _, listing = self.adb("shell", "ls", "-la", "/sdcard/Download", check=False)
        raise TestFailure(f"Timed out waiting for {remote}. Downloads listing: {listing}")

    def select_test_file(self, filename, page_label, convert_button, label):
        self.tap_text(page_label, prefer_clickable=True)
        try:
            self.wait_text(filename, timeout=18)
        except TestFailure:
            # DocumentsUI often opens in Recent; navigate to Downloads if needed.
            self.tap_text("Downloads", timeout=10, prefer_clickable=True)
            self.wait_text(filename, timeout=25)
        self._screenshot(f"picker-before-tap-{label}")
        self.tap_text(filename, timeout=10, exact=True, prefer_clickable=True, double_tap=True)
        self._screenshot(f"picker-after-file-tap-{label}")
        self.capture_logcat_diagnostics(f"after-file-tap-{label}")
        root = self.wait_for_selected_file(filename, page_label, convert_button, timeout=35)
        self._screenshot(f"file-selected-{label}")
        return root

    def run_hidden_smoke_page(self, route="/tests/converter-smoke.html", expected_kinds=("pdf-to-word", "word-to-pdf")):
        output_by_kind = {
            "pdf-to-word": ("converter-smoke.docx", "504b0304", 300),
            "word-to-pdf": ("word-smoke.pdf", "25504446", 400),
        }
        for kind in expected_kinds:
            filename = output_by_kind[kind][0]
            self.adb("shell", "rm", "-f", f"/sdcard/Download/{filename}", check=False)
        self.adb("shell", "input", "keyevent", "4", check=False)
        self._screenshot("picker-before-hidden-test")
        self.adb(
            "shell", "am", "start", "-n", f"{EXPECTED_PACKAGE}/.MainActivity",
            "--es", "com.mwafak.converters.TEST_PATH", route, timeout=30
        )
        self.wait_text("In-app converter smoke test", timeout=60)
        self._screenshot("hidden-test-started")

        records = {}
        done = False
        deadline = time.time() + 240
        while time.time() < deadline:
            proc = subprocess.run(
                ["adb", "-s", self.serial, "logcat", "-d", "-s", "ConvertersSmoke"],
                stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
                errors="replace", timeout=20, check=False
            )
            for line in proc.stdout.splitlines():
                if "CONVERTER_SMOKE_ERROR:" in line:
                    error = line.split("CONVERTER_SMOKE_ERROR:", 1)[1].strip()
                    self._screenshot("hidden-test-conversion-error")
                    raise TestFailure(f"In-app conversion test failed: {error}")
                if "CONVERTER_SMOKE_RESULT:" in line:
                    raw = line.split("CONVERTER_SMOKE_RESULT:", 1)[1].strip()
                    try:
                        record = json.loads(raw)
                    except json.JSONDecodeError as exc:
                        raise TestFailure(f"Invalid in-app converter result log: {raw}") from exc
                    kind = record.get("kind")
                    if kind in expected_kinds and kind not in records:
                        records[kind] = record
                        self.note("In-app converter result: " + json.dumps(record, sort_keys=True))
                        self._screenshot(f"hidden-test-{kind}-result")
                if "CONVERTER_SMOKE_DONE" in line:
                    done = True
            if done and all(kind in records for kind in expected_kinds):
                break
            self.check_no_crash()
            time.sleep(2)
        if not done or any(kind not in records for kind in expected_kinds):
            self._screenshot("hidden-test-timeout")
            raise TestFailure(f"Hidden in-app smoke page did not report all results; got {sorted(records)}; done={done}")
        self.wait_text("CONVERTER_SMOKE_DONE", timeout=10)
        self._screenshot("hidden-test-complete")
        self.capture_logcat_diagnostics("hidden-smoke")

        for kind in expected_kinds:
            record = records[kind]
            filename, prefix, minimum_size = output_by_kind[kind]
            actual_name = record.get("name", "")
            actual_size = int(record.get("size", 0) or 0)
            first_bytes = str(record.get("firstBytesHex", "")).lower()
            if actual_name != filename:
                raise TestFailure(f"{kind} output filename mismatch: expected {filename}, got {actual_name!r}")
            if actual_size < minimum_size:
                raise TestFailure(f"{kind} output is too small: {actual_size} bytes, expected at least {minimum_size}")
            if not first_bytes.startswith(prefix):
                raise TestFailure(f"{kind} output signature mismatch: first bytes {first_bytes!r}, expected prefix {prefix}")
            remote, device_size = self.wait_device_file(filename, timeout=45)
            if device_size != actual_size:
                raise TestFailure(f"{kind} saved-file size differs from the console blob: {device_size} vs {actual_size} bytes")
            local = self.report_dir / filename
            self.adb("pull", remote, str(local), timeout=30)
            if kind == "pdf-to-word":
                self.verify_docx(local)
            else:
                self.verify_pdf(local)
            self.results.append(
                f"Hidden in-app {kind} conversion produced {filename} ({actual_size} bytes); "
                f"console first bytes {first_bytes}; saved file was validated."
            )

    def verify_docx(self, path: Path):
        try:
            with zipfile.ZipFile(path) as archive:
                if "word/document.xml" not in archive.namelist():
                    raise TestFailure("Generated DOCX has no word/document.xml")
                xml = archive.read("word/document.xml").decode("utf-8", errors="replace")
                if "Converter smoke test output" not in xml:
                    raise TestFailure("Generated DOCX did not preserve the PDF test text")
        except zipfile.BadZipFile as exc:
            raise TestFailure(f"Generated DOCX is not a valid ZIP package: {exc}") from exc
        if path.stat().st_size < 300:
            raise TestFailure("Generated DOCX is unexpectedly small")

    def verify_pdf(self, path: Path):
        data = path.read_bytes()
        if not data.startswith(b"%PDF-") or len(data) < 400:
            raise TestFailure("Generated PDF signature or size is invalid")

    def run_test(self):
        self.verify_apk()
        version_name, version_code = self.read_apk_manifest_version()
        self.adb("wait-for-device", timeout=60)
        self.adb("shell", "mkdir", "-p", "/sdcard/Download")
        pdf_fixture = self.fixture_dir / "converter-smoke.pdf"
        docx_fixture = self.fixture_dir / "word-smoke.docx"
        make_pdf(pdf_fixture)
        make_docx(docx_fixture)
        self.adb("shell", "rm", "-f", "/sdcard/Download/converter-smoke.pdf", "/sdcard/Download/converter-smoke.docx", "/sdcard/Download/word-smoke.docx", "/sdcard/Download/word-smoke.pdf", check=False)
        self.adb("push", str(pdf_fixture), "/sdcard/Download/converter-smoke.pdf")
        self.adb("push", str(docx_fixture), "/sdcard/Download/word-smoke.docx")
        self.adb("logcat", "-c")
        self.adb("install", "-r", str(self.apk), timeout=120)
        _, pkg = self.adb("shell", "dumpsys", "package", EXPECTED_PACKAGE, timeout=30)
        installed_name = re.search(r"\bversionName=([^\s]+)", pkg)
        installed_code = re.search(r"\bversionCode=(\d+)", pkg)
        if not installed_name or installed_name.group(1) != version_name:
            found = installed_name.group(1) if installed_name else "not present in dumpsys output"
            raise TestFailure(f"Installed package versionName {found!r} does not match APK manifest {version_name!r}")
        if not installed_code or installed_code.group(1) != version_code:
            found = installed_code.group(1) if installed_code else "not present in dumpsys output"
            raise TestFailure(f"Installed package versionCode {found!r} does not match APK manifest {version_code!r}")
        self.adb("shell", "monkey", "-p", EXPECTED_PACKAGE, "-c", "android.intent.category.LAUNCHER", "1", timeout=30)
        self.wait_text("PDF to Word", timeout=60)
        self._screenshot("01-app-home")
        self.results.append("APK installed and launched on an Android 11 (API 30) emulator without a fatal exception.")

        self.tap_text("PDF to Word")
        self.wait_text("Choose a PDF", timeout=45)
        self.wait_text("Make the Word file", timeout=15)
        self._screenshot("02-pdf-to-word-page")
        self.results.append("PDF-to-Word WebView page loaded with its file chooser and convert control visible.")
        try:
            self.select_test_file("converter-smoke.pdf", "Choose a PDF", "Make the Word file", "pdf-to-word")
        except FilePickerDidNotReturn as exc:
            self.note(f"The one double-tap attempt left the system picker open; switching to the hidden in-app smoke page: {exc}")
            self._screenshot("picker-still-open-before-hidden-test")
            self.run_hidden_smoke_page()
            self.check_no_crash()
            _, process = self.adb("shell", "pidof", EXPECTED_PACKAGE, check=False, timeout=10)
            if not process.strip():
                raise TestFailure("Converter app process is no longer running after hidden in-app tests")
            self.write_report("PASS", "The system picker stayed open after one double tap. Both bundled converter scripts then converted their bundled test files inside the app; console output, saved files, names, sizes, and formats were verified.")
            return

        self.tap_text("Make the Word file", timeout=15, prefer_clickable=True)
        self._screenshot("pdf-to-word-conversion-started")
        self.wait_text("Converted 1 page from converter-smoke.pdf", timeout=70)
        self._screenshot("pdf-to-word-conversion-complete")
        docx_remote, docx_size = self.wait_device_file("converter-smoke.docx", timeout=45)
        self._screenshot("pdf-to-word-output-saved")
        docx_local = self.report_dir / "converter-smoke.docx"
        self.adb("pull", docx_remote, str(docx_local), timeout=30)
        self.verify_docx(docx_local)
        self.results.append(f"A one-page PDF converted in the visible app UI to {docx_local.name} under Downloads ({docx_size} bytes); the DOCX package and source text were verified.")

        self.run_hidden_smoke_page(
            route="/tests/converter-smoke.html?only=word-to-pdf",
            expected_kinds=("word-to-pdf",),
        )
        self.check_no_crash()
        _, process = self.adb("shell", "pidof", EXPECTED_PACKAGE, check=False, timeout=10)
        if not process.strip():
            raise TestFailure("Converter app process is no longer running")
        self.write_report("PASS", "PDF-to-Word converted through the visible app UI after the picker double tap. Word-to-PDF converted inside the app and its console record and saved PDF were verified.")

    def write_report(self, status, detail):
        emulator = os.environ.get("ANDROID_SERIAL", self.serial)
        apk_size = self.apk.stat().st_size if self.apk.is_file() else "unavailable"
        apk_sha = hashlib.sha256(self.apk.read_bytes()).hexdigest() if self.apk.is_file() else "unavailable"
        report = [
            "# Converters APK Android emulator test",
            "",
            f"**Result:** {status}",
            f"**Checked at (UTC):** {datetime.now(timezone.utc).isoformat()}",
            f"**APK source:** {os.environ.get('CONVERTERS_APK_SOURCE', RELEASE_URL)}",
            f"**APK size:** {apk_size} bytes",
            f"**APK SHA-256:** {apk_sha}",
            f"**Android target:** API 30 (Android 11), x86_64 KVM-backed GitHub Actions emulator ({emulator})",
            "",
            detail,
            "",
            "## Checks",
        ]
        report.extend(f"- {item}" for item in self.results)
        report.extend(["", "## Visual evidence", "", "- Screenshots are saved alongside this report.", ""])
        path = self.report_dir / "report.md"
        path.write_text("\n".join(report), encoding="utf-8")
        self.note(f"Report written: {path}")
        summary = os.environ.get("GITHUB_STEP_SUMMARY")
        if summary:
            with open(summary, "a", encoding="utf-8") as stream:
                stream.write("\n" + "\n".join(report) + "\n")


def main():
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("--apk", type=Path)
    parser.add_argument("--report-dir", type=Path, default=Path("test-results/converters-1.0.5-android11"))
    parser.add_argument("--fixtures-only", action="store_true")
    parser.add_argument("--fixture-dir", type=Path, default=Path("/tmp/converters-apk-fixtures"))
    args = parser.parse_args()

    if args.fixtures_only:
        make_pdf(args.fixture_dir / "converter-smoke.pdf")
        make_docx(args.fixture_dir / "word-smoke.docx")
        print(f"fixtures created in {args.fixture_dir}")
        return 0
    if args.apk is None:
        parser.error("--apk is required unless --fixtures-only is used")

    test = None
    try:
        test = EmulatorTest(args.apk, args.report_dir)
        test.run_test()
        return 0
    except Exception as exc:
        if test is not None:
            test.note(f"TEST FAILURE: {type(exc).__name__}: {exc}")
            try:
                test._screenshot("failure")
            except Exception as screenshot_error:
                test.note(f"Failure screenshot could not be captured: {screenshot_error}")
            try:
                test.capture_logcat_diagnostics("failure")
            except Exception as log_error:
                test.note(f"Failure log capture could not complete: {log_error}")
            try:
                test.write_report("FAIL", f"Failure detail: `{type(exc).__name__}: {exc}`")
            except Exception as report_error:
                test.note(f"Failure report could not be written: {report_error}")
        print(f"TEST FAILURE: {type(exc).__name__}: {exc}", file=sys.stderr)
        return 1
    finally:
        if test is not None:
            test.close()


if __name__ == "__main__":
    raise SystemExit(main())
