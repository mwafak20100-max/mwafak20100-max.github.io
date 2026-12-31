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
    x.fillText(document.body.getAttribute("data-app-title") || "أذكار الصباح والمساء", W / 2, 132);
    x.fillStyle = "#8a7a4a";
    x.font = "400 26px 'Noto Naskh Arabic','Amiri',serif";
    x.fillText(document.body.getAttribute("data-app-sub") || "أسماء الله الحسنى والأدعية", W / 2, 176);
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
    x.fillText(foot || "tools-library.pages.dev/islamic", W / 2, H - 110);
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
      window.NAMES.forEach(function (it, idx) {
        if (filter && it.name.replace(/[\u064B-\u0652]/g, "").indexOf(filter.replace(/[\u064B-\u0652]/g, "")) === -1) return;
        var d = document.createElement("button");
        d.type = "button";
        d.className = "tile namecard";
        var num = ("00" + (idx + 1)).slice(-3);
        d.setAttribute("data-audio", "/islamic/audio/names/" + num + ".mp3");
        d.setAttribute("data-name", it.name);
        d.setAttribute("aria-label", (AR ? "تشغيل: " : "Play: ") + it.name);
        d.innerHTML = "<b>" + it.name + "</b><span class=\"pbtn\"><svg viewBox=\"0 0 24 24\" fill=\"currentColor\" aria-hidden=\"true\"><path d=\"M8 5.5v13l11-6.5z\"/></svg></span>";
        grid.appendChild(d);
      });
    }
    if (q) q.addEventListener("input", function () { paint(q.value.trim()); });
    paint("");
    initNameAudio(grid);
  }

  /* ---------- صوت أسماء الله الحسنى ---------- */
  function initNameAudio(grid) {
    var audio = document.getElementById("name-audio") || new Audio();
    audio.setAttribute("playsinline", "");
    var current = null, playingAll = false;
    function stop() {
      audio.pause(); audio.currentTime = 0;
      if (current) current.classList.remove("playing");
      current = null;
    }
    function playCard(card, next) {
      if (!card) { stop(); playingAll = false; return; }
      if (current === card && !audio.paused) { stop(); playingAll = false; return; }
      stop();
      current = card;
      card.classList.add("playing");
      audio.src = card.getAttribute("data-audio");
      var pr = audio.play();
      if (pr && pr.catch) pr.catch(function () { /* المتصفح ممكن يطلب لمسة تانية */ });
      card.scrollIntoView({ behavior: "smooth", block: "center" });
      audio.onended = function () {
        if (current) current.classList.remove("playing");
        if (playingAll) playCard(nextCard(card));
        else current = null;
      };
    }
    function nextCard(card) {
      var all = $$(".namecard", grid).filter(function (c) { return c.offsetParent !== null; });
      var i = all.indexOf(card);
      return i >= 0 ? all[i + 1] : null;
    }
    grid.addEventListener("click", function (e) {
      var tile = e.target.closest(".tile");
      if (!tile) return;
      e.preventDefault();
      playingAll = false;
      playCard(tile);
    });
    var allBtn = $("[data-play-all]");
    var fullAudio = null;
    if (allBtn) allBtn.addEventListener("click", function () {
      if (!fullAudio) {
        fullAudio = new Audio("/islamic/audio/names-full.mp3");
        fullAudio.setAttribute("playsinline", "");
      }
      if (!fullAudio.paused) {
        fullAudio.pause();
        fullAudio.currentTime = 0;
        allBtn.textContent = AR ? "▶ شغّل الكل" : "▶ Play all";
        return;
      }
      playingAll = false;
      stop();
      var pr = fullAudio.play();
      if (pr && pr.catch) pr.catch(function () {});
      allBtn.textContent = AR ? "■ وقّف" : "■ Stop";
      fullAudio.onended = function () {
        allBtn.textContent = AR ? "▶ شغّل الكل" : "▶ Play all";
      };
    });
    var offBtn = $("[data-offline-audio]");
    if (offBtn) offBtn.addEventListener("click", function () {
      var cards = $$(".namecard", grid);
      var n = 0;
      offBtn.disabled = true;
      var startTxt = offBtn.textContent;
      function step() {
        if (n >= cards.length) { offBtn.textContent = AR ? "✓ الأصوات محفوظة" : "✓ Audio saved"; return; }
        var url = cards[n].getAttribute("data-audio"); n++;
        offBtn.textContent = (AR ? "بنزّل " : "Saving ") + n + " / " + cards.length;
        fetch(url).catch(function () {}).then(step);
      }
      step();
      setTimeout(function () { if (offBtn.textContent.indexOf("/") > 0) offBtn.textContent = startTxt; }, 1000);
    });
  }

  /* ---------- qibla ---------- */
  function initQibla() {
    var box = $("[data-qibla]"); if (!box) return;
    var KA = { lat: 21.4225, lon: 39.8262 };   /* الكعبة */
    var arrow = $(".arrow", box), degEl = $("[data-deg]"), distEl = $("[data-dist]"),
        stat = $("[data-status]"), conf = $("[data-confidence]"), big = $("[data-bigdeg]");
    var bearing = null, heading = null, recent = [], lastGood = 0, sensorOk = false;
    function toRad(d) { return d * Math.PI / 180; }
    function toDeg(r) { return r * 180 / Math.PI; }
    /* اتجاه القبلة: زاوية الانحراف الابتدائي من الشمال الحقيقي */
    function qiblaBearing(lat, lon) {
      var p1 = toRad(lat), p2 = toRad(KA.lat), dl = toRad(KA.lon - lon);
      var y = Math.sin(dl);
      var x = Math.cos(p1) * Math.tan(p2) - Math.sin(p1) * Math.cos(dl);
      return (toDeg(Math.atan2(y, x)) + 360) % 360;
    }
    function distance(lat, lon) {
      var R = 6371.0088, p1 = toRad(lat), p2 = toRad(KA.lat), dp = p2 - p1, dl = toRad(KA.lon - lon);
      var a = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
      return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
    }
    /* متوسط دائري للقراءات، وانحرافها عن المتوسط = مقياس الثبات */
    function circularMean(list) {
      var sx = 0, sy = 0;
      for (var i = 0; i < list.length; i++) { sx += Math.cos(toRad(list[i])); sy += Math.sin(toRad(list[i])); }
      var m = (toDeg(Math.atan2(sy, sx)) + 360) % 360;
      var dev = 0;
      for (var j = 0; j < list.length; j++) {
        var d = Math.abs(((list[j] - m + 540) % 360) - 180);
        if (d > dev) dev = d;
      }
      return { mean: m, dev: dev };
    }
    function paint() {
      if (bearing === null) return;
      var rot = heading === null ? bearing : bearing - heading;
      if (arrow) arrow.style.transform = "rotate(" + rot.toFixed(1) + "deg)";
      if (degEl) degEl.textContent = Math.round(bearing) + "°";
      if (big) big.textContent = Math.round(bearing) + "°";
      if (distEl) distEl.textContent = (box._dist === 0 ? "0" : box._dist) + " كم";
      if (stat) {
        if (heading === null) {
          stat.textContent = AR
            ? "القبلة على " + Math.round(bearing) + " درجة من الشمال. حط الموبايل أفقي ولفّه لحد ما السهم يطلع لفوق، أو استخدم بوصلة عادية واضبطها على الشمال ثم اتجه للرقم ده."
            : "The qibla is " + Math.round(bearing) + "° from true north. Hold the phone flat and turn until the arrow points up, or use a physical compass set to north and face that bearing.";
        } else {
          stat.textContent = AR
            ? "السهم بيدور مع الموبايل. خلي الموبايل أفقي بعيد عن المعادن، ولو الرقم بيرقص حرّكه على شكل ٨."
            : "The arrow follows the phone. Keep it flat and away from metal; if the number jumps, move the phone in a figure 8.";
        }
      }
      if (conf) {
        if (!sensorOk) { conf.textContent = AR ? "البوصلة مش شغالة — استخدم الرقم مع بوصلة عادية." : "Compass off — use the number with a physical compass."; }
        else if (recent.length < 5) { conf.textContent = AR ? "بنجمع قراءات البوصلة…" : "Reading the compass…"; }
        else {
          var c = circularMean(recent);
          if (c.dev <= 12) conf.textContent = AR ? "إشارة البوصلة ثابتة ✓" : "Compass steady ✓";
          else if (c.dev <= 35) conf.textContent = AR ? "الإشارة مش ثابتة — قرّب الموبايل من جسم معدني بعيد وحرّكه على شكل ٨." : "Compass drifting — move away from metal and try a figure 8.";
          else conf.textContent = AR ? "الإشارة ضعيفة — متعتمدش على السهم، استخدم الرقم." : "Weak compass signal — rely on the number, not the arrow.";
        }
      }
    }
    function setPos(lat, lon, fromGps) {
      bearing = qiblaBearing(lat, lon); box._dist = distance(lat, lon);
      var la = $("[data-lat]"), lo = $("[data-lon]");
      if (la) la.value = lat.toFixed(4);
      if (lo) lo.value = lon.toFixed(4);
      if (stat && fromGps) stat.textContent = AR ? "اتحدد موقعك." : "Location set.";
      save("qibla:pos", [lat, lon]);
      paint();
    }
    var btn = $("[data-locate]");
    if (btn) btn.addEventListener("click", function () {
      if (!navigator.geolocation) {
        if (stat) stat.textContent = AR ? "جهازك مش بيدعم تحديد الموقع. اكتب خط العرض وخط الطول تحت." : "Geolocation is not available. Enter your coordinates below.";
        return;
      }
      if (stat) stat.textContent = AR ? "بنجيب موقعك…" : "Getting your location…";
      navigator.geolocation.getCurrentPosition(function (p) {
        setPos(p.coords.latitude, p.coords.longitude, true);
      }, function (e) {
        if (stat) stat.textContent = AR
          ? "مقدرتش أجيب موقعك (" + (e && e.code === 1 ? "الإذن مرفوض" : "الموقع مش متاح") + "). اكتب خط العرض وخط الطول من تطبيق خرائط، أو اضغط «شغّل البوصلة»."
          : "Could not get your location. Enter latitude and longitude from a maps app, or use the compass.";
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
    });
    var form = $("[data-manual]");
    if (form) form.addEventListener("submit", function (e) {
      e.preventDefault();
      var la = parseFloat($("[data-lat]").value), lo = parseFloat($("[data-lon]").value);
      if (isFinite(la) && isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180) setPos(la, lo, false);
    });
    function onOrient(e) {
      var h = null;
      if (typeof e.webkitCompassHeading === "number" && !isNaN(e.webkitCompassHeading)) h = e.webkitCompassHeading;
      else if (typeof e.alpha === "number" && !isNaN(e.alpha)) h = (e.absolute === false) ? (360 - e.alpha) : (360 - e.alpha);
      if (h === null) return;
      h = (h + 360) % 360;
      sensorOk = true;
      recent.push(h);
      if (recent.length > 12) recent.shift();
      var c = circularMean(recent);
      heading = c.mean;
      paint();
    }
    var comp = $("[data-compass]");
    if (comp) comp.addEventListener("click", function () {
      function start() {
        window.addEventListener("deviceorientationabsolute", onOrient, true);
        window.addEventListener("deviceorientation", onOrient, true);
        setTimeout(function () {
          if (!sensorOk && conf) conf.textContent = AR
            ? "مفيش قراءة من حساس الجهاز. اتأكد إن البوصلة مش مقفولة في إعدادات المتصفح، واستخدم الرقم مع بوصلة عادية."
            : "No reading from the device sensor. Use the number with a physical compass.";
        }, 2500);
      }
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

  /* ---------- تقييم بالنجوم (محلي بالكامل) ---------- */
  function initRating() {
    var box = $("[data-rate]"); if (!box) return;
    var KEY = "adhkari:rating", saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { }
    if (saved && saved.stars) return;              /* قيّم قبل كده: مش بنسأل تاني */
    box.hidden = false;
    var stars = $$("[data-star]", box), after = $("[data-rate-after]", box),
      thanks = $("[data-rate-thanks]", box), fb = $("[data-rate-feedback]", box),
      sh = $("[data-rate-share]", box), note = $("[data-rate-note]", box),
      saveBtn = $("[data-rate-save]", box), shareBtn = $("[data-rate-share-btn]", box);
    function paint(n) {
      stars.forEach(function (s) { s.classList.toggle("on", parseInt(s.getAttribute("data-star"), 10) <= n); });
    }
    stars.forEach(function (s) {
      s.addEventListener("mouseenter", function () { paint(parseInt(s.getAttribute("data-star"), 10)); });
      s.addEventListener("click", function () {
        var n = parseInt(s.getAttribute("data-star"), 10);
        paint(n);
        try { localStorage.setItem(KEY, JSON.stringify({ stars: n, ts: Date.now() })); } catch (e) { }
        stars.forEach(function (x) { x.disabled = true; });
        after.hidden = false;
        thanks.textContent = n >= 4
          ? (AR ? "شكرًا لك! يسعدنا إن التطبيق عجبك." : "Thank you! Glad you like it.")
          : (AR ? "شكرًا لك، ملاحظتك بتساعدنا نحسّن التطبيق." : "Thank you. Your note helps us improve.");
        if (n >= 4) sh.hidden = false; else fb.hidden = false;
      });
    });
    if (saveBtn) saveBtn.addEventListener("click", function () {
      var v = note && note.value ? note.value.slice(0, 500) : "";
      try {
        var o = JSON.parse(localStorage.getItem(KEY) || "{}");
        o.note = v; o.ts = Date.now();
        localStorage.setItem(KEY, JSON.stringify(o));
      } catch (e) { }
      saveBtn.textContent = AR ? "✓ اتحفظت" : "✓ Saved";
      saveBtn.disabled = true;
    });
    if (shareBtn) shareBtn.addEventListener("click", function () {
      var url = location.origin + (AR ? "/islamic/" : "/islamic/en/");
      var data = {
        title: document.title,
        text: AR ? "أذكار الصباح والمساء — تطبيق بيشتغل بدون إنترنت" : "Morning and Evening Adhkar — works offline",
        url: url
      };
      if (navigator.share) { navigator.share(data).catch(function () { }); }
      else if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(function () {
          shareBtn.textContent = AR ? "✓ اتنسخ اللينك" : "✓ Link copied";
        }).catch(function () { });
      }
    });
  }

  /* ---------- service worker ---------- */
  function initSW() {
    if ("serviceWorker" in navigator && location.protocol === "https:") {
      navigator.serviceWorker.register("/islamic/sw.js", { scope: "/islamic/" }).catch(function () {});
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initFont(); initAzkar(); initTasbih(); initNames(); initQibla(); initInstall(); initRating(); initSW();
    $$("[data-share-text]").forEach(function (b) {
      b.addEventListener("click", function () { share(b.getAttribute("data-share-title") || "", b.getAttribute("data-share-text") || ""); });
    });
  });
})();

