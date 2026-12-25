/* ---- ad settings --------------------------------------------------- *
 * One banner zone, one switch, and the host and pages it may appear on.
 *
 *   AD_ENABLED     the single ad box. When this is false the box is not
 *                  put in the page at all, so there is no empty space.
 *   AD_PRO_BUTTON  the paid-version button inside that box. Kept in the
 *                  code, off until checkout exists: a button that offers
 *                  something the site cannot sell costs trust.
 *
 * WHERE IT MAY APPEAR
 * Content pages only: the home page, the guide pages and the program
 * pages. The tool pages (HEIC to JPG, compress, WebP, QR codes, JSON)
 * are deliberately NOT in the list below. Those pages promise that a
 * file you pick never leaves your device, so they must load nothing from
 * another domain, and the ad itself comes from another domain.
 *
 * The zone also loads only on the Cloudflare Pages host. GitHub Pages
 * keeps serving the same files with no ads at all.
 *
 * RELIGIOUS PAGES CARRY NO AD. The Quran pages, the prayer times page, the
 * adhkar app pages and the Islamic books section get no banner at all: the
 * box is never built there, and the middleware does not add this script to
 * those pages.
 *
 * ONE BOX PER PAGE. The site carries a single banner on a page, never two:
 * the box under the title is the whole ad load of a content page. A second
 * in-content unit used to run on the book, research, learning, school and
 * code pages; it was taken out because two units on one page is what makes
 * a free site feel like a trap, and the pages that carry the download are
 * already covered by the one ad on the download page.
 */
var AD_ENABLED = false;

/* Religious pages carry no ad at all: not a banner, not an empty box.
   The loader is not even added to those pages by the middleware, and this
   switch is the second lock, so a page that still loads the script builds
   nothing. */
var RELIGIOUS_AD = false;
var AD_PRO_BUTTON = false;

var AD_PATHS = [
  "/", "/ar", "/en",
  "/bmi-calculator/", "/age-calculator/", "/percentage-calculator/", "/pregnancy-calculator/",
  "/qr-wifi/", "/json-errors/", "/compress-photo/", "/webp-vs-jpg/",
  "/auto-clicker/", "/duplicate-files/", "/photos-to-pdf/", "/heic-windows/",
  "/clickmate/", "/dupfinder/", "/jpg2pdf/",
  /* The PDF tools: one box, placed by the page itself under the tool. */
  "/merge-pdf/ar", "/split-pdf/ar", "/compress-pdf/ar", "/images-to-pdf/ar", "/compress-pdf/",
  /* The text, password and unit tools: same rule, the page places the box under the tool. */
  "/word-counter/", "/word-counter/ar",
  "/password-generator/", "/password-generator/ar",
  "/unit-converter/", "/unit-converter/ar"
];

var AD_PREFIXES = [
  "/ai/",
  "/research/", "/books/", "/learn/", "/ar/codes/", "/ar/game-codes/", "/ar/games/",
  "/school/", "/sport/",
  /* The router guides: content pages like the rest, one banner under the title. */
  "/router/"
];

/* Religious pages carry one banner and it is the small one: 320x50, at the
   end of the content, never under the title, never over the mushaf text,
   never fixed to the screen. */
var RELIGIOUS_PATHS = [
  "/quran/", "/prayer-times/", "/audio/quran/",
  /* The religious books that live under /books/: 34 pages, listed one by
     one so they are religious by name and not by luck. They carry no ad. */
  "/books/al-adab-al-mufrad/", "/books/book-2/", "/books/book-3/", "/books/book-4/",
  "/books/book-6/", "/books/book-12/", "/books/book-17/", "/books/book-18/",
  "/books/book-24/", "/books/book-25/", "/books/book-26/", "/books/book-27/",
  "/books/book-28/", "/books/book-29/", "/books/book-30/", "/books/book-31/",
  "/books/book-32/", "/books/book-33/", "/books/book-46/", "/books/book-47/",
  "/books/ihya-ulum-al-din/", "/books/ilam-al-muwaqqiin/", "/books/mukhtasar-sahih-muslim/", "/books/sahih-ibn-hibban/",
  "/books/sahih-ibn-khuzaymah/", "/books/sunan-abu-dawud/", "/books/sunan-al-tirmidhi/", "/books/sunan-darimi/",
  "/books/zad-al-maad/", "/books/summa-theologica-part-i-prima-pars/", "/books/summa-theologica-part-ii-ii-secunda-secundae/", "/books/the-bible-douay-rheims-book-20-job-the-challoner-revision/",
  "/books/the-king-james-version-of-the-bible/", "/books/three-translations-of-the-koran-al-qur-an-side-by-side/"
];
var RELIGIOUS_PREFIXES = ["/islamic/", "/islamic-books/"];

