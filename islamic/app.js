/* أذكاري — منطق التطبيق */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var AR = (document.documentElement.lang || "ar").indexOf("ar") === 0;
  var T = AR ? {
    done: "تم", tapHint: "دوس على الذكر لما تخلصه", share: "مشاركة", card: "بطاقة",
    copied: "اتنسخ", reset: "تصفير", total: "الإجمالي", target: "الهدف", install: "تثبيت التطبيق",
    offline: "بيشتغل بدون إنترنت", count: "العدد", of: "من", shareFail: "المشاركة مش متاحة، الصورة اتنزّلت"
  } : {
    done: "Done", tapHint: "Tap a dhikr when you finish it", share: "Share", card: "Card",
    copied: "Copied", reset: "Reset", total: "Total", target: "Target", install: "Install app",
    offline: "Works offline", count: "Count", of: "of", shareFail: "Sharing unavailable, image downloaded"
  };
  window.PT = window.PT || {};

  /* ---------- storage ---------- */
  function load(k, d) { try { var v = localStorage.getItem("nashir:" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem("nashir:" + k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- big font ---------- */
  function initFont() {
    if (load("big", false)) document.body.classList.add("big");
    $$("[data-font]").forEach(function (b) {
      b.addEventListener("click", function () {
        var on = document.body.classList.toggle("big");
        save("big", on);
        b.textContent = on ? "A-" : "A+";
      });
    });
  }

  /* ---------- share card ---------- */
  function wrapText(ctx, text, maxW) {
    var words = text.split(/\s+/), lines = [], line = "";
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = words[i]; }
      else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }
  function makeCard(title, body, foot) {
    var W = 1080, H = 1350, pad = 90;
    var c = document.createElement("canvas"); c.width = W; c.height = H;
    var x = c.getContext("2d");
    x.fillStyle = "#fbf8f0"; x.fillRect(0, 0, W, H);
    x.strokeStyle = "#0f5132"; x.lineWidth = 10; x.strokeRect(24, 24, W - 48, H - 48);
    x.strokeStyle = "#c8a24a"; x.lineWidth = 3; x.strokeRect(46, 46, W - 92, H - 92);
    x.textAlign = "center"; x.direction = "rtl";
    x.fillStyle = "#0f5132";
    x.font = "700 40px 'Noto Naskh Arabic','Amiri',serif";
    x.fillText("أذكار الصباح والمساء", W / 2, 132);
    x.fillStyle = "#8a7a4a";
    x.font = "400 26px 'Noto Naskh Arabic','Amiri',serif";
    x.fillText("أسماء الله الحسنى والأدعية", W / 2, 176);
    x.beginPath(); x.moveTo(pad, 210); x.lineTo(W - pad, 210); x.strokeStyle = "#e4ddcc"; x.lineWidth = 2; x.stroke();

    var size = 42, lh = size * 2.0, maxW = W - pad * 2;
    x.font = "400 " + size + "px 'Noto Naskh Arabic','Amiri',serif";
    var lines = wrapText(x, body, maxW);
    while (lines.length * lh > H - 520 && size > 26) {
      size -= 2; lh = size * 2.0;
      x.font = "400 " + size + "px 'Noto Naskh Arabic','Amiri',serif";
      lines = wrapText(x, body, maxW);
    }
    x.fillStyle = "#1b2430";
    var y = 210 + lh + 30;
    for (var i = 0; i < lines.length && y < H - 220; i++) { x.fillText(lines[i], W / 2, y); y += lh; }

    if (title) {
      x.fillStyle = "#0f5132"; x.font = "700 30px 'Noto Naskh Arabic','Amiri',serif";
      x.fillText(title, W / 2, H - 170);
    }
    x.fillStyle = "#8a7a4a"; x.font = "400 26px 'Noto Naskh Arabic','Amiri',serif";
    x.fillText(foot || "mwafak-tools.pages.dev/islamic", W / 2, H - 110);
    return c;
  }
  function share(title, body, foot) {
    var c = makeCard(title, body, foot);
    c.toBlob(function (blob) {
      var name = "adhkari.png";
      var file = new File([blob], name, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: title || "أذكاري", text: title || "" }).catch(function () {});
      } else {
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = name; a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      }
    }, "image/png");
  }
  window.PT.share = share;

  /* ---------- azkar ---------- */
  function initAzkar() {
    var root = $("[data-azkar]") || document; if (!window.AZKAR) return;
    var state = load("azkar", {});
    var tabBtns = $$("[data-tab]"), lists = $$("[data-list]");
    function render(key) {
      tabBtns.forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-tab") === key ? "true" : "false"); });
      lists.forEach(function (l) { l.classList.toggle("hide", l.getAttribute("data-list") !== key); });
      updateProgress(key);
    }
    function updateProgress(key) {
      var items = window.AZKAR[key] || [];
      var done = items.filter(function (_, i) { return state[key + ":" + i]; }).length;
      var bar = $("[data-progress]");
      if (bar) bar.style.width = items.length ? (100 * done / items.length) + "%" : "0%";
      var lab = $("[data-progress-label]");
      if (lab) lab.textContent = done + " " + T.of + " " + items.length;
    }
    tabBtns.forEach(function (b) { b.addEventListener("click", function () { render(b.getAttribute("data-tab")); }); });

    $$(".dhikr").forEach(function (card) {
      var key = card.getAttribute("data-key"), need = parseInt(card.getAttribute("data-count"), 10) || 1;
      var got = state[key] || 0;
      var pill = $(".pill", card);
      function paint() {
        if (got >= need) { card.classList.add("done"); pill.textContent = "✓ " + T.done; }
        else { card.classList.remove("done"); pill.textContent = got + " / " + need; }
      }
      paint();
      card.addEventListener("click", function (e) {
        if (e.target.closest("[data-share]")) return;
        if (got >= need) { got = 0; } else { got += 1; if (navigator.vibrate) navigator.vibrate(got >= need ? [30, 40, 30] : 12); }
        state[key] = got; save("azkar", state); paint();
        updateProgress(card.getAttribute("data-tab-of"));
      });
      var sb = $("[data-share]", card);
      if (sb) sb.addEventListener("click", function (e) {
        e.stopPropagation();
        share(card.getAttribute("data-title") || "", card.getAttribute("data-text") || "");
      });
    });
    var reset = $("[data-reset-azkar]");
    if (reset) reset.addEventListener("click", function () { state = {}; save("azkar", state); location.reload(); });
    render("morning");
  }

  /* ---------- tasbih ---------- */
  function initTasbih() {
    var tap = $("[data-tap]"); if (!tap) return;
    var n = $(".n", tap), totalEl = $("[data-total]");
    var cur = load("tasbih:cur", 0), total = load("tasbih:total", 0), target = load("tasbih:target", 33);
    var phrase = load("tasbih:phrase", "سُبْحَانَ اللَّهِ");
    var phraseEl = $("[data-phrase]");
    if (phraseEl) phraseEl.textContent = phrase;
    function paint() {
      n.textContent = cur;
      var of = $(".of", tap); if (of) of.textContent = T.of + " " + target;
      if (totalEl) totalEl.textContent = total;
      $$("[data-target]").forEach(function (b) { b.setAttribute("aria-pressed", String(parseInt(b.getAttribute("data-target"), 10) === target)); });
      $$("[data-phrase-btn]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-phrase-btn") === phrase)); });
    }
    tap.addEventListener("click", function () {
      cur += 1; total += 1;
      if (navigator.vibrate) navigator.vibrate(cur >= target ? [40, 60, 40] : 14);
      if (cur >= target) cur = 0;
      save("tasbih:cur", cur); save("tasbih:total", total); paint();
    });
    $$("[data-target]").forEach(function (b) {
      b.addEventListener("click", function () { target = parseInt(b.getAttribute("data-target"), 10); cur = 0; save("tasbih:target", target); save("tasbih:cur", 0); paint(); });
    });
    $$("[data-phrase-btn]").forEach(function (b) {
      b.addEventListener("click", function () { phrase = b.getAttribute("data-phrase-btn"); cur = 0; save("tasbih:phrase", phrase); save("tasbih:cur", 0); if (phraseEl) phraseEl.textContent = phrase; paint(); });
    });
    var r = $("[data-reset]");
    if (r) r.addEventListener("click", function () { cur = 0; save("tasbih:cur", 0); paint(); });
    paint();
  }

  /* ---------- names ---------- */
  function initNames() {
    var grid = $("[data-names]"); if (!grid || !window.NAMES) return;
    var q = $("[data-name-search]");
    function paint(filter) {
      grid.innerHTML = "";
      window.NAMES.forEach(function (it) {
        if (filter && it.name.replace(/[\u064B-\u0652]/g, "").indexOf(filter.replace(/[\u064B-\u0652]/g, "")) === -1) return;
        var d = document.createElement("div");
        d.className = "namecard";
        d.innerHTML = "<b>" + it.name + "</b><small>" + (it.meaning || "") + "</small>";
        d.addEventListener("click", function () { share(it.name, it.meaning || it.name); });
        grid.appendChild(d);
      });
    }
    if (q) q.addEventListener("input", function () { paint(q.value.trim()); });
    paint("");
  }

  /* ---------- qibla ---------- */
  function initQibla() {
    var box = $("[data-qibla]"); if (!box) return;
    var KA = { lat: 21.4225, lon: 39.8262 };
    var arrow = $(".arrow", box), degEl = $("[data-deg]"), distEl = $("[data-dist]"), stat = $("[data-status]");
    var bearing = null, heading = null;
    function toRad(d) { return d * Math.PI / 180; }
    function toDeg(r) { return r * 180 / Math.PI; }
    function qiblaBearing(lat, lon) {
      var p1 = toRad(lat), p2 = toRad(KA.lat), dl = toRad(KA.lon - lon);
      var y = Math.sin(dl), x = Math.cos(p1) * Math.tan(p2) - Math.sin(p1) * Math.cos(dl);
      return (toDeg(Math.atan2(y, x)) + 360) % 360;
    }
    function distance(lat, lon) {
      var R = 6371, p1 = toRad(lat), p2 = toRad(KA.lat), dp = p2 - p1, dl = toRad(KA.lon - lon);
      var a = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
      return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
    }
    function paint() {
      if (bearing === null) return;
      var rot = heading === null ? bearing : bearing - heading;
      if (arrow) arrow.style.transform = "rotate(" + rot.toFixed(1) + "deg)";
      if (degEl) degEl.textContent = Math.round(bearing) + "°";
      if (distEl && box._dist) distEl.textContent = box._dist + " كم";
      if (stat) stat.textContent = heading === null
        ? (AR ? "الدرجة محسوبة من موقعك. لف الموبايل لحد ما السهم يبقى لفوق." : "Bearing computed from your position. Turn the phone until the arrow points up.")
        : (AR ? "البوصلة شغالة — السهم بيتبع حركة الموبايل." : "Compass active — the arrow follows the phone.");
    }
    function setPos(lat, lon, fromGps) {
      bearing = qiblaBearing(lat, lon); box._dist = distance(lat, lon);
      save("qibla:pos", [lat, lon]);
      var la = $("[data-lat]"), lo = $("[data-lon]");
      if (la) la.value = lat.toFixed(4);
      if (lo) lo.value = lon.toFixed(4);
      if (stat && fromGps) stat.textContent = AR ? "اتحدد موقعك." : "Location set.";
      paint();
    }
    var btn = $("[data-locate]");
    if (btn) btn.addEventListener("click", function () {
      if (!navigator.geolocation) { if (stat) stat.textContent = AR ? "جهازك مش بيدعم تحديد الموقع. اكتب الإحداثيات تحت." : "Geolocation unsupported. Enter coordinates below."; return; }
      if (stat) stat.textContent = AR ? "بنجيب موقعك..." : "Getting your location...";
      navigator.geolocation.getCurrentPosition(function (p) {
        setPos(p.coords.latitude, p.coords.longitude, true);
      }, function () {
        if (stat) stat.textContent = AR ? "الإذن مرفوض. اكتب خط العرض وخط الطول تحت، أو استخدم بوصلة عادية بالدرجة اللي فوق." : "Permission denied. Enter latitude and longitude below.";
      }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
    });
    var form = $("[data-manual]");
    if (form) form.addEventListener("submit", function (e) {
      e.preventDefault();
      var la = parseFloat($("[data-lat]").value), lo = parseFloat($("[data-lon]").value);
      if (isFinite(la) && isFinite(lo)) setPos(la, lo, false);
    });
    function onOrient(e) {
      var h = null;
      if (typeof e.webkitCompassHeading === "number") h = e.webkitCompassHeading;
      else if (e.absolute === true && typeof e.alpha === "number") h = 360 - e.alpha;
      else if (typeof e.alpha === "number") h = 360 - e.alpha;
      if (h === null || isNaN(h)) return;
      heading = h; paint();
    }
    var comp = $("[data-compass]");
    if (comp) comp.addEventListener("click", function () {
      function start() { window.addEventListener("deviceorientationabsolute", onOrient, true); window.addEventListener("deviceorientation", onOrient, true); }
      if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function") {
        DeviceOrientationEvent.requestPermission().then(function (r) { if (r === "granted") start(); }).catch(function () {});
      } else start();
    });
    var saved = load("qibla:pos", null);
    if (saved && isFinite(saved[0]) && isFinite(saved[1])) setPos(saved[0], saved[1], false);
  }

  /* ---------- install prompt ---------- */
  function initInstall() {
    var b = $("[data-install]"); if (!b) return;
    var deferred = null;
    window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; b.classList.remove("hide"); });
    b.addEventListener("click", function () { if (deferred) { deferred.prompt(); deferred = null; } });
    if (window.matchMedia("(display-mode: standalone)").matches) b.classList.add("hide");
  }

  /* ---------- service worker ---------- */
  function initSW() {
    if ("serviceWorker" in navigator && location.protocol === "https:") {
      navigator.serviceWorker.register("/islamic/sw.js", { scope: "/islamic/" }).catch(function () {});
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initFont(); initAzkar(); initTasbih(); initNames(); initQibla(); initInstall(); initSW();
    $$("[data-share-text]").forEach(function (b) {
      b.addEventListener("click", function () { share(b.getAttribute("data-share-title") || "", b.getAttribute("data-share-text") || ""); });
    });
  });
})();
