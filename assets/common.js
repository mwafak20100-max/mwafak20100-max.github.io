/* Shared helpers for the in-browser tools. No dependencies, no network. */
(function () {
  "use strict";

  var PT = {};

  PT.$ = function (id) { return document.getElementById(id); };

  /* ---- language ---------------------------------------------------- */
  PT.initLang = function () {
    var root = document.documentElement;
    var btn = PT.$("langbtn");
    /* Only a page that carries both languages can switch in place. The tool pages
       ship as two files, so a stored choice must not flip their direction. */
    var bilingual = !!document.querySelector("main.en") && !!document.querySelector("main.ar");
    function setLang(ar) {
      root.setAttribute("dir", ar ? "rtl" : "ltr");
      root.setAttribute("lang", ar ? "ar" : "en");
      if (btn) btn.textContent = ar ? "English" : "العربية";
      try { localStorage.setItem("pt-lang", ar ? "ar" : "en"); } catch (e) {}
    }
    if (btn && bilingual) btn.addEventListener("click", function () {
      setLang(root.getAttribute("dir") !== "rtl");
    });
    try { if (bilingual && localStorage.getItem("pt-lang") === "ar") setLang(true); } catch (e) {}
  };

  /* ---- size text --------------------------------------------------- */
  PT.kb = function (n) {
    if (n < 1024) return n + " B";
    if (n < 1048576) return (n / 1024).toFixed(0) + " KB";
    return (n / 1048576).toFixed(2) + " MB";
  };

  /* ---- decode any format the browser knows ------------------------- */
  PT.decode = function (file) {
    if (window.createImageBitmap) {
      return createImageBitmap(file, { imageOrientation: "from-image" })
        .catch(function () { return createImageBitmap(file); });
    }
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () { URL.revokeObjectURL(url); res(im); };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error("decode")); };
      im.src = url;
    });
  };

  /* ---- draw to a canvas, optionally scaled, white background ------- */
  PT.draw = function (src, maxW, flatten) {
    var w = src.width, h = src.height;
    if (maxW > 0 && w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    var g = c.getContext("2d");
    if (flatten) { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); }
    g.drawImage(src, 0, 0, w, h);
    return c;
  };

  PT.encode = function (canvas, mime, quality) {
    return new Promise(function (res) {
      canvas.toBlob(function (b) { res(b); }, mime, quality);
    });
  };

  /* ---- one result row ---------------------------------------------- */
  PT.row = function (tbody, name, beforeBytes, blob, outName, labels) {
    var tr = document.createElement("tr");
    var tdName = document.createElement("td");
    tdName.textContent = name;
    var tdBefore = document.createElement("td");
    tdBefore.textContent = PT.kb(beforeBytes);
    var tdAfter = document.createElement("td");
    tdAfter.className = "ok";
    tdAfter.textContent = PT.kb(blob.size) + " (" +
      Math.round(100 - blob.size * 100 / beforeBytes) + "% " + labels.less + ")";
    var tdAct = document.createElement("td");
    var a = document.createElement("a");
    a.className = "btn ghost";
    a.href = URL.createObjectURL(blob);
    a.download = outName;
    a.textContent = labels.download;
    tdAct.appendChild(a);
    tr.appendChild(tdName); tr.appendChild(tdBefore);
    tr.appendChild(tdAfter); tr.appendChild(tdAct);
    tbody.appendChild(tr);
  };

  PT.rowError = function (tbody, text) {
    var tr = document.createElement("tr");
    var td = document.createElement("td");
    td.colSpan = 4;
    td.textContent = text;
    tr.appendChild(td);
    tbody.appendChild(tr);
  };

  PT.basename = function (name) { return name.replace(/\.[^.]+$/, ""); };

  /* ---- one ad box above the footer ---------------------------------- *
   * The box has a fixed size and reserves its space before anything
   * loads, so the page does not jump when an ad arrives. With AD_ENABLED
   * false nothing is inserted: no box, no gap. The switch lives in
   * assets/ads.js.
   */
  /* The ad sits under the page title and its intro line, not above them:
     on a phone the first thing a visitor reads should be the page itself. */
  function slotAnchor(host) {
    var h1 = host.querySelector ? host.querySelector("h1") : null;
    if (!h1) h1 = document.querySelector("h1");
    if (!h1 || !h1.parentNode) return null;
    var ref = h1.nextElementSibling;
    if (ref && ref.tagName === "P") {
      var t = (ref.textContent || "").trim();
      if (t.length > 0 && t.length < 700) ref = ref.nextElementSibling;
    }
    return { parent: h1.parentNode, ref: ref || h1.nextSibling };
  }

  PT.mountAd = function (main, ar) {
    if (!window.AD_ENABLED) return null;

    var box = document.createElement("div");
    box.className = "adbox";
    box.setAttribute("role", "complementary");
    box.setAttribute("aria-label", ar ? "إعلان" : "Advertisement");

    var tag = document.createElement("span");
    tag.className = "adtag";
    tag.textContent = ar ? "إعلان" : "AD";

    /* the ad itself goes inside #ad-slot; the element keeps its size
       whether or not it has been filled yet */
    var slot = document.createElement("ins");
    slot.id = "ad-slot";
    slot.className = "adslot";

    box.appendChild(tag);
    box.appendChild(slot);

    if (window.AD_PRO_BUTTON) {
      var txt = document.createElement("span");
      txt.className = "adtext";
      txt.textContent = ar
        ? "الإعلانات تحافظ على بقاء الأدوات مجانياً."
        : "Ads keep these tools free.";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn ghost adbtn";
      btn.textContent = ar ? "النسخة المدفوعة" : "Pro";
      /* wire checkout here before turning AD_PRO_BUTTON on */
      box.appendChild(txt);
      box.appendChild(btn);
    }

    var spot = slotAnchor(main);
    if (spot) spot.parent.insertBefore(box, spot.ref);
    else main.insertBefore(box, main.firstChild);
    return slot;
  };

  /* ---- share: sentence, then the link on its own LTR line ---------- */
  PT.mountShare = function (main, ar) {
    var url = location.origin + location.pathname.replace(/index\.html$/, "");
    url = url.replace(/[?#].*$/, "");
    var custom = window.PT_SHARE && window.PT_SHARE[ar ? "ar" : "en"];
    var sentence = custom || (ar
      ? "أدوات بتشتغل في المتصفح من غير رفع ولا تسجيل."
      : "Browser tools that run in your browser. No upload, no sign-up.");
    var card = document.createElement("div");
    card.className = "sharecard";

    var h = document.createElement("h2");
    h.textContent = ar ? "شارك الصفحة" : "Share this page";
    var msg = document.createElement("p");
    msg.className = "lead";
    msg.textContent = sentence;

    var link = document.createElement("input");
    link.type = "text";
    link.readOnly = true;
    link.value = url;
    link.dir = "ltr";
    link.className = "linkfield";
    link.setAttribute("aria-label", "link");

    var row = document.createElement("div");
    row.className = "row";

    var copy = document.createElement("button");
    copy.type = "button";
    copy.className = "btn";
    copy.textContent = ar ? "انسخ النص" : "Copy text";
    copy.addEventListener("click", function () {
      var text = sentence + "\n" + url;
      function done() {
        copy.textContent = ar ? "تم النسخ" : "Copied";
        setTimeout(function () { copy.textContent = ar ? "انسخ النص" : "Copy text"; }, 1800);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { link.select(); done(); });
      } else {
        link.select();
        document.execCommand("copy");
        done();
      }
    });

    var enc = encodeURIComponent(sentence + " " + url);
    var channels = [
      ["WhatsApp", "https://wa.me/?text=" + enc],
      ["Telegram", "https://t.me/share/url?url=" + encodeURIComponent(url) + "&text=" + encodeURIComponent(sentence)],
      [ar ? "إيميل" : "Email", "mailto:?subject=" + encodeURIComponent(document.title) + "&body=" + enc],
      ["X", "https://twitter.com/intent/tweet?text=" + enc]
    ];
    row.appendChild(copy);
    channels.forEach(function (c) {
      var a = document.createElement("a");
      a.className = "btn ghost";
      a.href = c[1];
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = c[0];
      row.appendChild(a);
    });

    card.appendChild(h); card.appendChild(msg); card.appendChild(link); card.appendChild(row);
    main.appendChild(card);
  };

  /* ---- mount the page furniture into every language block ---------- */
  PT.mountBits = function () {
    var mains = document.querySelectorAll("main");
    Array.prototype.forEach.call(mains, function (m) {
      var ar = m.classList.contains("ar");
      PT.mountShare(m, ar);
      PT.mountAd(m, ar);
    });
  };


  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { PT.mountBits(); });
  } else {
    PT.mountBits();
  }

  window.PT = PT;
})();