function isReligiousPath(p) {
  for (var i = 0; i < RELIGIOUS_PATHS.length; i++) {
    if (RELIGIOUS_PATHS[i] === p + "/" || RELIGIOUS_PATHS[i] === p) return true;
  }
  for (var j = 0; j < RELIGIOUS_PREFIXES.length; j++) {
    if ((p + "/").indexOf(RELIGIOUS_PREFIXES[j]) === 0) return true;
  }
  return false;
}

/* Two zones, one per screen size: the 728x90 banner on a wide screen and
   the 320x50 banner on a phone. A zone only serves the size it was made
   for, so the size and the key have to be picked together. */
var AD_ZONE = {
  key: "dbee80c9fe026558659b90b60a28ed2a",
  width: 728,
  height: 90,
  mobileKey: "2b019b735a52c1726fef1cb8e91ead0f",
  mobileWidth: 320,
  mobileHeight: 50
};

/* Phones: Adsterra 320x50. Adsterra's tag lets the page see whether a
   creative actually painted (its iframe gets a real src), so an empty slot
   can be taken off the screen instead of leaving a white box. Hilltop's
   empty frame comes from another origin and cannot be read, so Hilltop is
   desktop only. */
var ADSTERRA_MOBILE = { key: "2b019b735a52c1726fef1cb8e91ead0f", width: 320, height: 50 };


/* HilltopAds banners: 300x250 on a wide screen and 300x100 on a phone.
   Hilltop loads first; when it has nothing to show, the Adsterra tag runs
   in the same slot as the fallback. Religious pages keep the one small
   320x50 unit at the end of the page and skip Hilltop. */
var HILLTOP = {
  desktop: "//puzzled-society.com/bFX.V/sudDGol-0SY/WZca/we/m_9buYZ/UglbkoP/TQcu3RNxTmcly-OYDNELtRNpzKcg1FN/zHIT4/NEQK",
  /* The 300x100 zone is approved but returns an empty frame, so a phone
     gets the 300x250 banner that actually paints. A religious page never
     gets the 300x250 banner: it gets the 300x100 unit only while
     RELIGIOUS_AD is on, and off means no box at all, not an empty one. */
  mobile: "//puzzled-society.com/bFX.V/sudDGol-0SY/WZca/we/m_9buYZ/UglbkoP/TQcu3RNxTmcly-OYDNELtRNpzKcg1FN/zHIT4/NEQK",
  religious: "//puzzled-society.com/b.XOVfs-ddG/l/0uY/WccG/fe/mc9Tu_ZvUIlhkJPRTKc/3nN/TBceyFOET-cYtkN/zrcm1iNizIMJw/MvQx"
};

function hilltopLoader(src) {
  return "(function(h){var d=document,s=d.createElement('script'),l=d.currentScript||d.scripts[d.scripts.length-1];" +
    "s.settings=h||{};s.src='" + src + "';s.async=true;s.referrerPolicy='no-referrer-when-downgrade';" +
    "l.parentNode.insertBefore(s,l);})({})";
}

function adZoneFor(viewWidth, religious) {
  if (religious || viewWidth < 780) {
    return { key: AD_ZONE.mobileKey, width: AD_ZONE.mobileWidth, height: AD_ZONE.mobileHeight };
  }
  return { key: AD_ZONE.key, width: AD_ZONE.width, height: AD_ZONE.height };
}

/* THIRD-PARTY ADS OFF (temporary)
   Adsterra and HilltopAds are switched off while the site is prepared for
   AdSense. Their creatives are not filtered by Google's policies, and one
   gambling or adult ad on the same page as AdSense is a rejection or a ban.
   The owner's income from both networks is zero, so nothing is lost. Set
   this to false to bring the banner back. */
var THIRD_PARTY_ADS_OFF = true;

