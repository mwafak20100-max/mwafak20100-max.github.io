#!/usr/bin/env python3
"""Verify the published converters APK on an Android 11 emulator.

The script checks the exact release asset, bundled pages/libraries, install and
launch, both WebView pages, PDF -> DOCX output, and DOCX -> PDF output. It does
not build or publish an APK.
"""
from __future__ import annotations

import hashlib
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

EXPECTED_SIZE = 1_034_796
EXPECTED_SHA256 = "7aa8cae0092e9a6a0092fa941074bae2f264d5bfc9b1ebb48020948edb6a5743"
EXPECTED_PACKAGE = "com.mwafak.converters"
EXPECTED_VERSION_NAME = "1.0.4"
EXPECTED_VERSION_CODE = "4"
RELEASE_URL = "https://github.com/mwafak20100-max/mwafak20100-max.github.io/releases/download/converters-apk/converters.apk"

class TestFailure(RuntimeError):
    pass


def write_bytes(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)


def make_pdf(path: Path) -> None:
    text = b"BT /F1 14 Tf 72 720 Td (Converter smoke test) Tj ET\n"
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
    <w:p><w:r><w:t>Word smoke test</w:t></w:r></w:p>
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
        if size != EXPECTED_SIZE:
            raise TestFailure(f"APK size mismatch: expected {EXPECTED_SIZE}, got {size}")
        if digest != EXPECTED_SHA256:
            raise TestFailure(f"APK SHA-256 mismatch: expected {EXPECTED_SHA256}, got {digest}")
        required = [
            "assets/index.html",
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
                if len(html) < 3000:
                    raise TestFailure(f"{page} is unexpectedly small ({len(html)} bytes)")
        self.results.append("APK file size and SHA-256 match the live release asset.")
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

    def tap_text(self, needle, timeout=15, exact=False, prefer_clickable=False):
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
                if prefer_clickable:
                    rank = (not clickable, not is_exact, area)
                else:
                    rank = (not is_exact, not clickable, area)
                candidates.append((rank, bounds, target_value))
        if not candidates:
            raise TestFailure(f"No tap target for visible text {needle!r}")
        candidates.sort(key=lambda item: item[0])
        x1, y1, x2, y2 = candidates[0][1]
        x, y = (x1 + x2) // 2, (y1 + y2) // 2
        self.note(f"Tap {needle!r} at ({x},{y}) using {candidates[0][2]!r}")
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
        raise TestFailure(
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
        self.tap_text(filename, timeout=10, exact=True, prefer_clickable=True)
        self._screenshot(f"picker-after-file-tap-{label}")
        self.capture_logcat_diagnostics(f"after-file-tap-{label}")
        root = self.wait_for_selected_file(filename, page_label, convert_button, timeout=35)
        self._screenshot(f"file-selected-{label}")
        return root

    def verify_docx(self, path: Path):
        try:
            with zipfile.ZipFile(path) as archive:
                if "word/document.xml" not in archive.namelist():
                    raise TestFailure("Generated DOCX has no word/document.xml")
                xml = archive.read("word/document.xml").decode("utf-8", errors="replace")
                if "Converter smoke test" not in xml:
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
        root = self.wait_text("PDF to Word", timeout=60)
        self._screenshot("01-app-home")
        self.results.append("APK installed and launched on an Android 11 (API 30) emulator without a fatal exception.")

        self.tap_text("PDF to Word")
        self.wait_text("Choose a PDF", timeout=45)
        self.wait_text("Make the Word file", timeout=15)
        self._screenshot("02-pdf-to-word-page")
        self.results.append("PDF-to-Word WebView page loaded with its file chooser and convert control visible.")
        self.select_test_file("converter-smoke.pdf", "Choose a PDF", "Make the Word file", "pdf-to-word")
        self.tap_text("Make the Word file", timeout=15, prefer_clickable=True)
        self._screenshot("pdf-to-word-conversion-started")
        self.wait_text("Converted 1 page from converter-smoke.pdf", timeout=70)
        self._screenshot("pdf-to-word-conversion-complete")
        docx_remote, docx_size = self.wait_device_file("converter-smoke.docx", timeout=45)
        self._screenshot("pdf-to-word-output-saved")
        docx_local = self.report_dir / "converter-smoke.docx"
        self.adb("pull", docx_remote, str(docx_local), timeout=30)
        self.verify_docx(docx_local)
        self.results.append(f"A one-page PDF converted to a valid DOCX, saved as {docx_local.name} under Downloads ({docx_size} bytes), with the source text preserved.")

        self.adb("shell", "input", "keyevent", "4")
        self.wait_text("PDF to Word", timeout=35)
        self.tap_text("Word to PDF")
        self.wait_text("Choose a Word file", timeout=45)
        self.wait_text("Make the PDF", timeout=15)
        self._screenshot("04-word-to-pdf-page")
        self.results.append("Word-to-PDF WebView page loaded with its file chooser and convert control visible.")
        self.select_test_file("word-smoke.docx", "Choose a Word file", "Make the PDF", "word-to-pdf")
        self.tap_text("Make the PDF", timeout=15, prefer_clickable=True)
        self._screenshot("word-to-pdf-conversion-started")
        self.wait_text("Made from word-smoke.docx", timeout=70)
        self._screenshot("word-to-pdf-conversion-complete")
        pdf_remote, pdf_size = self.wait_device_file("word-smoke.pdf", timeout=45)
        self._screenshot("word-to-pdf-output-saved")
        pdf_local = self.report_dir / "word-smoke.pdf"
        self.adb("pull", pdf_remote, str(pdf_local), timeout=30)
        self.verify_pdf(pdf_local)
        self.results.append(f"A one-page DOCX converted to a valid PDF, saved as {pdf_local.name} under Downloads ({pdf_size} bytes).")
        self.check_no_crash()
        _, process = self.adb("shell", "pidof", EXPECTED_PACKAGE, check=False, timeout=10)
        if not process.strip():
            raise TestFailure("Converter app process is no longer running")
        self.write_report("PASS", "Both conversions completed and the generated files were verified.")

    def write_report(self, status, detail):
        emulator = os.environ.get("ANDROID_SERIAL", self.serial)
        apk_size = self.apk.stat().st_size if self.apk.is_file() else "unavailable"
        apk_sha = hashlib.sha256(self.apk.read_bytes()).hexdigest() if self.apk.is_file() else "unavailable"
        report = [
            "# Converters APK Android emulator test",
            "",
            f"**Result:** {status}",
            f"**Checked at (UTC):** {datetime.now(timezone.utc).isoformat()}",
            f"**APK source:** {RELEASE_URL}",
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
    parser.add_argument("--report-dir", type=Path, default=Path("test-results/converters-1.0.4-android11"))
    parser.add_argument("--fixtures-only", action="store_true")
    args = parser.parse_args()

    if args.fixtures_only:
        make_pdf(Path("/tmp/converter-smoke.pdf"))
        make_docx(Path("/tmp/word-smoke.docx"))
        print("fixtures created")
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
            test.write_report("FAIL", f"Failure detail: `{type(exc).__name__}: {exc}`")
        print(f"TEST FAILURE: {type(exc).__name__}: {exc}", file=sys.stderr)
        return 1
    finally:
        if test is not None:
            test.close()


if __name__ == "__main__":
    raise SystemExit(main())
