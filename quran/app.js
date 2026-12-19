/* المصحف: صفحات مصحف المدينة بالصور، مع تلاوة آية آية والصفحة تتقلب مع الصوت.
   كل البيانات من ملفات على نفس الموقع: data/index.json و data/pages/N.json
   والصور pages/N.png. الصوت من everyayah.com (أو من السيرفر المحلي في تطبيق
   أندرويد، اللي بيحمّل الملف مرة واحدة ويخزنه على الجهاز). */
(function () {
  'use strict';

  var PAGE_MAX = 604;
  var BASE = '/quran/';
  var CACHE = 'quran-v1';
  var CDN = 'https://cdn.jsdelivr.net/gh/Five-Prayers/quran-pages@a04bc4e91149f01991c246101ca0343bf7ac69aa/quran_pages/';
  var LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  var AUDIO_BASE = LOCAL ? '/audio/' : 'https://everyayah.com/data/';

  var idx = null;          /* data/index.json */
  var offsets = [];        /* أول آية في كل سورة، بترتيب المصحف (0-based) */
  var texts = {};          /* نصوص الصفحات اللي اتفتحت */
  var cur = 1;             /* الصفحة الحالية */
  var gi = 0;              /* الآية الحالية في ترتيب المصحف (0-based) */
  var playing = false;
  var rec = 0;
  var zoom = 1;
  var busyDownload = false;

  var $ = function (id) { return document.getElementById(id); };
  var img, audio;

  function pad3(n) { return ('00' + n).slice(-3); }
  function surahOfGi(g) {
    var lo = 0, hi = 113;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (offsets[mid] <= g) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  }
  function ayaOfGi(g) { var s = surahOfGi(g); return g - offsets[s - 1] + 1; }

  /* ---------- الصفحة ---------- */

  function preload(n) {
    if (n < 1 || n > PAGE_MAX) return;
    var im = new Image();
    im.src = BASE + 'pages/' + n + '.png';
  }

  function loadPageText(n) {
    if (texts[n]) return Promise.resolve(texts[n]);
    return fetch(BASE + 'data/pages/' + n + '.json')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (list) { texts[n] = list; return list; })
      .catch(function () { return []; });
  }

  function goPage(n, keepPlaying) {
    n = Math.max(1, Math.min(PAGE_MAX, n | 0 || 1));
    cur = n;
    $('pgnum').value = n;
    $('pload').classList.add('on');
    img.onload = function () { $('pload').classList.remove('on'); };
    img.onerror = function () {
      /* لو الصورة مش موجودة على الموقع، بنجيبها من نسخة تانية */
      if (img.dataset.fallback) { $('pload').classList.remove('on'); return; }
      img.dataset.fallback = '1';
      img.src = CDN + n + '.png';
    };
    img.dataset.fallback = '';
    img.src = BASE + 'pages/' + n + '.png';
    img.alt = 'صفحة ' + n + ' من المصحف';
    loadPageText(n);
    preload(n + 1);
    preload(n - 1);
    try { localStorage.setItem('quran.page', String(n)); } catch (e) {}
    if (history.replaceState) history.replaceState(null, '', '#p=' + n);
    if (!keepPlaying) {
      /* المستخدم قلّب الصفحة بنفسه: نوقف التلاوة، والتشغيل يبدأ من أول آية في الصفحة الجديدة */
      if (playing) { audio.pause(); playing = false; setPlayBtn(); }
      try { audio.removeAttribute('src'); audio.load(); } catch (e) {}
      hideAyah();
    }
    return Promise.resolve();
  }

  function setZoom(z) {
    zoom = Math.max(1, Math.min(2.5, z));
    img.style.width = (zoom * 100) + '%';
    img.style.maxHeight = zoom === 1 ? '78vh' : 'none';
    $('stage').style.overflow = zoom === 1 ? 'hidden' : 'auto';
  }

  /* ---------- الآية والتلاوة ---------- */

  function hideAyah() {
    $('ayahbar').classList.add('empty');
  }

  function showAyah(g) {
    var s = surahOfGi(g), a = ayaOfGi(g);
    var page = idx.ayahPage[g];
    $('ayahref').textContent = 'سورة ' + idx.surahs[s - 1].name + ' — الآية ' + a + ' · صفحة ' + page;
    loadPageText(page).then(function (list) {
      var found = null;
      for (var i = 0; i < list.length; i++) {
        if (list[i][0] === s && list[i][1] === a) { found = list[i][2]; break; }
      }
      $('ayahtxt').textContent = found || '';
      $('ayahbar').classList.toggle('empty', !found);
    });
  }

  function audioUrl(g) {
    var s = surahOfGi(g), a = ayaOfGi(g);
    return AUDIO_BASE + idx.reciters[rec].dir + '/' + pad3(s) + pad3(a) + '.mp3';
  }

  function setPlayBtn() {
    var b = $('play');
    b.textContent = playing ? '⏸ إيقاف' : '▶ التلاوة';
    b.classList.toggle('on', playing);
    if (!playing) $('now').textContent = 'التلاوة بتشتغل من أول آية في الصفحة، والصفحة بتتقلب لوحدها.';
  }

  function playGi(g) {
    gi = g;
    var page = idx.ayahPage[g];
    if (page !== cur) goPage(page, true);   /* الصفحة تتقلب لوحدها مع الآية */
    showAyah(g);
    audio.src = audioUrl(g);
    var p = audio.play();
    if (p && p.catch) p.catch(function () { playing = false; setPlayBtn(); });
  }

  function firstGiOfPage(n) {
    var st = idx.pages[n - 1];
    var s = st[0], a = st[1];
    return offsets[s - 1] + a - 1;
  }

  function togglePlay() {
    if (!idx) return;
    if (playing) {
      audio.pause();
      playing = false;
      setPlayBtn();
      return;
    }
    playing = true;
    setPlayBtn();
    if (audio.src && !audio.ended) { audio.play(); return; }
    playGi(firstGiOfPage(cur));
  }

  /* ---------- التحميل من غير إنترنت ---------- */

  function openCache() {
    if (!('caches' in window)) return Promise.reject(new Error('no cache'));
    return caches.open(CACHE);
  }

  function putInCache(url, opts) {
    return openCache().then(function (c) {
      return fetch(url, opts).then(function (r) {
        if (r && (r.ok || r.type === 'opaque')) return c.put(url, r);
      }).catch(function () {});
    });
  }

  function countCachedPages() {
    if (!('caches' in window)) return Promise.resolve(0);
    return openCache().then(function (c) { return c.keys(); }).then(function (keys) {
      var n = 0;
      for (var i = 0; i < keys.length; i++) {
        if (keys[i].url.indexOf('/quran/pages/') !== -1) n++;
      }
      return n;
    }).catch(function () { return 0; });
  }

  function refreshOfflineStatus() {
    countCachedPages().then(function (n) {
      var el = $('offstat');
      if (n >= PAGE_MAX) el.textContent = 'كل الصفحات متاحة من غير إنترنت (٦٠٤ صفحة).';
      else if (n > 0) el.textContent = 'متاح من غير إنترنت: ' + n + ' صفحة من ٦٠٤. كمّل التحميل في أي وقت.';
      else el.textContent = 'الصفحات لسه مش متحملة. التحميل مرة واحدة وبيشتغل بعدها من غير نت.';
    });
  }

  function downloadAll() {
    if (busyDownload || !idx) return;
    busyDownload = true;
    var bar = $('dlbar'), fill = $('dlfill');
    bar.classList.add('on');
    $('dlall').textContent = 'بيتحمّل…';
    var next = 1, done = 0;

    function step() {
      if (next > PAGE_MAX) {
        busyDownload = false;
        $('dlall').textContent = 'حمّل كل الصفحات';
        fill.style.width = '100%';
        refreshOfflineStatus();
        return;
      }
      var n = next++;
      var jobs = [putInCache(BASE + 'pages/' + n + '.png'), putInCache(BASE + 'data/pages/' + n + '.json')];
      Promise.all(jobs).then(function () {
        done++;
        fill.style.width = Math.round(done / PAGE_MAX * 100) + '%';
        $('offstat').textContent = 'بيتحمّل: ' + done + ' صفحة من ٦٠٤…';
        step();
        step();
        step();   /* ٤ صفحات في نفس الوقت */
      });
    }
    step();
  }

  function clearDownload() {
    if (!('caches' in window)) return;
    caches.delete(CACHE).then(function () {
      $('dlfill').style.width = '0';
      $('dlbar').classList.remove('on');
      refreshOfflineStatus();
    });
  }

  /* ---------- الواجهة ---------- */

  function fillSelects() {
    var s = $('surah');
    var html = '<option value="">اختار السورة</option>';
    for (var i = 0; i < idx.surahs.length; i++) {
      html += '<option value="' + idx.surahs[i].page + '">' + idx.surahs[i].n + '. ' + idx.surahs[i].name + '</option>';
    }
    s.innerHTML = html;

    var j = $('juz');
    var jh = '<option value="">اختار الجزء</option>';
    for (var k = 0; k < idx.juz.length; k++) {
      var st = idx.juz[k];
      var g = offsets[st[0] - 1] + st[1] - 1;
      jh += '<option value="' + idx.ayahPage[g] + '">الجزء ' + (k + 1) + '</option>';
    }
    j.innerHTML = jh;

    var r = $('reciter');
    var rh = '';
    for (var m = 0; m < idx.reciters.length; m++) {
      rh += '<option value="' + m + '">' + idx.reciters[m].name + '</option>';
    }
    r.innerHTML = rh;
  }

  function bind() {
    $('prev').addEventListener('click', function () { goPage(cur - 1); });
    $('next').addEventListener('click', function () { goPage(cur + 1); });
    $('pgnum').addEventListener('change', function () { goPage(parseInt(this.value, 10) || 1); });
    $('surah').addEventListener('change', function () {
      if (this.value) { goPage(parseInt(this.value, 10)); this.value = ''; }
    });
    $('juz').addEventListener('change', function () {
      if (this.value) { goPage(parseInt(this.value, 10)); this.value = ''; }
    });
    $('play').addEventListener('click', togglePlay);
    $('reciter').addEventListener('change', function () {
      rec = parseInt(this.value, 10) || 0;
      try { localStorage.setItem('quran.reciter', String(rec)); } catch (e) {}
      if (playing) playGi(gi);
    });
    $('night').addEventListener('click', function () {
      var on = $('stage').classList.toggle('night');
      try { localStorage.setItem('quran.night', on ? '1' : '0'); } catch (e) {}
      this.textContent = on ? 'وضع نهاري' : 'وضع ليلي';
    });
    $('dlall').addEventListener('click', downloadAll);
    $('dlclear').addEventListener('click', clearDownload);

    /* تكبير وتصغير */
    var zIn = $('zoomin'), zOut = $('zoomout');
    if (zIn) zIn.addEventListener('click', function () { setZoom(zoom + 0.35); });
    if (zOut) zOut.addEventListener('click', function () { setZoom(zoom - 0.35); });

    /* السحب على الصفحة: شمال = اللي بعده، يمين = اللي قبله */
    var x0 = null, y0 = null;
    var stage = $('stage');
    stage.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      var dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy)) return;
      goPage(dx < 0 ? cur + 1 : cur - 1);
    }, { passive: true });

    window.addEventListener('hashchange', function () {
      var m = /#p=(\d+)/.exec(location.hash);
      if (m) {
        var n = parseInt(m[1], 10);
        if (n >= 1 && n <= PAGE_MAX && n !== cur) goPage(n);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === 'ArrowLeft') goPage(cur + 1);
      else if (e.key === 'ArrowRight') goPage(cur - 1);
      else if (e.key === ' ') { e.preventDefault(); togglePlay(); }
    });
  }

  function init() {
    img = $('pimg');
    audio = new Audio();
    audio.preload = 'none';

    audio.addEventListener('ended', function () {
      if (!playing) return;
      if (gi + 1 < 6236) playGi(gi + 1);
      else { playing = false; setPlayBtn(); }
    });
    audio.addEventListener('error', function () {
      if (!playing) return;
      $('now').textContent = 'الصوت مش راضي يشتغل. اتأكد من الإنترنت أو جرّب قارئ تاني.';
      playing = false;
      setPlayBtn();
    });
    audio.addEventListener('play', function () {
      $('now').textContent = 'التلاوة شغالة — ' + (idx ? idx.reciters[rec].name : '');
    });

    var start = 1;
    try {
      var qp = parseInt(localStorage.getItem('quran.page'), 10);
      if (qp >= 1 && qp <= PAGE_MAX) start = qp;
      var qr = parseInt(localStorage.getItem('quran.reciter'), 10);
      if (qr >= 0) rec = qr;
      if (localStorage.getItem('quran.night') === '1') {
        $('stage').classList.add('night');
        $('night').textContent = 'وضع نهاري';
      }
    } catch (e) {}
    var m = /#p=(\d+)/.exec(location.hash);
    if (m) start = parseInt(m[1], 10);

    fetch(BASE + 'data/index.json?v=2').then(function (r) { return r.json(); }).then(function (data) {
      idx = data;
      offsets = [];
      var acc = 0;
      for (var i = 0; i < idx.surahs.length; i++) { offsets.push(acc); acc += idx.surahs[i].ayat; }
      fillSelects();
      if (rec >= idx.reciters.length) rec = 0;
      $('reciter').value = String(rec);
      bind();
      goPage(start);
      refreshOfflineStatus();
    }).catch(function () {
      $('offstat').textContent = 'مش قادر أحمّل بيانات المصحف. اتأكد من الإنترنت وجرّب تاني.';
    });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/quran/sw.js', { scope: '/quran/' }).catch(function () {});
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
