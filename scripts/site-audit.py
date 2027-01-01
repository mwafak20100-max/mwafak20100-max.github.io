#!/usr/bin/env python3
"""Audit the live Tools Library site.

Runs against the deployed site (never the repo copy), so it catches what a
visitor would actually get. Hard failures exit 1; warnings are reported in the
summary and never fail the run.

Usage: python3 scripts/site-audit.py [--base https://tools-library.pages.dev] [--repo .]
"""
import argparse
import concurrent.futures
import hashlib
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

UA = "tools-library-site-audit/1.0 (+https://tools-library.pages.dev/)"
NOT_FOUND_TITLE = "الصفحة مش موجودة"
MAX_DOWNLOAD_BYTES = 60 * 1024 * 1024
HEX64 = re.compile(r"\b[0-9a-f]{64}\b")

hard = []      # (area, subject, reason)
warn = []      # (area, subject, reason)
counts = {}


def add_hard(area, subject, reason):
    hard.append((area, subject, reason))


def add_warn(area, subject, reason):
    warn.append((area, subject, reason))


def fetch(url, timeout=30, attempts=3):
    """GET with a cache-buster. Returns (status, body_bytes, final_url)."""
    sep = "&" if "?" in url else "?"
    bust = "%scb=%d" % (sep, int(time.time() * 1000) % 10_000_000)
    target = url + bust
    last = (0, b"", url)
    for i in range(attempts):
        req = urllib.request.Request(target, headers={
            "User-Agent": UA,
            "Cache-Control": "no-cache",
            "Pragma": "no-cache",
        })
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.status, r.read(), r.geturl()
        except urllib.error.HTTPError as e:
            if e.code == 308 and e.headers.get("Location"):
                target = urllib.parse.urljoin(url, e.headers["Location"])
                sep2 = "&" if "?" in target else "?"
                target = target + "%scb=%d" % (sep2, int(time.time() * 1000) % 10_000_000)
                req2 = urllib.request.Request(target, headers={"User-Agent": UA})
                try:
                    with urllib.request.urlopen(req2, timeout=timeout) as r2:
                        return r2.status, r2.read(), r2.geturl()
                except Exception:
                    pass
            body = b""
            try:
                body = e.read()
            except Exception:
                pass
            last = (e.code, body, url)
            if e.code in (429, 500, 502, 503, 504):
                time.sleep(3 * (i + 1))
                continue
            return last
        except Exception as e:  # noqa: BLE001 - network flake, retry
            last = (0, str(e).encode(), url)
            time.sleep(2 * (i + 1))
    return last


def text_of(body):
    try:
        return body.decode("utf-8", "replace")
    except Exception:
        return ""


def title_of(html):
    m = re.search(r"<title[^>]*>(.*?)</title>", html, re.S | re.I)
    return re.sub(r"\s+", " ", m.group(1)).strip() if m else ""


