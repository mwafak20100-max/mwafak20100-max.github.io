#!/usr/bin/env python3
"""Prepare the assets of the PDF/Word Android app.

The two converter pages are the ones from the site, unchanged except for the
site navigation, which points at pages the app does not carry. The home page is
written here because it only exists inside the app.
"""

import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
APP = ROOT / "android-converters" / "assets"

HOME = """<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PDF and Word</title>
<style>
  body{margin:0;background:#f6f7fb;color:#1f2328;
       font:16px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
  .wrap{max-width:880px;margin:0 auto;padding:20px}
  header{display:flex;align-items:center;gap:12px;padding:18px 0 6px}
  header img{width:40px;height:40px;border-radius:9px}
  .brand{font-size:22px;font-weight:650}
  .card{display:block;background:#fff;border:1px solid #e5e7eb;border-radius:14px;
        padding:20px;margin:14px 0;text-decoration:none;color:inherit}
  .card h2{margin:0 0 6px;font-size:19px}
  .card p{margin:0;color:#6b7280}
  footer{color:#6b7280;font-size:14px;padding:22px 0 30px}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <img src="/assets/img/icon-64.png" alt="">
    <span class="brand">PDF &#8596; Word</span>
  </header>
  <a class="card" href="/pdf-to-word/">
    <h2>PDF to Word</h2>
    <p>Turn a text PDF into an editable .docx: paragraphs, headings and page breaks kept.</p>
  </a>
  <a class="card" href="/word-to-pdf/">
    <h2>Word to PDF</h2>
    <p>Turn a .docx into a PDF: headings, paragraphs, lists, tables and pictures.</p>
  </a>
  <footer>Everything happens on your phone. No upload, no account.</footer>
</div>
</body>
</html>
"""


# Old Android WebViews (Android 9 and before) lack Blob.arrayBuffer, which both
# converters use to read the chosen file.
POLYFILL = """<script>
if(!Blob.prototype.arrayBuffer){Blob.prototype.arrayBuffer=function(){var b=this;
return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result)};
r.onerror=function(){no(r.error)};r.readAsArrayBuffer(b)})}}
if(typeof globalThis==="undefined")self.globalThis=self;
if(!Object.fromEntries)Object.fromEntries=function(e){var o={};Array.prototype.forEach.call(e,function(p){o[p[0]]=p[1]});return o};
if(!Object.hasOwn)Object.hasOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};
if(!Promise.allSettled)Promise.allSettled=function(a){return Promise.all(Array.prototype.map.call(a,function(p){
return Promise.resolve(p).then(function(v){return{status:"fulfilled",value:v}},function(e){return{status:"rejected",reason:e}})}))};
if(!String.prototype.matchAll)String.prototype.matchAll=function(re){var s=String(this),g=re.global?re:new RegExp(re.source,(re.flags||"")+"g"),m,out=[];
while((m=g.exec(s))){out.push(m);if(m[0]==="")g.lastIndex++}return out};
</script>"""


def main():
    for name in ("pdf-to-word", "word-to-pdf"):
        for page in (APP / name / "index.html", APP / name / "ar.html"):
            if not page.exists():
                continue
            html = page.read_text(encoding="utf-8")
            html = re.sub(r'<div class="sitebar">.*?</div>\s*', "", html, count=1, flags=re.S)
            html = re.sub(r'<p class="crumbs">.*?</p>\s*', "", html, count=1, flags=re.S)
            # The pages offer this very app for download; inside the app that is noise.
            html = re.sub(r'<div class="cta">\s*<a class="btn" href="[^"]*converters\.apk">.*?</div>\s*'
                          r'(<p class="meta">SHA-256.*?</p>\s*)?', "", html, flags=re.S)
            html = html.replace("<head>", "<head>\n" + POLYFILL, 1)
            page.write_text(html, encoding="utf-8")
    (APP / "index.html").write_text(HOME, encoding="utf-8")
    print("assets ready:", len(list(APP.rglob("*"))))


if __name__ == "__main__":
    main()
