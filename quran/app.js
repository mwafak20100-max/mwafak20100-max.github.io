/* القرآن الكريم: صفحة مصحف كاملة (٦٠٤ صفحة) من بيانات الصفحات الموجودة على الموقع
   (data/index.json و data/pages/N.json)، مع التلاوة آية آية من ٣٠ قارئًا،
   وعلامة محفوظة في المتصفح، وفهارس للسور والأجزاء، وبيشتغل بدون إنترنت. */
(function () {
  'use strict';

  var PAGE_MAX = 604;
  var BASE = '/quran/';
  var CACHE = 'quran-v2';
  var LOCAL = /^127\.0\.0\.1$/.test(location.hostname);
  var AUDIO_BASE = LOCAL ? '/audio/' : 'https://everyayah.com/data/';
  var DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  var MARKS = /[\u064B-\u0652\u0670\u06D6-\u06ED\u0653-\u0655\u0640\u200c\u200d]/;
  var MARKS_G = /[\u064B-\u0652\u0670\u06D6-\u06ED\u0653-\u0655\u0640\u200c\u200d]/g;
  var BASMALA_PLAIN = 'بسم الله الرحمن الرحيم';

  var idx = null;          /* data/index.json */
  var offsets = [];        /* أول آية في كل سورة بترتيب المصحف (0-based) */
  var juzStart = [];       /* أول آية في كل جزء (0-based) */
  var quarterStart = [];   /* أول آية في كل ربع حزب (0-based) */
  var texts = {};          /* نصوص الصفحات اللي اتفتحت */
  var cur = 1, lastDir = 'next';
  var pendingTurn = null;   /* 'next' | 'prev': الورقة اللي بتتقلب */
  var TURN_MS = 300;
  var gi = 0;              /* الآية الحالية في ترتيب المصحف (0-based) */
  var playing = false;
  var detached = false;    /* المستخدم ساب صفحة التلاوة */
  var rec = 0;
  var scale = 1;   /* تكبير المستخدم فوق مقاس الصفحة */
  var busy = false;

  /* ---------- الوضع الليلي ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    var b = document.getElementById('themebtn');
    if (b) {
      b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
      b.textContent = t === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي';
    }
    try { localStorage.setItem('quran.theme', t); } catch (e) {}
  }
  var savedTheme = 'light';
  try { savedTheme = localStorage.getItem('quran.theme') || 'light'; } catch (e) {}
  applyTheme(savedTheme);
  var audio = null;

  function $(id) { return document.getElementById(id); }
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return DIGITS[+d]; }); }
  function pad3(n) { return ('00' + n).slice(-3); }

  /* البسملة في بداية السورة: بنفصلها عن أول آية للعرض بس (نفس حروف النص)،
     عشان تطلع في سطر لوحدها زي المصحف. */
  function plain(s) { return s.replace(MARKS_G, '').replace(/\u0671/g, 'ا'); }
  function splitBasmala(t) {
    if (plain(t).indexOf(BASMALA_PLAIN) !== 0) return null;
    var seen = 0, i = 0;
    for (; i < t.length; i++) {
      if (!MARKS.test(t.charAt(i))) {
        seen++;
        if (seen === BASMALA_PLAIN.length) { i++; break; }
      }
    }
    while (i < t.length && MARKS.test(t.charAt(i))) i++;
    var head = t.slice(0, i).replace(/\s+$/, '');
    var rest = t.slice(i).replace(/^[\s\u00a0]+/, '');
    if (!rest) return null;
    return { head: head, rest: rest };
  }

  function surahOfGi(g) {
    var lo = 0, hi = 113;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (offsets[mid] <= g) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  }
  function ayaOfGi(g) { var s = surahOfGi(g); return g - offsets[s - 1] + 1; }
  function pageOfGi(g) { return idx.ayahPage[g] || 1; }
  function firstGiOfPage(n) { var st = idx.pages[n - 1]; return offsets[st[0] - 1] + st[1] - 1; }
  function hizbOfGi(g) {
    var lo = 0, hi = quarterStart.length - 1;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (quarterStart[mid] <= g) lo = mid; else hi = mid - 1;
    }
    return Math.floor(lo / 4) + 1;
  }

  function juzOfGi(g) {
    var lo = 0, hi = juzStart.length - 1;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (juzStart[mid] <= g) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  }

  /* ---------- رسم الصفحة ---------- */

  function loadPageText(n) {
    if (texts[n]) return Promise.resolve(texts[n]);
    return fetch(BASE + 'data/pages/' + n + '.json')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (list) { texts[n] = list; return list; })
      .catch(function () { return []; });
  }

  function ayahHtml(text, num) {
    return '<span class="mp-ayah">' + text + '<span class="mp-num">' + ar(num) + '</span></span> ';
  }

  function render(list, n) {
    var body = $('mpbody');
    if (!list || !list.length) {
      body.innerHTML = '<p style="text-align:center;color:#6b7280;font-family:inherit;font-size:15px">' +
        'مش قادر أحمّل الصفحة. اتأكد من الإنترنت وجرّب تاني.</p>';
      return;
    }
    var sheet = pendingTurn ? captureSheet() : null;
    var first = list[0];
    var g0 = offsets[first[0] - 1] + first[1] - 1;
    var sname = 'سورة ' + idx.surahs[first[0] - 1].name;
    $('headsurah').textContent = sname;
    $('topsurah').textContent = sname;
    $('headjuz').textContent = 'الجزء ' + ar(juzOfGi(g0)) + ' · الحزب ' + ar(hizbOfGi(g0));
    $('headpg').textContent = ar(n);

    var html = '';
    var jz = juzOfGi(offsets[first[0] - 1] + first[1] - 1);
    for (var i = 0; i < list.length; i++) {
      var s = list[i][0], a = list[i][1], t = list[i][2];
      var g = offsets[s - 1] + a - 1;
      var thisJuz = juzOfGi(g);
      if (i > 0 && thisJuz !== jz) {
        html += '<div class="mp-band"><span>الجزء ' + ar(thisJuz) + '</span></div>';
        jz = thisJuz;
      }
      if (a === 1 && s !== 1) {
        html += '<div class="mp-band"><span>سورة ' + idx.surahs[s - 1].name + '</span></div>';
        var bs = s !== 9 ? splitBasmala(t) : null;
        if (bs) {
          html += '<div class="mp-basmala">' + bs.head + '</div>';
          t = bs.rest;
        }
      }
      html += ayahHtml(t, a);
    }
    body.innerHTML = html;
    fitText();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitText);
    if (sheet) { playTurn(sheet, pendingTurn); pendingTurn = null; }
  }

  /* صورة من الورقة الحالية قبل تغيير المحتوى: الورقة دي هي اللي بتتحرك. */
  function captureSheet() {
    var host = $('page');
    if (!host) return null;
    var live = host.querySelector('.mp-frame');
    if (!live) return null;
    var box = live.getBoundingClientRect();
    if (!box.width || !box.height) return null;
    var stale = host.querySelector('.flip-sheet');
    if (stale && stale.parentNode) stale.parentNode.removeChild(stale);
    var sheet = document.createElement('div');
    sheet.className = 'flip-sheet';
    sheet.setAttribute('aria-hidden', 'true');
    var clone = live.cloneNode(true);
    var ids = clone.querySelectorAll('[id]');
    for (var i = 0; i < ids.length; i++) ids[i].removeAttribute('id');
    sheet.appendChild(clone);
    var hb = host.getBoundingClientRect();
    sheet.style.top = (box.top - hb.top) + 'px';
    sheet.style.left = (box.left - hb.left) + 'px';
    sheet.style.width = box.width + 'px';
    sheet.style.height = box.height + 'px';
    return sheet;
  }

  /* تقليب الورقة: الكعب على اليمين في العربي، فالورقة بتلف لليمين لما نتقدّم
     وبترجع من اليمين لما نرجع. الاتجاه من اتجاه المستند مش ثابت. */
  function playTurn(sheet, dir) {
    var host = $('page');
    if (!host || !sheet) return;
    var live = host.querySelector('.mp-frame');
    if (!live) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var rtl = getComputedStyle(document.documentElement).direction === 'rtl';
    var hingeRight = rtl;
    if (dir !== 'next') {
      var fresh = live.cloneNode(true);
      var ids = fresh.querySelectorAll('[id]');
      for (var i = 0; i < ids.length; i++) ids[i].removeAttribute('id');
      sheet.innerHTML = '';
      sheet.appendChild(fresh);
    }
    var shade = document.createElement('div');
    shade.className = 'fs-shade';
    sheet.appendChild(shade);
    sheet.style.transformOrigin = hingeRight ? '100% 50%' : '0% 50%';
    host.appendChild(sheet);
    var folded = 'perspective(900px) translateX(' + (hingeRight ? 7 : -7) + '%) rotateY(' + (hingeRight ? -92 : 92) + 'deg)';
    var flat = 'perspective(900px) translateX(0%) rotateY(0deg)';
    var from = dir === 'next' ? flat : folded;
    var to = dir === 'next' ? folded : flat;
    var ease = dir === 'next' ? 'cubic-bezier(.45,0,.75,1)' : 'cubic-bezier(.25,0,.55,1)';
    var a = sheet.animate([{ transform: from }, { transform: to }],
                          { duration: TURN_MS, easing: ease, fill: 'forwards' });
    shade.animate([{ opacity: dir === 'next' ? 0 : 1 }, { opacity: dir === 'next' ? 1 : 0 }],
                  { duration: TURN_MS, easing: ease, fill: 'forwards' });
    var done = function () { if (sheet.parentNode) sheet.parentNode.removeChild(sheet); };
    if (a && a.finished && a.finished.then) a.finished.then(done, done); else a.onfinish = done;
    setTimeout(done, TURN_MS + 500);
  }

  function goPage(n, fromAudio, pushHistory) {
    n = Math.max(1, Math.min(PAGE_MAX, parseInt(n, 10) || 1));
    /* اتجاه تقليب الصفحة: في المصحف العربي الصفحة بتتقلب لليمين */
    lastDir = (n >= cur) ? 'next' : 'prev';
    if (n !== cur) pendingTurn = lastDir;
    cur = n;
    $('pgnum').textContent = ar(n);
    if ($('toppg')) $('toppg').setAttribute('aria-label', 'صفحة ' + ar(n) + ' من ٦٠٤');
    try { localStorage.setItem('quran.page', String(n)); } catch (e) {}
    try {
      if (pushHistory !== false && !fromAudio) history.pushState({ p: n }, '', '#p=' + n);
      else history.replaceState({ p: n }, '', '#p=' + n);
    } catch (e) {}
    loadPageText(n).then(function (list) {
      if (cur === n) render(list, n);
    });
    if (n < PAGE_MAX) loadPageText(n + 1);
    if (n > 1) loadPageText(n - 1);
    if (!fromAudio) {
      /* التنقل اليدوي مش بيقطع الصوت: بنقول بس إذا المستخدم ساب صفحة التلاوة */
      detached = playing && pageOfGi(gi) !== n;
      updateNow();
      if (!playing) window.scrollTo({ top: 0, behavior: 'auto' });
    }
    return Promise.resolve();
  }

  /* الصفحة بتاخد الشاشة: بنحسب ارتفاعها من تحت شريط الأدوات لحد المشغل،
     وبعدين نظبّط حجم الخط عشان النص يملأ الصفحة زي المصحف. */
  function layout() {
    var tools = document.querySelector('.q-tools');
    var player = $('player');
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var avail = vh - (tools ? tools.offsetHeight : 0) - (player ? player.offsetHeight : 0) - 28;
    avail = Math.max(340, avail);
    document.documentElement.style.setProperty('--pageh', Math.round(avail) + 'px');
    fitText();
  }

  function fitText() {
    var body = $('mpbody');
    var frame = document.querySelector('.mp-frame');
    if (!body || !frame) return;
    var head = document.querySelector('.mp-head');
    var cs = getComputedStyle(frame);
    var pageh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pageh')) || 0;
    var base = pageh > 0 ? pageh : frame.clientHeight;
    var avail = base - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0)
      - (head ? head.offsetHeight : 0) - 10;
    if (avail < 80) return;
    /* أكبر خط بيخلّي النص يدخل الصفحة: بحث ثنائي بين ٢٠ و٤٨ بكسل */
    var lo = 20, hi = 48, best = 0, mid, i;
    for (i = 0; i < 7; i++) {
      mid = (lo + hi) / 2;
      body.style.setProperty('--qfs', mid.toFixed(1) + 'px');
      if (body.scrollHeight <= avail) { best = mid; lo = mid; } else { hi = mid; }
    }
    var fs = best > 0 ? best : 22;
    body.style.setProperty('--qfs', (fs * scale).toFixed(1) + 'px');
  }

  function setScale(s2) {
    scale = Math.max(0.7, Math.min(1.8, Math.round(s2 * 10) / 10));
    fitText();
    try { localStorage.setItem('quran.scale', String(scale)); } catch (e) {}
  }

  /* ---------- التلاوة ---------- */

  function audioUrl(g) {
    var s = surahOfGi(g), a = ayaOfGi(g);
    return AUDIO_BASE + idx.reciters[rec].dir + '/' + pad3(s) + pad3(a) + '.mp3';
  }

  function setPlayBtn() {
    var b = $('play');
    b.textContent = playing ? '⏸ إيقاف' : '▶ التلاوة';
    b.classList.toggle('on', playing);
  }

  function updateNow() {
    var el = $('now');
    if (!idx) return;
    if (!playing) {
      el.innerHTML = 'التلاوة آية آية، والصفحة بتتقلب لوحدها مع الصوت.';
      return;
    }
    var s = surahOfGi(gi), a = ayaOfGi(gi);
    var txt = 'بتتلا: سورة ' + idx.surahs[s - 1].name + ' — آية ' + ar(a) + ' · صفحة ' + ar(pageOfGi(gi));
    if (detached) {
      el.innerHTML = txt + ' <button type="button" class="q-goto" id="gotoplay">روح لصفحة التلاوة</button>';
      var g = $('gotoplay');
      if (g) g.addEventListener('click', function () { detached = false; goPage(pageOfGi(gi), true); window.scrollTo({ top: 0 }); });
    } else {
      el.textContent = txt;
    }
  }

  function playGi(g) {
    if (!idx) return;
    gi = Math.max(0, Math.min(6235, g));
    var page = pageOfGi(gi);
    if (page !== cur && !detached) goPage(page, true);
    playing = true;
    setPlayBtn();
    updateNow();
    audio.src = audioUrl(gi);
    var p = audio.play();
    if (p && p.catch) p.catch(function () { playing = false; setPlayBtn(); updateNow(); });
  }

  function togglePlay() {
    if (!idx) return;
    if (playing) {
      audio.pause();
      playing = false;
      setPlayBtn();
      updateNow();
      return;
    }
    if (audio.src && audio.currentTime > 0 && !audio.ended) {
      playing = true; setPlayBtn(); updateNow();
      audio.play();
      return;
    }
    detached = false;
    playGi(firstGiOfPage(cur));
  }

  /* ---------- التحميل بدون إنترنت ---------- */

  function openCache() {
    if (!('caches' in window)) return Promise.reject(new Error('no cache'));
    return caches.open(CACHE);
  }

  function putInCache(url) {
    return openCache().then(function (c) {
      return c.match(url).then(function (hit) {
        if (hit) return true;
        return fetch(url).then(function (r) {
          if (r && (r.ok || r.type === 'opaque')) return c.put(url, r).then(function () { return true; });
          return false;
        }).catch(function () { return false; });
      });
    }).catch(function () { return false; });
  }

  function countCachedPages() {
    if (!('caches' in window)) return Promise.resolve(0);
    return openCache().then(function (c) { return c.keys(); }).then(function (keys) {
      var n = 0;
      for (var i = 0; i < keys.length; i++) {
        if (keys[i].url.indexOf('/quran/data/pages/') !== -1) n++;
      }
      return n;
    }).catch(function () { return 0; });
  }

  function countAudio() {
    if (!('caches' in window)) return Promise.resolve(0);
    return openCache().then(function (c) { return c.keys(); }).then(function (keys) {
      var n = 0;
      for (var i = 0; i < keys.length; i++) {
        if (/everyayah\.com|\/audio\//.test(keys[i].url)) n++;
      }
      return n;
    }).catch(function () { return 0; });
  }

  function refreshOffline() {
    Promise.all([countCachedPages(), countAudio()]).then(function (r) {
      var pages = r[0], aud = r[1];
      var el = $('offstat');
      if (pages >= PAGE_MAX) el.textContent = 'النص كامل متاح بدون إنترنت (٦٠٤ صفحة)، والتلاوة المحفوظة: ' + ar(aud) + ' آية.';
      else if (pages > 0) el.textContent = 'متاح بدون إنترنت: ' + ar(pages) + ' صفحة من ٦٠٤. كمّل التحميل في أي وقت.';
      else el.textContent = 'النص لسه مش متحمّل. حمّله مرة واحدة وبيشتغل بعدها بدون نت.';
    });
  }

  function progress(done, total) {
    var bar = $('dlbar'), fill = $('dlfill');
    bar.classList.add('on');
    fill.style.width = Math.round(done / total * 100) + '%';
  }

  function downloadText() {
    if (busy || !idx) return;
    busy = true;
    $('dlall').textContent = 'بيتحمّل…';
    var i = 1, done = 0, active = 0, CONC = 6, ended = false;
    function finish() {
      if (ended) return;
      ended = true;
      busy = false;
      $('dlall').textContent = 'حمّل النص كامل';
      refreshOffline();
    }
    function pump() {
      while (active < CONC && i <= PAGE_MAX) {
        var n = i++;
        active++;
        putInCache(BASE + 'data/pages/' + n + '.json').then(function () {
          active--; done++;
          progress(done, PAGE_MAX);
          $('offstat').textContent = 'بيتحمّل: ' + ar(done) + ' صفحة من ٦٠٤…';
          if (done >= PAGE_MAX) finish(); else pump();
        });
      }
    }
    putInCache(BASE + 'data/index.json').then(pump);
  }

  function downloadSurahAudio() {
    if (busy || !idx) return;
    busy = true;
    var s = surahOfGi(firstGiOfPage(cur));
    var count = idx.surahs[s - 1].ayat;
    var start = offsets[s - 1];
    var i = 0, done = 0, active = 0, CONC = 3, ended = false;
    $('dlsurah').textContent = 'بيتحمّل…';
    function finish() {
      if (ended) return;
      ended = true;
      busy = false;
      $('dlsurah').textContent = 'حمّل تلاوة السورة';
      refreshOffline();
    }
    function pump() {
      while (active < CONC && i < count) {
        var k = i++;
        active++;
        putInCache(audioUrl(start + k)).then(function () {
          active--; done++;
          progress(done, count);
          $('offstat').textContent = 'تلاوة سورة ' + idx.surahs[s - 1].name + ': ' + ar(done) + ' من ' + ar(count) + ' آية…';
          if (done >= count) finish(); else pump();
        });
      }
    }
    pump();
  }

  function clearDownload() {
    if (!('caches' in window)) return;
    caches.delete(CACHE).then(function () {
      $('dlfill').style.width = '0';
      $('dlbar').classList.remove('on');
      refreshOffline();
    });
  }

  /* ---------- اللوحات ---------- */

  var fromHistory = false;

  function openSheet(id) {
    var s = $(id);
    if (!s) return;
    var already = !!document.querySelector('.sheet.on');
    hideSheets();
    s.classList.add('on');
    document.body.style.overflow = 'hidden';
    try {
      if (already) history.replaceState({ sheet: id }, '', '#p=' + cur);
      else history.pushState({ sheet: id }, '', '#p=' + cur);
    } catch (e) {}
  }
  function hideSheets() {
    var all = document.querySelectorAll('.sheet.on');
    for (var i = 0; i < all.length; i++) all[i].classList.remove('on');
    document.body.style.overflow = '';
  }
  function closeSheets() {
    var wasSheet = !!(history.state && history.state.sheet);
    hideSheets();
    if (wasSheet) {
      fromHistory = true;
      try { history.back(); } catch (e) {}
    }
  }

  function fillIndexes() {
    var s = $('surahlist'), html = '';
    for (var i = 0; i < idx.surahs.length; i++) {
      var su = idx.surahs[i];
      html += '<button type="button" data-page="' + su.page + '">' + su.name + '<b>' + ar(su.page) + '</b></button>';
    }
    s.innerHTML = html;

    var j = $('juzlist'), jh = '';
    for (var k = 0; k < idx.juz.length; k++) {
      var st = idx.juz[k];
      var page = pageOfGi(offsets[st[0] - 1] + st[1] - 1);
      jh += '<button type="button" data-page="' + page + '">الجزء ' + ar(k + 1) + '<b>' + ar(page) + '</b></button>';
    }
    j.innerHTML = jh;

    var r = $('reciter'), rh = '';
    for (var m = 0; m < idx.reciters.length; m++) {
      rh += '<option value="' + m + '">' + idx.reciters[m].name + '</option>';
    }
    r.innerHTML = rh;
    r.value = String(rec);
  }

  /* ---------- العلامة ---------- */

  function getMark() {
    try {
      var v = JSON.parse(localStorage.getItem('quran.mark') || 'null');
      if (v && v.page >= 1 && v.page <= PAGE_MAX) return v;
    } catch (e) {}
    return null;
  }
  function showMark() {
    var m = getMark();
    $('marktext').textContent = m ? ('العلامة محفوظة على صفحة ' + ar(m.page) + '.') : 'مفيش علامة محفوظة.';
    $('markbtn').classList.toggle('on', !!m);
  }
  function saveMark() {
    try { localStorage.setItem('quran.mark', JSON.stringify({ page: cur, at: Date.now() })); } catch (e) {}
    showMark();
    closeSheets();
    flash('اتحفظت العلامة على صفحة ' + ar(cur) + '.');
  }

  /* ---------- المشاركة ---------- */

  function pageUrl() { return 'https://tools-library.pages.dev/quran/#p=' + cur; }
  function shareText() {
    return 'القرآن الكريم\nبالصوت وبدون إعلانات\n٦٠٤ صفحات بشكل مصحف المدينة، تلاوة آية آية من ٣٠ قارئًا، وبيشتغل بدون إنترنت بعد التحميل.\nمن نشر الخير كفاعله — ولك الأجر والثواب.\n' + pageUrl();
  }
  function syncShare() {
    var u = encodeURIComponent(pageUrl());
    var w = $('shwhats'), t = $('shtele'), f = $('shface');
    if (w) w.href = 'https://wa.me/?text=' + encodeURIComponent(shareText());
    if (t) t.href = 'https://t.me/share/url?url=' + u + '&text=' + encodeURIComponent('القرآن الكريم بالصوت وبدون إنترنت');
    if (f) f.href = 'https://www.facebook.com/sharer/sharer.php?u=' + u;
  }
  function flash(msg) {
    var el = $('shareok');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('on');
    setTimeout(function () { el.classList.remove('on'); }, 4000);
  }
  function copyLink() {
    var s = shareText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(s).then(function () { flash('تم نسخ اللينك ✓ ابعته لأي حد تحبه.'); },
        function () { fallbackCopy(s); });
    } else fallbackCopy(s);
  }
  function fallbackCopy(s) {
    var ta = document.createElement('textarea');
    ta.value = s;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); flash('تم نسخ اللينك ✓ ابعته لأي حد تحبه.'); }
    catch (e) { flash('انسخ اللينك من شريط العنوان.'); }
    document.body.removeChild(ta);
  }
  function share() {
    var data = { title: 'القرآن الكريم', text: shareText(), url: pageUrl() };
    if (navigator.share) navigator.share(data).catch(function () { copyLink(); });
    else copyLink();
  }

  /* ---------- الربط ---------- */

  function bind() {
    $('prev').addEventListener('click', function () { hideSheets(); goPage(cur - 1); window.scrollTo({ top: 0 }); });
    $('next').addEventListener('click', function () { hideSheets(); goPage(cur + 1); window.scrollTo({ top: 0 }); });
    $('zoomin').addEventListener('click', function () { setScale(scale + 0.1); });
    $('themebtn').addEventListener('click', function () {
      applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });
    $('zoomout').addEventListener('click', function () { setScale(scale - 0.1); });

    $('menubtn').addEventListener('click', function () { openSheet('sheetmenu'); });
    $('toppg').addEventListener('click', function () {
      openSheet('sheetpage');
      var i = $('pageinput');
      i.value = '';
      setTimeout(function () { i.focus(); }, 80);
    });
    $('pagebtn').addEventListener('click', function () {
      openSheet('sheetpage');
      var i = $('pageinput');
      i.value = '';
      setTimeout(function () { i.focus(); }, 80);
    });
    $('pagego').addEventListener('click', function () {
      var v = parseInt($('pageinput').value, 10);
      if (v >= 1 && v <= PAGE_MAX) { hideSheets(); goPage(v, false, false); }
      else $('pageinput').focus();
    });
    $('pageinput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') $('pagego').click();
    });

    $('surahbtn').addEventListener('click', function () { openSheet('sheetsurah'); });
    $('juzbtn').addEventListener('click', function () { openSheet('sheetjuz'); });
    $('markbtn').addEventListener('click', function () { showMark(); openSheet('sheetmark'); });
    $('sharebtn').addEventListener('click', function () { syncShare(); openSheet('sheetshare'); });

    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('[data-close]')) { closeSheets(); return; }
      var b = t && t.closest ? t.closest('[data-page]') : null;
      if (b) {
        var p = parseInt(b.getAttribute('data-page'), 10);
        hideSheets();
        if (p >= 1 && p <= PAGE_MAX) { goPage(p, false, false); window.scrollTo({ top: 0, behavior: 'auto' }); }
      }
    });

    $('marksave').addEventListener('click', saveMark);
    $('markdel').addEventListener('click', function () {
      try { localStorage.removeItem('quran.mark'); } catch (e) {}
      showMark();
      flash('اتمسحت العلامة.');
    });
    $('markgo').addEventListener('click', function () {
      var m = getMark();
      if (!m) { flash('مفيش علامة محفوظة.'); return; }
      hideSheets();
      goPage(m.page, false, false);
      window.scrollTo({ top: 0, behavior: 'auto' });
    });

    $('sharemain').addEventListener('click', share);
    $('shcopy').addEventListener('click', copyLink);

    $('play').addEventListener('click', togglePlay);
    $('reciter').addEventListener('change', function () {
      rec = parseInt(this.value, 10) || 0;
      try { localStorage.setItem('quran.reciter', String(rec)); } catch (e) {}
      if (playing) playGi(gi);
    });

    $('dlall').addEventListener('click', downloadText);
    $('dlsurah').addEventListener('click', downloadSurahAudio);
    $('dlclear').addEventListener('click', clearDownload);

    /* السحب: شمال = الصفحة اللي بعدها، يمين = اللي قبلها */
    var x0 = null, y0 = null, stage = $('stage');
    stage.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      var dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      /* المصحف العربي: السحب لليمين = الصفحة اللي بعدها، وللشمال = اللي قبلها */
      goPage(dx > 0 ? cur + 1 : cur - 1);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }, { passive: true });

    document.addEventListener('keydown', function (e) {
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') goPage(cur + 1);
      else if (e.key === 'ArrowLeft') goPage(cur - 1);
      else if (e.key === ' ') { e.preventDefault(); togglePlay(); }
      else if (e.key === 'Escape') closeSheets();
    });

    window.addEventListener('popstate', function (e) {
      if (fromHistory) { fromHistory = false; return; }
      if (document.querySelector('.sheet.on')) { hideSheets(); return; }
      var st = e.state || {};
      var m = /#p=(\d+)/.exec(location.hash);
      var n = parseInt(st.p || (m ? m[1] : 0), 10);
      if (n >= 1 && n <= PAGE_MAX && n !== cur) {
        goPage(n, false, false);
        window.scrollTo({ top: 0 });
      }
    });

  }

  /* ---------- تقييم بالنجوم (محلي بالكامل، مفتاح مستقل لتطبيق القرآن) ---------- */
  function initRating() {
    var box = document.querySelector('[data-rate]'); if (!box) return;
    var KEY = 'quran:rating', saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (saved && saved.stars) return;
    box.hidden = false;
    var stars = box.querySelectorAll('[data-star]'),
        after = box.querySelector('[data-rate-after]'),
        thanks = box.querySelector('[data-rate-thanks]'),
        fb = box.querySelector('[data-rate-feedback]'),
        sh = box.querySelector('[data-rate-share]'),
        note = box.querySelector('[data-rate-note]'),
        saveBtn = box.querySelector('[data-rate-save]'),
        shareBtn = box.querySelector('[data-rate-share-btn]');
    function paint(n) {
      for (var i = 0; i < stars.length; i++) {
        stars[i].classList.toggle('on', parseInt(stars[i].getAttribute('data-star'), 10) <= n);
      }
    }
    for (var i = 0; i < stars.length; i++) {
      (function (s) {
        s.addEventListener('mouseenter', function () { paint(parseInt(s.getAttribute('data-star'), 10)); });
        s.addEventListener('click', function () {
          var n = parseInt(s.getAttribute('data-star'), 10);
          paint(n);
          try { localStorage.setItem(KEY, JSON.stringify({ stars: n, ts: Date.now() })); } catch (e) {}
          for (var k = 0; k < stars.length; k++) stars[k].disabled = true;
          after.hidden = false;
          thanks.textContent = n >= 4
            ? 'شكرًا لك! يسعدنا إن المصحف عجبك.'
            : 'شكرًا لك، ملاحظتك بتساعدنا نحسّن التطبيق.';
          if (n >= 4) sh.hidden = false; else fb.hidden = false;
        });
      })(stars[i]);
    }
    if (saveBtn) saveBtn.addEventListener('click', function () {
      var v = note && note.value ? note.value.slice(0, 500) : '';
      try {
        var o = JSON.parse(localStorage.getItem(KEY) || '{}');
        o.note = v; o.ts = Date.now();
        localStorage.setItem(KEY, JSON.stringify(o));
      } catch (e) {}
      saveBtn.textContent = '✓ اتحفظت';
      saveBtn.disabled = true;
    });
    if (shareBtn) shareBtn.addEventListener('click', function () {
      var url = location.origin + '/quran/';
      var data = { title: document.title, text: 'القرآن الكريم — مصحف كامل بالصوت وبدون إنترنت', url: url };
      if (navigator.share) { navigator.share(data).catch(function () {}); }
      else if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(function () { shareBtn.textContent = '✓ اتنسخ اللينك'; }).catch(function () {});
      }
    });
  }

  function init() {
    initRating();
    if (LOCAL) document.documentElement.classList.add('in-app');
    audio = $('audio');
    audio.addEventListener('ended', function () {
      if (!playing) return;
      if (gi + 1 < 6236) playGi(gi + 1);
      else { playing = false; setPlayBtn(); updateNow(); }
    });
    audio.addEventListener('error', function () {
      if (!playing) return;
      $('now').textContent = 'الصوت مش راضي يشتغل. اتأكد من الإنترنت أو جرّب قارئ تاني.';
      playing = false;
      setPlayBtn();
    });

    var start = 1;
    try {
      var qp = parseInt(localStorage.getItem('quran.page'), 10);
      if (qp >= 1 && qp <= PAGE_MAX) start = qp;
      var qr = parseInt(localStorage.getItem('quran.reciter'), 10);
      if (qr >= 0) rec = qr;
      var qs = parseFloat(localStorage.getItem('quran.scale'));
      if (qs >= 0.7 && qs <= 1.8) scale = qs;
    } catch (e) {}
    var m = /#p=(\d+)/.exec(location.hash);
    if (m) start = Math.max(1, Math.min(PAGE_MAX, parseInt(m[1], 10)));


    Promise.all([
      fetch(BASE + 'data/index.json?v=3').then(function (r) { return r.json(); }),
      fetch(BASE + 'data/hizb.json?v=1').then(function (r) { return r.json(); }).catch(function () { return { quarter: [] }; })
    ]).then(function (both) {
      var data = both[0];
      quarterStart = (both[1] && both[1].quarter) || [];
      idx = data;
      offsets = [];
      var acc = 0;
      for (var i = 0; i < idx.surahs.length; i++) { offsets.push(acc); acc += idx.surahs[i].ayat; }
      juzStart = [];
      for (var k = 0; k < idx.juz.length; k++) {
        juzStart.push(offsets[idx.juz[k][0] - 1] + idx.juz[k][1] - 1);
      }
      if (rec >= idx.reciters.length) rec = 0;
      fillIndexes();
      bind();
      showMark();
      goPage(start, false, false);
      layout();
      refreshOffline();
    }).catch(function () {
      $('offstat').textContent = 'مش قادر أحمّل بيانات المصحف. اتأكد من الإنترنت وجرّب تاني.';
    });

    window.addEventListener('resize', function () { layout(); });
    window.addEventListener('orientationchange', function () { setTimeout(layout, 250); });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/quran/sw.js', { scope: '/quran/' }).catch(function () {});
    }
  }

  /* ---------- البحث في النص (كله من الملفات المحفوظة في التطبيق) ---------- */
  var sIndex = null, sLoading = false, sWaiters = [];
  function normAr(s) {
    return s.replace(MARKS_G, '')
      .replace(/[\u0622\u0623\u0625\u0671\u0672\u0673]/g, '\u0627')
      .replace(/[\u0649\u0626]/g, '\u064A')
      .replace(/\u0624/g, '\u0648')
      .replace(/\u0629/g, '\u0647')
      .replace(/[\u0621\u0640]/g, '')
      .replace(/[^\u0621-\u064A\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function buildIndex(cb) {
    if (sIndex) { cb(); return; }
    sWaiters.push(cb);
    if (sLoading) return;
    sLoading = true;
    var out = [], n = 1;
    function batch() {
      if (n > PAGE_MAX) {
        out.sort(function (x, y) { return x.g - y.g; });
        sIndex = out; sLoading = false;
        var w = sWaiters; sWaiters = [];
        for (var i = 0; i < w.length; i++) w[i]();
        return;
      }
      var list = [], end = Math.min(PAGE_MAX, n + 39);
      for (; n <= end; n++) list.push(n);
      Promise.all(list.map(function (p) {
        return loadPageText(p).then(function (rows) {
          for (var k = 0; k < rows.length; k++) {
            var sq = rows[k][0], a = rows[k][1], t = rows[k][2];
            out.push({ g: offsets[sq - 1] + a - 1, s: sq, a: a, p: p, t: t, n: normAr(t) });
          }
        });
      })).then(batch).catch(batch);
    }
    batch();
  }
  var sBound = false;
  function openSearch() {
    openSheet('sheetsearch');
    var inp = $('qsearchinput');
    if (!sBound && inp) {
      sBound = true;
      inp.addEventListener('input', function () {
        if (!sIndex) { buildIndex(runSearch); return; }
        runSearch();
      });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (sIndex) runSearch(); } });
      var box = $('qsearchres');
      if (box) {
        box.addEventListener('click', function (e) {
          var b = e.target.closest ? e.target.closest('button[data-page]') : null;
          if (!b) return;
          e.stopPropagation();
          goHit(parseInt(b.getAttribute('data-g'), 10), parseInt(b.getAttribute('data-page'), 10));
        });
      }
    }
    if (inp && !inp.value) setTimeout(function () { try { inp.focus(); } catch (e) {} }, 120);
    if (!sIndex) $('qsearchhint').textContent = 'بجهّز الفهرس… لحظة واحدة.';
    buildIndex(function () {
      $('qsearchhint').textContent = 'البحث بيشتغل من غير إنترنت. مثال: الرحمن · الصبر · يوسف';
      if (inp && inp.value.trim()) runSearch();
    });
  }
  function runSearch() {
    var box = $('qsearchres');
    var q = normAr($('qsearchinput').value || '');
    if (!box) return;
    if (!q) { box.innerHTML = ''; return; }
    var words = q.split(' '), hits = [], i, k, ok;
    for (i = 0; i < sIndex.length && hits.length < 200; i++) {
      var it = sIndex[i];
      ok = true;
      for (k = 0; k < words.length; k++) {
        if (words[k] && it.n.indexOf(words[k]) === -1) { ok = false; break; }
      }
      if (ok) hits.push(it);
    }
    if (!hits.length) {
      box.innerHTML = '<p class="q-search-hint">مفيش نتايج لـ «' + esc($('qsearchinput').value) + '». جرّب كلمة أقصر.</p>';
      return;
    }
    var html = '';
    for (i = 0; i < hits.length; i++) {
      var h = hits[i], t = h.t;
      if (t.length > 150) t = t.slice(0, 150) + '…';
      html += '<button type="button" data-g="' + h.g + '" data-page="' + h.p + '">' +
        '<span class="qs-t">' + t + '</span>' +
        '<span class="qs-m">سورة ' + idx.surahs[h.s - 1].name + ' · آية ' + ar(h.a) + ' · صفحة ' + ar(h.p) + '</span></button>';
    }
    box.innerHTML = html;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function goHit(g, p) {
    hideSheets();
    goPage(p).then(function () {
      var tries = 0;
      (function find() {
        var el = document.querySelector('[data-g="' + g + '"]');
        if (!el && tries++ < 20) { setTimeout(find, 50); return; }
        if (!el) return;
        el.classList.add('q-hit');
        try { el.scrollIntoView({ block: 'center', behavior: 'auto' }); } catch (e) {}
        setTimeout(function () { el.classList.remove('q-hit'); }, 3000);
      })();
    });
  }
  if ($('searchbtn')) $('searchbtn').addEventListener('click', openSearch);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