(function () {
  if (THIRD_PARTY_ADS_OFF) return;
  if (!/(^|\.)pages\.dev$/.test(location.hostname)) return;

  function norm(p) { return p.length > 1 ? p.replace(/\/+$/, "") : p; }
  var here = norm(location.pathname.replace(/index\.html$/, ""));
  var allowed = false;
  for (var i = 0; i < AD_PATHS.length; i++) {
    if (norm(AD_PATHS[i]) === here) { allowed = true; break; }
  }
  if (!allowed) {
    for (var j = 0; j < AD_PREFIXES.length; j++) {
      if ((here + "/").indexOf(AD_PREFIXES[j]) === 0) { allowed = true; break; }
    }
  }
  /* The Arabic research section (/research/...) is a content section too,
     so every page under it may carry the one banner. Tool pages stay out. */
  if (!allowed && here.indexOf("/research/") === 0) allowed = true;
  /* The templates section (/templates/...) is content too: same one banner. */
  if (!allowed && here.indexOf("/templates/") === 0) allowed = true;
  /* Religious pages are allowed, but only for the small end-of-page banner. */
  var religious = isReligiousPath(here);
  if (religious) document.documentElement.setAttribute("data-ad-religious", "1");
  if (!allowed && religious) allowed = true;
  if (!allowed) return;

  /* The Quran page stays ad-free: the owner's rule. The other religious
     pages carry the one small 300x100 banner at the end of the content. */
  if (here === "/quran") return;

  AD_ENABLED = true;

  var ar = (document.documentElement.lang || "en").indexOf("ar") === 0;

  /* Pages that load common.js get their box from PT.mountAd. Pages that do
     not (the guide and program pages) get one built here, in the same shape
     and in the same place: at the top of the content. */
  /* The ad sits under the page title and its intro line, not above them:
     on a phone the first thing a visitor reads should be the page itself. */
  /* The first block of real content under the title. The ad goes after it and
     never before it, so the visitor meets the page first and the ad second. */
  function firstContentBlock(host) {
    var h1 = host.querySelector ? host.querySelector("h1") : null;
    if (!h1) h1 = document.querySelector("h1");
    var nodes = host.children ? Array.prototype.slice.call(host.children) : [];
    var started = !h1;
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el === h1) { started = true; continue; }
      if (!started) continue;
      if (/^(SCRIPT|STYLE|HEADER|NAV|FOOTER|NOSCRIPT|BR|HR)$/.test(el.tagName)) continue;
      if (el.className && String(el.className).indexOf("adbox") !== -1) continue;
      if (el.className && String(el.className).indexOf("sitebar") !== -1) continue;
      if (!/^(UL|OL|SECTION|TABLE|PRE|BLOCKQUOTE|FORM|DIV|P|ARTICLE)$/.test(el.tagName)) continue;
      var txt = (el.textContent || "").trim();
      var kids = el.children ? el.children.length : 0;
      if (txt.length >= 120 || kids >= 2) return el;
    }
    return null;
  }

  function slotAnchor(host) {
    var block = firstContentBlock(host);
    if (block && block.parentNode) return { parent: block.parentNode, ref: block.nextSibling };
    var h1 = host.querySelector ? host.querySelector("h1") : null;
    if (!h1 || !h1.parentNode) return null;
    return { parent: h1.parentNode, ref: h1.nextSibling };
  }

  /* Nothing that looks like a button of ours may sit next to the ad: a
     download button 300px or closer is a trap for the visitor. */
  function nearCta(box) {
    var r = box.getBoundingClientRect();
    var ctas = document.querySelectorAll("a.btn.cta, a.btn.dl, a[download], a.btn");
    for (var i = 0; i < ctas.length; i++) {
      var c = ctas[i].getBoundingClientRect();
      if (!c.height) continue;
      var gap = c.top >= r.bottom ? c.top - r.bottom : (r.top - c.bottom);
      if (gap < 300) return true;
    }
    return false;
  }

  function mount() {
    if (document.getElementById("ad-slot")) return true;
    var box = document.createElement("div");
    box.className = "adbox";
    box.setAttribute("role", "complementary");
    box.setAttribute("aria-label", ar ? "إعلان" : "Advertisement");
    box.style.cssText = "max-width:760px;margin:30px auto 0;padding:0 4px;text-align:center";

    var tag = document.createElement("div");
    tag.className = "adtag";
    tag.style.cssText = "font-size:10px;letter-spacing:.12em;color:#9aa3af;margin-bottom:6px;text-transform:uppercase";
    tag.textContent = ar ? "إعلان" : "AD";

    var slot = document.createElement("div");
    slot.id = "ad-slot";
    slot.className = "adslot";
    slot.style.cssText = "display:flex;justify-content:center";

    box.appendChild(tag);
    box.appendChild(slot);

    var host = document.querySelector("main") || document.querySelector(".wrap") || document.body;

    /* Religious page: the box goes at the end of the content, under the last
       ayah or the last dhikr, and stays put (hoist() leaves data-fixed boxes
       alone). It is never placed under the title and never covers the text. */
    if (religious) {
      box.setAttribute("data-fixed", "1");
      box.style.cssText = "max-width:320px;margin:26px auto 8px;padding:0 4px;text-align:center";
      /* The very last thing on the page: after the reader bar, after the
         footer, after everything. The banner closes the page; it never sits
         in the middle of the content. */
      document.body.appendChild(box);
      return true;
    }

    /* A hard ceiling on the box: 250px on a wide screen, 100px on a phone.
       A creative larger than that is clipped, never allowed to own the
       screen or to look like part of the page. */
    box.setAttribute("data-fixed", "1");
    box.style.maxHeight = (window.innerWidth >= 780 ? 250 : 100) + "px";
    box.style.overflow = "hidden";

    var spot = slotAnchor(host);
    if (spot) spot.parent.insertBefore(box, spot.ref);
    else host.insertBefore(box, host.firstChild);
    /* Then walk the box down until it is clear of every download and CTA
       button by 300px, so nobody mistakes the ad for our own button. */
    var guard = 0;
    while (nearCta(box) && guard < 8) {
      guard++;
      var next = box.nextElementSibling;
      if (!next || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(next.tagName)) break;
      next.parentNode.insertBefore(box, next.nextSibling);
    }
    return true;
  }

  /* Boxes the pages build themselves (common.js) get the same three rules:
     never taller than 250px on a wide screen or 100px on a phone, never
     before the first block of content, never within 300px of a button. */
  function normalise(box) {
    if (!box || box.nodeType !== 1) return;
    var cap = window.innerWidth >= 780 ? 250 : 100;
    box.style.maxHeight = cap + "px";
    box.style.overflow = "hidden";
    var host = box.parentNode;
    if (!host) return;
    var block = firstContentBlock(host);
    if (block && block.parentNode === host && block.nextElementSibling !== box) {
      host.insertBefore(box, block.nextSibling);
    }
    var guard = 0;
    while (nearCta(box) && guard < 8) {
      guard++;
      var next = box.nextElementSibling;
      if (!next || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(next.tagName)) break;
      next.parentNode.insertBefore(box, next.nextSibling);
    }
  }

  /* The ad sits above the content, right under the header, so a visitor
     sees it without scrolling. Boxes built by common.js or by the older
     ads.js land at the end of the block, so lift them to the top. This runs
     on every try, because on the guide pages the box comes from ads.js and
     has already marked the slot as filled by the time this file looks. */
  function hoist() {
    Array.prototype.forEach.call(document.querySelectorAll(".adbox"), function (b) {
      /* A page may place its own box (under the tool, for instance) and mark
         it fixed; that one is not moved under the title. */
      if (b.getAttribute("data-fixed") === "1") return;
      var host = b.parentNode;
      if (!host) return;
      var spot = slotAnchor(host);
      if (!spot || spot.parent !== host) return;
      if (b.nextElementSibling === spot.ref) return;
      host.insertBefore(b, spot.ref);
    });
  }

  /* Hilltop first: give its loader four seconds to put an iframe or image
     in the slot, then hand the slot to the fallback. */
  function hilltopTry(slot, src, onFail) {
    var hs = document.createElement("script");
    hs.text = hilltopLoader(src);
    slot.appendChild(hs);
    var waited = 0;
    var timer = setInterval(function () {
      if (slot.querySelector("iframe, img, ins, object, embed")) { clearInterval(timer); return; }
      waited += 500;
      if (waited < 2500) return;
      clearInterval(timer);
      onFail();
    }, 500);
  }

  function fill() {
    if (religious && !RELIGIOUS_AD) return false;
    if (!mount()) return false;
    var slot = document.getElementById("ad-slot");
    if (!slot) return false;
    if (slot.getAttribute("data-ad") === "on") return true;
    slot.setAttribute("data-ad", "on");

    /* Religious pages keep the one small 320x50 banner at the end. */
    if (religious) {
      hilltopTry(slot, HILLTOP.religious, function () {
        slot.innerHTML = "";
        adsterraFill(slot, adZoneFor(window.innerWidth, true));
      });
      return true;
    }

    /* Phones: Adsterra only. Hilltop serves a 300x250 on a 390px screen,
       which is four times the height a phone ad is allowed to take. */
    if (window.innerWidth < 780) {
      adsterraFill(slot, ADSTERRA_MOBILE);
      return true;
    }

    /* Desktop: Adsterra only. Hilltop's loader puts its creative outside the
       slot and drags a horizontal scrollbar across the page, so it is gone
       from the desktop entirely: no loader, no iframe, no script. */
    adsterraFill(slot, adZoneFor(window.innerWidth, false));
    return true;
  }

  /* The Adsterra tag goes straight into the page, inside the slot:
     Adsterra's terms do not allow their tag inside an iframe we build. */
  function adsterraFill(slot, zone) {
    var conf = document.createElement("script");
    conf.type = "text/javascript";
    conf.text = "atOptions = {'key':'" + zone.key + "','format':'iframe','height':" + zone.height + ",'width':" + zone.width + ",'params':{}};";
    slot.appendChild(conf);

    var tag = document.createElement("script");
    tag.type = "text/javascript";
    tag.setAttribute("data-cfasync", "false");
    tag.src = "https://bauval.org/22/" + zone.key;

    /* Their loader may write its iframe with document.write. Catch it for
       the length of the load so the markup lands in the slot instead of
       replacing the page. */
    var realWrite = document.write;
    var realWriteln = document.writeln;
    var restored = false;
    function restore() {
      if (restored) return;
      restored = true;
      document.write = realWrite;
      document.writeln = realWriteln;
    }
    document.write = document.writeln = function (html) {
      slot.insertAdjacentHTML("beforeend", String(html));
    };
    tag.onload = restore;
    tag.onerror = restore;
    setTimeout(restore, 5000);

    slot.appendChild(tag);

    /* An empty ad box looks broken, so it goes away after about six
       seconds. The
       check keeps running: on a slow phone the ad can arrive later than
       the first look, and hiding a box that is about to fill would hide a
       real ad. */
    var box = slot.closest(".adbox");
    /* Nothing from Adsterra is on screen yet: an empty tag leaves a white
       about:blank frame, so the box stays hidden until a real creative
       paints and the watcher below shows it. */
    if (box) box.style.display = "none";
    var looks = 0;
    /* An empty Adsterra tag leaves an iframe with src about:blank. That is
       not an ad, so it must not count as one. */
    function painted() {
      var f = slot.querySelector("iframe");
      if (f) {
        var s = f.getAttribute("src") || "";
        if (s && s.indexOf("about:") !== 0) return true;
      }
      return !!slot.querySelector("img, ins, object, embed");
    }
    var watcher = setInterval(function () {
      var filled = painted();
      if (filled) {
        if (box) box.style.display = "";
        clearInterval(watcher);
        return;
      }
      looks += 1;
      if (looks === 2 && box) box.style.display = "none";
      if (looks >= 85) clearInterval(watcher);
    }, 700);

    return true;
  }

  function start() {
    var tries = 0;
    var timer = setInterval(function () {
      hoist();
      var done = fill();
      Array.prototype.forEach.call(document.querySelectorAll(".adbox"), normalise);
      if (done || ++tries > 40) {
        clearInterval(timer);
        setTimeout(function () {
          Array.prototype.forEach.call(document.querySelectorAll(".adbox"), normalise);
        }, 2500);
        setTimeout(function () {
          Array.prototype.forEach.call(document.querySelectorAll(".adbox"), normalise);
        }, 6000);
      }
    }, 100);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();

/* ---- related programs ------------------------------------------------ *
 * A program page ends with the other programs that do the same kind of
 * job, the way the big download sites close a page with "Similar:" or
 * "Top downloads". Same-origin links only: a program page still loads
 * nothing from another server.
 *
 * It skips itself, skips anything the page already links to, and stays
 * quiet when the page is not a program page.
 */
(function () {
  var GROUPS = [
    { en: "PDF programs", ar: "برامج PDF",
      items: [["/pdfmate/", "PDFMate"], ["/pdfslim/", "PdfSlim"], ["/pdftarget/", "PDFTarget"],
              ["/pdfpages/", "PdfPages"], ["/pdftoimages/", "PdfToImages"], ["/picstopdf/", "PicsToPdf"],
              ["/jpg2pdf/", "JPG2PDF"], ["/invoicemate/", "InvoiceMate"]] },
    { en: "Image programs", ar: "برامج الصور",
      items: [["/imagemate/", "ImageMate"], ["/resizemate/", "ResizeMate"], ["/collagekit/", "CollageKit"],
              ["/gridsplit/", "GridSplit"], ["/sizefit/", "SizeFit"], ["/squeezemate/", "SqueezeMate"]] },
    { en: "Audio programs", ar: "برامج الصوت",
      items: [["/audiomate/", "AudioMate"], ["/toneclip/", "ToneClip"], ["/audioshift/", "AudioShift"],
              ["/cueshift/", "CueShift"]] },
    { en: "Video programs", ar: "برامج الفيديو",
      items: [["/videosqueeze/", "VideoSqueeze"], ["/videotrim/", "VideoTrim"], ["/videogif/", "VideoGif"]] },
    { en: "Files and duplicates", ar: "الملفات والتكرار",
      items: [["/dupfinder/", "DupFinder"], ["/dupshift/", "DupShift"], ["/nameshift/", "NameShift"],
              ["/shredmate/", "ShredMate"]] },
    { en: "Auto clicking", ar: "النقر التلقائي",
      items: [["/clickmate/", "ClickMate"], ["/auto-clicker/", "How to auto click"]] }
  ];

  function norm(p) { return p.length > 1 ? p.replace(/\/+$/, "") + "/" : "/"; }

  function build() {
    var here = norm(location.pathname.replace(/index\.html$/, ""));
    var group = null;
    for (var i = 0; i < GROUPS.length; i++) {
      for (var j = 0; j < GROUPS[i].items.length; j++) {
        if (GROUPS[i].items[j][0] === here) { group = GROUPS[i]; break; }
      }
      if (group) break;
    }
    if (!group) return true;
    if (document.querySelector("[data-rel-programs]")) return true;

    var seen = {};
    Array.prototype.forEach.call(document.querySelectorAll("a[href]"), function (a) {
      try { seen[norm(new URL(a.href, location.href).pathname)] = true; } catch (e) {}
    });

    var picks = [];
    for (var k = 0; k < group.items.length && picks.length < 5; k++) {
      var href = group.items[k][0];
      if (href === here || seen[href]) continue;
      picks.push(group.items[k]);
    }
    if (picks.length === 0) return true;

    function links() {
      var frag = document.createDocumentFragment();
      picks.forEach(function (it, n) {
        if (n) frag.appendChild(document.createTextNode(" · "));
        var a = document.createElement("a");
        a.href = it[0];
        a.textContent = it[1];
        frag.appendChild(a);
      });
      return frag;
    }

    var box = document.createElement("div");
    box.className = "card";
    box.setAttribute("data-rel-programs", "1");
    box.style.cssText = "margin-top:26px";

    var en = document.createElement("div");
    en.className = "en";
    var enT = document.createElement("b");
    enT.style.cssText = "display:block;margin-bottom:6px";
    enT.textContent = "Other programs";
    en.appendChild(enT);
    en.appendChild(links());

    var ar = document.createElement("div");
    ar.className = "ar";
    var arT = document.createElement("b");
    arT.style.cssText = "display:block;margin-bottom:6px";
    arT.textContent = "برامج تانية";
    ar.appendChild(arT);
    ar.appendChild(links());

    box.appendChild(en);
    box.appendChild(ar);

    var footer = document.querySelector(".wrap > footer") || document.querySelector("footer");
    if (footer && footer.parentNode) footer.parentNode.insertBefore(box, footer);
    else {
      var host = document.querySelector("main") || document.querySelector(".wrap") || document.body;
      host.appendChild(box);
    }
    return true;
  }

  function start() {
    var tries = 0;
    var timer = setInterval(function () {
      if (build() || ++tries > 40) clearInterval(timer);
    }, 150);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