def is_not_found(html):
    return NOT_FOUND_TITLE in html and len(html) < 6000


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="https://tools-library.pages.dev")
    ap.add_argument("--repo", default=".")
    ap.add_argument("--workers", type=int, default=10)
    args = ap.parse_args()
    base = args.base.rstrip("/")
    host = urllib.parse.urlparse(base).netloc

    print("site audit against %s at %s" % (base, time.strftime("%Y-%m-%d %H:%M:%SZ", time.gmtime())))
    print("-" * 70)

    # ---------- 1. sitemap ----------
    status, body, _ = fetch(base + "/sitemap.xml", attempts=5)
    if status != 200:
        add_hard("sitemap", base + "/sitemap.xml", "HTTP %s" % status)
        report(args, base)
        return
    locs = re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", text_of(body))
    urls = []
    seen = set()
    for u in locs:
        if u not in seen:
            seen.add(u)
            urls.append(u)
    counts["sitemap urls"] = len(urls)
    print("sitemap: %d urls" % len(urls))

    pages = {}

    def check_page(u):
        st, bd, final = fetch(u)
        return u, st, bd, final

    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as ex:
        for u, st, bd, final in ex.map(check_page, urls):
            html = text_of(bd)
            pages[u] = html
            if final and final.split("?")[0].rstrip("/") != u.rstrip("/"):
                add_warn("sitemap", u, "redirects to %s" % final.split("?")[0])
            if st != 200:
                add_hard("sitemap", u, "HTTP %s" % st)
                continue
            if is_not_found(html):
                add_hard("sitemap", u, "200 but serves the not-found page")
                continue
            t = title_of(html)
            if not t:
                add_hard("sitemap", u, "no <title>")
            elif t.startswith(NOT_FOUND_TITLE):
                add_hard("sitemap", u, "title is the not-found title")

    by_title = {}
    for u, html in pages.items():
        t = title_of(html)
        if t:
            by_title.setdefault(t, []).append(u)
    for t, us in by_title.items():
        if len(us) > 1:
            add_hard("titles", " / ".join(us), "share the title %r" % t[:60])

    # ---------- 2. internal links on key pages ----------
    key_paths = ["/", "/all/", "/blog/", "/quran/", "/invoice/", "/invoicemate/",
                 "/audioshift/", "/squeezemate/", "/resizemate/", "/islamic/",
                 "/templates/", "/ar/codes/", "/contact/"]
    link_targets = set()
    for p in key_paths:
        u = base + p
        html = pages.get(u)
        if html is None:
            st, bd, _ = fetch(u)
            html = text_of(bd)
            if st != 200:
                add_hard("links", u, "key page HTTP %s" % st)
                continue
        for href in re.findall(r'href="([^"]+)"', html):
            if href.startswith(("mailto:", "tel:", "javascript:", "#", "data:")):
                continue
            full = urllib.parse.urljoin(u, href)
            pu = urllib.parse.urlparse(full)
            if pu.netloc != host:
                continue
            if re.search(r"\.(exe|zip|msi|apk|pdf|docx|png|jpe?g|webp|svg|ico|css|js|xml|txt|json)$", pu.path, re.I):
                continue
            link_targets.add(urllib.parse.urlunparse(pu._replace(fragment="", query="")))
    link_targets = sorted(link_targets)[:120]
    counts["internal links"] = len(link_targets)

    def check_link(u):
        st, bd, _ = fetch(u)
        return u, st, text_of(bd)

    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as ex:
        for u, st, html in ex.map(check_link, link_targets):
            if st != 200:
                add_hard("links", u, "HTTP %s" % st)
            elif is_not_found(html):
                add_hard("links", u, "200 but serves the not-found page")

    # ---------- 3. downloads: status, size and sha printed on the page ----------
    downloads = {}   # url -> list of page contexts around the link
    dl_pages = {}    # url -> set of pages that link it
    primary = set()  # the first download link on each page is the one users click
    for u, html in pages.items():
        first = True
        for m in re.finditer(r'href="([^"]+)"', html):
            href = m.group(1)
            full = urllib.parse.urljoin(u, href)
            pu = urllib.parse.urlparse(full)
            if re.search(r"\.(exe|zip|msi|apk)$", pu.path, re.I):
                ctx = html[m.start(): m.start() + 700]
                downloads.setdefault(full, []).append(ctx)
                dl_pages.setdefault(full, set()).add(u)
                if first:
                    primary.add(full)
                    first = False
    dl_list = sorted(downloads)[:40]
    counts["download files"] = len(dl_list)
    print("downloads: %d files" % len(dl_list))

    def check_download(url):
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                st = r.status
                data = b""
                while True:
                    chunk = r.read(1 << 20)
                    if not chunk:
                        break
                    data += chunk
                    if len(data) > MAX_DOWNLOAD_BYTES:
                        break
                return url, st, data
        except urllib.error.HTTPError as e:
            return url, e.code, b""
        except Exception as e:  # noqa: BLE001
            return url, 0, str(e).encode()

    no_hash = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        for url, st, data in ex.map(check_download, dl_list):
            if st != 200:
                add_hard("downloads", url, "HTTP %s" % st)
                continue
            if len(data) > MAX_DOWNLOAD_BYTES:
                add_warn("downloads", url, "larger than 60 MB, not hashed")
                continue
            digest = hashlib.sha256(data).hexdigest()
            size = len(data)
            ctxs = downloads[url]
            hexes = set()
            sizes = set()
            for ctx in ctxs:
                hexes.update(h.lower() for h in HEX64.findall(ctx))
                for num in re.findall(r"([\d][\d,]{3,})\s*(?:بايت|bytes)", ctx):
                    try:
                        sizes.add(int(num.replace(",", "")))
                    except ValueError:
                        pass
            if url not in primary:
                continue  # older-version or secondary links: reachability is enough
            if hexes:
                if digest not in hexes:
                    add_hard("downloads", url,
                             "printed sha256 does not match the served bytes (%s... served)"
                             % digest[:16])
            elif not any(HEX64.search(pages.get(p, "")) for p in dl_pages.get(url, ())):
                no_hash.append(url)
            if sizes and size not in sizes:
                closest = min(abs(s - size) for s in sizes)
                msg = ("printed size %s does not match the served %d bytes"
                       % (", ".join("{:,}".format(s) for s in sorted(sizes)[:2]), size))
                if closest > 1024:
                    add_hard("downloads", url, msg)
                else:
                    add_warn("downloads", url, msg + " (off by %d bytes)" % closest)

    if no_hash:
        add_warn("downloads", "%d files" % len(no_hash),
                 "no sha256 printed next to the download button, e.g. " + ", ".join(sorted(no_hash)[:3]))

    # ---------- 4. images referenced by pages ----------
    imgs = {}
    for u, html in pages.items():
        for src in re.findall(r'<img[^>]+src="([^"]+)"', html):
            if src.startswith("data:"):
                continue
            full = urllib.parse.urljoin(u, src)
            pu = urllib.parse.urlparse(full)
            if pu.netloc != host:
                continue
            imgs.setdefault(urllib.parse.urlunparse(pu._replace(query="", fragment="")), set()).add(u)
    img_list = sorted(imgs)[:250]
    counts["images"] = len(img_list)

    def check_img(url):
        st, bd, _ = fetch(url, attempts=2)
        return url, st, bd

    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as ex:
        for url, st, bd in ex.map(check_img, img_list):
            if st != 200:
                add_hard("images", url, "HTTP %s (linked from %s)"
                         % (st, ", ".join(sorted(imgs[url])[:2])))
            elif len(bd) < 200:
                add_hard("images", url, "only %d bytes" % len(bd))

    with_shot = [u for u, h in pages.items() if re.search(r"assets/img/tools/(shot|win)-", h)]
    counts["pages showing a product screenshot"] = len(with_shot)

    # ---------- 5. repo hygiene ----------
    repo = args.repo
    if os.path.isdir(os.path.join(repo, ".github")):
        allowed_root = {
            "404.html", "BingSiteAuth.xml", "README.md", "_headers", "_redirects",
            "_routes.json",
            "ads.txt", "ar.html", "books-manifest.json", "books-religious.json",
            "favicon.ico", "index.html", "indexnow_key.txt", "llms.txt",
            "manifest.json", "og-books.png", "privacy-ar.html", "privacy.html",
            "robots.txt", "sitemap.xml", "sitemap-books.xml", "sitemap-school.xml",
            "sitemap-sport.xml", "sw.js",
            # kept on purpose: workflow inputs, not leftovers
            "remove-trigger.txt", "research-trigger.txt", "patch-quran.sh",
            "shots-log.txt",
        }
        ok_patterns = [
            re.compile(r"^google[0-9a-f]+\.html$"),
            re.compile(r"^[0-9a-f]{8,32}\.html$"),   # Google Search Console verification files
            re.compile(r"^yandex_[0-9a-f]+\.html$"),
            re.compile(r"^seznam-wmt-[\w-]+\.txt$"),
            re.compile(r"^[0-9a-f]{32}\.txt$"),
        ]
        root_files = [n for n in os.listdir(repo)
                      if os.path.isfile(os.path.join(repo, n))]
        counts["root files"] = len(root_files)
        for n in sorted(root_files):
            if n in allowed_root or any(p.match(n) for p in ok_patterns):
                continue
            if re.search(r"\(\d+\)\.", n) or n.endswith((".bak", ".tmp", ".orig", ".swp")) or n.endswith(".yml"):
                add_hard("repo root", n, "leftover file that should not be in the root")
            else:
                add_warn("repo root", n, "not in the expected root file list")

        wf_dir = os.path.join(repo, ".github", "workflows")
        for name in sorted(os.listdir(wf_dir)):
            if not name.endswith((".yml", ".yaml")):
                continue
            try:
                t = open(os.path.join(wf_dir, name), encoding="utf-8", errors="replace").read()
            except OSError:
                continue
            scheduled = bool(re.search(r"^\s{2}schedule:", t, re.M))
            adds = " ".join(re.findall(r"git add ([^\n]+)", t))
            proof = re.search(r"(logs/|\.audit/|proof|shots-log)", adds)
            if scheduled and proof:
                add_hard("workflows", name, "scheduled workflow commits proof files (%s)" % proof.group(1))
            elif proof:
                add_warn("workflows", name, "commits proof files when it runs (%s)" % proof.group(1))

    report(args, base)


def report(args, base):
    print("-" * 70)
    for k in sorted(counts):
        print("%-32s %s" % (k, counts[k]))
    print("-" * 70)
    if hard:
        print("FAILURES (%d)" % len(hard))
        for area, subject, reason in hard:
            print("  [%s] %s -> %s" % (area, subject, reason))
    else:
        print("FAILURES (0)")
    if warn:
        print("WARNINGS (%d) - not failing the run" % len(warn))
        for area, subject, reason in warn:
            print("  [%s] %s -> %s" % (area, subject, reason))
    print("-" * 70)
    total = counts.get("sitemap urls", 0) + counts.get("internal links", 0) + \
        counts.get("download files", 0) + counts.get("images", 0) + counts.get("root files", 0)
    print("RESULT: %s - %d checks, %d failures, %d warnings"
          % ("FAIL" if hard else "PASS", total, len(hard), len(warn)))

    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a", encoding="utf-8") as f:
            f.write("## Site audit: %s\n\n" % ("FAIL" if hard else "PASS"))
            f.write("%d checks, %d failures, %d warnings against %s\n\n"
                    % (total, len(hard), len(warn), base))
            if hard:
                f.write("### Failures\n\n")
                for area, subject, reason in hard[:60]:
                    f.write("- **%s** `%s` - %s\n" % (area, subject, reason))
            if warn:
                f.write("### Warnings\n\n")
                for area, subject, reason in warn[:60]:
                    f.write("- %s `%s` - %s\n" % (area, subject, reason))
    sys.exit(1 if hard else 0)


if __name__ == "__main__":
    main()
