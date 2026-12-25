/* Remove background from a picture, entirely in the browser.
   Quality model: ORMBG (Apache-2.0) by schirrmacher, int8 ONNX build by
   onnx-community, downloaded from huggingface.co on first use.
   Fast model: U-2-Netp (Apache-2.0) by Xuebin Qin, ONNX build by
   BritishWerewolf, served from this site.
   Runtime: onnxruntime-web (MIT), loaded from a CDN on first use.
   Every licence above allows commercial use with attribution; the credit
   line in the page footer names each one.
   Nothing is uploaded: the picture is read, cut and re-encoded in this tab. */
(function () {
  'use strict';

  var root = document.documentElement;
  function isAr() { return root.getAttribute('dir') === 'rtl'; }

  var EN = {
    dropHint: 'Drop a picture here, paste it, or choose a file.',
    choose: 'Choose a picture',
    another: 'Another picture',
    download: 'Download PNG',
    stageModel: 'Downloading the model (first time only, about {mb} MB)…',
    stageWasm: 'Preparing the engine…',
    stageWork: 'Removing the background…',
    stageDone: 'Done in {s} s',
    stageDoneCache: 'Done in {s} s',
    scaled: 'The picture was {w} px wide, so it was scaled to {m} px before processing. The result is still sharp, and it takes less time and memory.',
    left: '{n} of {m} left today',
    limitHit: 'That is all {m} for today. The counter goes back to {m} at midnight, on your device. You can still use every other tool on the site.',
    errImage: 'This picture could not be opened. Try a JPG, PNG or WebP file.',
    errBig: 'That file is over 60 MB. Save it smaller first, or use a JPG, and try again.',
    errModel: 'The model did not load, so the picture was not cut. Check your connection, then tap Try again — the model is downloaded once and kept on your device after that.',
    retry: 'Try again',
    dlAll: 'Download all',
    batchLeft: '{n} more to go.',
    errRun: 'Something went wrong while removing the background. Try again, or with a smaller picture.',
    needImage: 'Choose a picture first.',
    bgTransparent: 'Transparent',
    bgColor: 'A colour',
    bgImage: 'A picture',
    pickColor: 'Background colour',
    pickImage: 'Background picture',
    resultReady: 'Ready. Download the PNG, or change the background first.',
    before: 'Before',
    after: 'After',
    modelFast: 'Fast · 4.6 MB',
    modelHq: 'High accuracy · 44 MB',
    modelNote: 'High accuracy is the better cut: 44 MB once, then it stays cached. Fast is 4.6 MB and about a second, lighter on a phone and on slow connections.',
    hintHq: 'Edges not clean? Switch to High accuracy above and run the picture again.',
    hintGpu: 'This device has no GPU acceleration, so the light model is the default here.',
    hintSlow: 'Your connection looks slow, so the light model is picked by default. You can switch to high accuracy whenever you want.'
  };

  var AR = {
    dropHint: 'اسحب صورة هنا، أو الصقها، أو اختار ملف.',
    choose: 'اختار صورة',
    another: 'صورة تانية',
    download: 'نزّل PNG',
    stageModel: 'بننزّل الموديل (أول مرة بس، حوالي {mb} ميجا)…',
    stageWasm: 'بنجهّز المحرّك…',
    stageWork: 'بنشيل الخلفية…',
    stageDone: 'خلصت في {s} ثانية',
    stageDoneCache: 'خلصت في {s} ثانية',
    scaled: 'الصورة كانت {w} بكسل، فصغّرناها لـ{m} بكسل قبل المعالجة. النتيجة لسه واضحة، وبتاخد وقت وذاكرة أقل.',
    left: 'باقي لك {n} من {m} النهاردة',
    limitHit: 'دي آخر {m} صور النهاردة. العدّاد بيرجع {m} من جديد بعد نص الليل، على جهازك. وباقي أدوات الموقع شغالة عادي.',
    errImage: 'الصورة دي مش بتتفتح. جرّب ملف JPG أو PNG أو WebP.',
    errBig: 'الملف أكبر من ٦٠ ميجا. صغّره الأول أو حوّله JPG وجرّب تاني.',
    errModel: 'الموديل ما اتحمّلش، فالصورة ما اتقصّتش. اتأكد من النت وبعدين دوس «جرّب تاني» — الموديل بيتنزّل مرة واحدة وبعدها بيتخزن على جهازك.',
    retry: 'جرّب تاني',
    dlAll: 'نزّل الكل',
    batchLeft: 'باقي {n}.',
    errRun: 'حصلت مشكلة وإحنا بنشيل الخلفية. جرّب تاني، أو بصورة أصغر.',
    needImage: 'اختار صورة الأول.',
    bgTransparent: 'شفافة',
    bgColor: 'لون',
    bgImage: 'صورة',
    pickColor: 'لون الخلفية',
    pickImage: 'صورة الخلفية',
    resultReady: 'جاهزة. نزّل الـPNG، أو غيّر الخلفية الأول.',
    before: 'قبل',
    after: 'بعد',
    modelFast: 'سريع · ٤٫٦ ميجا',
    modelHq: 'دقة أعلى · ٤٤ ميجا',
    modelNote: 'الدقة الأعلى هي القص الأحسن: ٤٤ ميجا مرة واحدة وبعدها بتفضل متخزنة. السريع ٤٫٦ ميجا وفي حوالي ثانية، أخف على الموبايل وعلى النت البطيء.',
    hintHq: 'الحواف مش نضيفة؟ حوّل على «دقة أعلى» فوق وشغّل الصورة تاني.',
    hintGpu: 'الجهاز ده مش بيدعم تسريع الرسوميات، عشان كده الموديل الخفيف هو الافتراضي هنا.',
    hintSlow: 'النت عندك باين إنه بطيء، عشان كده بنختار الموديل الخفيف افتراضيًا. تقدر تحوّل للدقة الأعلى وقت ما تحب.'
  };

  function t(key, vars) {
    var s = (isAr() ? AR : EN)[key] || key;
    if (vars) {
      for (var k in vars) {
        if (Object.prototype.hasOwnProperty.call(vars, k)) s = s.split('{' + k + '}').join(vars[k]);
      }
    }
    return s;
  }

  var DAILY_LIMIT = 5;
  var MAX_SIDE = 1600;      // pixels on the long side before processing
  var STORE_KEY = 'tl-bgrm-day';

  var MODELS = {
    fast: {
      url: '/assets/models/u2netp.onnx',
      size: 320,
      mean: [0.485, 0.456, 0.406],
      std: [0.229, 0.224, 0.225],
      bytes: 4574861,
      mb: 5
    },
    hq: {
      url: 'https://huggingface.co/onnx-community/ormbg-ONNX/resolve/main/onnx/model_quantized.onnx',
      size: 1024,
      mean: [0, 0, 0],
      std: [1, 1, 1],
      bytes: 44315205,
      mb: 44
    }
  };

  var ORT_VERSION = '1.20.1';
  var ORT_BASE = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@' + ORT_VERSION + '/dist/';

  var el = {
    drop: document.getElementById('bgdrop'),
    file: document.getElementById('bgfile'),
    status: document.getElementById('bgstatus'),
    bar: document.getElementById('bgbar'),
    barWrap: document.getElementById('bgbarwrap'),
    before: document.getElementById('bgbefore'),
    after: document.getElementById('bgafter'),
    afterWrap: document.getElementById('bgafterwrap'),
    beforeWrap: document.getElementById('bgbeforewrap'),
    pane: document.getElementById('bgpane'),
    actions: document.getElementById('bgactions'),
    again: document.getElementById('bgagain'),
    dl: document.getElementById('bgdl'),
    opts: document.getElementById('bgopts'),
    color: document.getElementById('bgcolor'),
    bgfile: document.getElementById('bgbgfile'),
    left: document.getElementById('bgleft'),
    quality: document.getElementById('bgquality'),
    hqNote: document.getElementById('bghqnote'),
    soft: document.getElementById('bgsoft'),
    pct: document.getElementById('bgpct'),
    list: document.getElementById('bglist'),
    dlAll: document.getElementById('bgdlall'),
    panes: document.getElementById('bgpanes')
  };

  if (!el.drop) return;

  var state = {
    ort: null,
    sessions: {},
    model: defaultModel(),
    image: null,        // {bitmap, w, h, name, scaledFrom}
    cut: null,          // {canvas, w, h} the cut-out with transparency
    bg: { type: 'transparent', color: '#ffffff', bitmap: null },
    busy: false,
    lastFile: null,     // kept so a failed load can be retried on the same picture
    retryMode: false,
    phase: '',
    soft: 0,           // 0 keeps the edge the model found
    queue: [],
    results: [],
    epTried: {},      // which engine the session was built with
    forceWasm: {}     // set after a GPU run fails, so the next try uses wasm
  };

  /* ---------- daily limit ---------- */

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function usedToday() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return 0;
      var o = JSON.parse(raw);
      if (!o || o.day !== todayKey()) return 0;
      return o.n | 0;
    } catch (e) { return 0; }
  }

  function bumpUsed() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ day: todayKey(), n: usedToday() + 1 }));
    } catch (e) {}
  }

  function showLeft() {
    var n = Math.max(0, DAILY_LIMIT - usedToday());
    if (el.left) el.left.textContent = t('left', { n: n, m: DAILY_LIMIT });
  }

  /* ---------- small helpers ---------- */

  function say(msg) {
    if (el.status) el.status.textContent = msg;
  }

  function progress(pct) {
    if (!el.barWrap || !el.bar) return;
    if (pct == null) { el.barWrap.style.display = 'none'; return; }
    el.barWrap.style.display = 'block';
    el.bar.style.width = Math.max(2, Math.min(100, pct)) + '%';
  }

  /* The download line: how much of the model has arrived, in numbers, so a
     slow phone shows movement instead of a still bar. */
  function downloadText(pct, mb) {
    if (!el.pct) return;
    if (pct == null) { el.pct.style.display = 'none'; el.pct.textContent = ''; return; }
    var got = Math.max(1, Math.round(mb * pct / 100));
    el.pct.style.display = 'block';
    el.pct.textContent = got + ' / ' + mb + ' MB (' + pct + '%)';
  }

  function hasGpu() { return !!(navigator.gpu && navigator.gpu.requestAdapter); }

  /* A device whose graphics chip cannot run the model pays for the attempt on
     every visit, so the failure is remembered and the engine is skipped from
     then on. */
  var NOGPU_KEY = 'tl-bgrm-nogpu';
  function gpuBlocked() {
    try { return localStorage.getItem(NOGPU_KEY) === '1'; } catch (e) { return false; }
  }
  function blockGpu() {
    try { localStorage.setItem(NOGPU_KEY, '1'); } catch (e) {}
  }

  function slowLink() {
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!c) return false;
    if (c.saveData) return true;
    return /^slow-2g$|^2g$|^3g$/.test(String(c.effectiveType || ''));
  }

  function defaultModel() {
    if (slowLink()) return 'fast';
    if (isPhone() && !hasGpu()) return 'fast';
    return 'hq';
  }

  function isPhone() {
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
      (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 820);
  }

  function canvasOf(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  /* ---------- runtime + model ---------- */

  function loadOrt() {
    if (state.ort) return Promise.resolve(state.ort);
    if (state.ortPromise) return state.ortPromise;
    state.ortPromise = import(ORT_BASE + 'ort.all.min.mjs').then(function (mod) {
      var ort = mod.env ? mod : (mod.default || mod);
      ort.env.wasm.wasmPaths = ORT_BASE;
      ort.env.wasm.numThreads = 1;
      ort.env.logLevel = 'error';
      state.ort = ort;
      return ort;
    }).catch(function (e) {
      state.ortPromise = null;   // let the next try load the engine again
      throw e;
    });
    return state.ortPromise;
  }

  function fetchWithProgress(url, onPct) {
    return fetch(url, { cache: 'force-cache' }).then(function (res) {
      if (!res.ok) throw new Error('http ' + res.status);
      var total = parseInt(res.headers.get('content-length') || '0', 10);
      if (!res.body || !total) return res.arrayBuffer();
      var reader = res.body.getReader();
      var chunks = [], got = 0;
      function pump() {
        return reader.read().then(function (r) {
          if (r.done) {
            var out = new Uint8Array(got), off = 0;
            for (var i = 0; i < chunks.length; i++) { out.set(chunks[i], off); off += chunks[i].length; }
            return out.buffer;
          }
          chunks.push(r.value); got += r.value.length;
          onPct(Math.round(got / total * 100));
          return pump();
        });
      }
      return pump();
    });
  }

  function getSession(name) {
    if (state.sessions[name]) return Promise.resolve(state.sessions[name]);
    var cfg = MODELS[name];
    say(t('stageModel', { mb: cfg.mb }));
    progress(0);
    return loadOrt().then(function (ort) {
      say(t('stageModel', { mb: cfg.mb }));
      return fetchWithProgress(cfg.url, function (p) { progress(p); downloadText(p, cfg.mb); }).then(function (buf) {
        downloadText(null);
        say(t('stageWasm'));
        // The quantised quality model runs on wasm; the light one can use the GPU.
        // The quantised quality model cannot run on WebGPU: the engine rejects
        // its MaxPool shape (ceil mode). It stays on wasm. The small model is
        // tried on the graphics chip first, and dropped back to wasm for good
        // if a run on it fails.
        var wantGpu = name === 'fast' && hasGpu() && !state.forceWasm[name] && !gpuBlocked();
        var eps = wantGpu ? ['webgpu', 'wasm'] : ['wasm'];
        state.epTried[name] = wantGpu ? 'webgpu' : 'wasm';
        function make(list) {
          return ort.InferenceSession.create(buf, {
            executionProviders: list,
            graphOptimizationLevel: 'all'
          });
        }
        return make(eps).catch(function (e) {
          if (eps.length > 1) return make(['wasm']);   // no usable GPU: plain wasm
          throw e;
        }).then(function (s) {
          state.sessions[name] = s;
          progress(null);
          return s;
        });
      });
    });
  }

  /* ---------- image handling ---------- */

  /* Data URLs, not blob: the site's Content-Security-Policy allows data: in
     img-src and blocks blob: there. */
  function readFile(file) {
    if (file && file.size > 60 * 1024 * 1024) return Promise.reject(new Error('toobig'));
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onerror = function () { reject(new Error('decode')); };
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          createImageBitmap(img).then(function (bm) {
            resolve({ bitmap: bm, w: bm.width, h: bm.height, name: file.name || 'picture' });
          }).catch(function () {
            resolve({ bitmap: img, w: img.naturalWidth, h: img.naturalHeight, name: file.name || 'picture' });
          });
        };
        img.onerror = function () { reject(new Error('decode')); };
        img.src = String(fr.result);
      };
      fr.readAsDataURL(file);
    });
  }

  function downscale(image) {
    var longSide = Math.max(image.w, image.h);
    if (longSide <= MAX_SIDE) return { bitmap: image.bitmap, w: image.w, h: image.h, scaledFrom: 0 };
    var k = MAX_SIDE / longSide;
    var w = Math.round(image.w * k), h = Math.round(image.h * k);
    var c = canvasOf(w, h);
    var ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image.bitmap, 0, 0, w, h);
    return { bitmap: c, w: w, h: h, scaledFrom: image.w };
  }

  function toInput(ort, bitmap, cfg) {
    var size = cfg.size;
    var w = bitmap.width || bitmap.w, h = bitmap.height || bitmap.h;
    var k = Math.min(size / w, size / h);
    var dw = Math.max(1, Math.round(w * k)), dh = Math.max(1, Math.round(h * k));
    var x0 = Math.round((size - dw) / 2), y0 = Math.round((size - dh) / 2);
    var c = canvasOf(size, size);
    var ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, size, size);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, w, h, x0, y0, dw, dh);
    var d = ctx.getImageData(0, 0, size, size).data;
    var n = size * size;
    var f = new Float32Array(3 * n);
    for (var i = 0; i < n; i++) {
      f[i] = (d[i * 4] / 255 - cfg.mean[0]) / cfg.std[0];
      f[n + i] = (d[i * 4 + 1] / 255 - cfg.mean[1]) / cfg.std[1];
      f[2 * n + i] = (d[i * 4 + 2] / 255 - cfg.mean[2]) / cfg.std[2];
    }
    return { tensor: new ort.Tensor('float32', f, [1, 3, size, size]), crop: { x: x0, y: y0, w: dw, h: dh } };
  }

  /* Drop the small islands the model leaves around a subject: on a plain
     studio background they show up as speckles after the cut. */
  function cleanMask(data, size, floor) {
    var N = size * size;
    var seen = new Uint8Array(N);
    var stack = new Int32Array(N);
    var minArea = Math.max(64, Math.round(N * 0.0012));
    for (var s = 0; s < N; s++) {
      if (seen[s] || data[s] <= floor) continue;
      var sp = 0, count = 0, idx = 0;
      stack[sp++] = s; seen[s] = 1;
      var members = [];
      while (sp > 0) {
        idx = stack[--sp];
        members.push(idx); count++;
        var x = idx % size, y = (idx - x) / size;
        if (x > 0 && !seen[idx - 1] && data[idx - 1] > floor) { seen[idx - 1] = 1; stack[sp++] = idx - 1; }
        if (x < size - 1 && !seen[idx + 1] && data[idx + 1] > floor) { seen[idx + 1] = 1; stack[sp++] = idx + 1; }
        if (y > 0 && !seen[idx - size] && data[idx - size] > floor) { seen[idx - size] = 1; stack[sp++] = idx - size; }
        if (y < size - 1 && !seen[idx + size] && data[idx + size] > floor) { seen[idx + size] = 1; stack[sp++] = idx + size; }
      }
      if (count < minArea) {
        for (var m = 0; m < members.length; m++) data[members[m]] = 0;
      }
    }
  }

  /* ---------- edge refinement ---------- */

  /* Separable box mean over a Float32 plane. Two running sums, so the cost
     does not grow with the radius. */
  function boxMean(src, w, h, r) {
    var tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    var k = 2 * r + 1, inv = 1 / k, x, y, sum, j;
    for (y = 0; y < h; y++) {
      var row = y * w;
      sum = 0;
      for (x = -r; x <= r; x++) sum += src[row + (x < 0 ? 0 : (x > w - 1 ? w - 1 : x))];
      for (x = 0; x < w; x++) {
        tmp[row + x] = sum * inv;
        var xa = x + r + 1; if (xa > w - 1) xa = w - 1;
        var xs = x - r; if (xs < 0) xs = 0;
        sum += src[row + xa] - src[row + xs];
      }
    }
    for (x = 0; x < w; x++) {
      sum = 0;
      for (j = -r; j <= r; j++) sum += tmp[(j < 0 ? 0 : (j > h - 1 ? h - 1 : j)) * w + x];
      for (y = 0; y < h; y++) {
        out[y * w + x] = sum * inv;
        var ya = y + r + 1; if (ya > h - 1) ya = h - 1;
        var ys = y - r; if (ys < 0) ys = 0;
        sum += tmp[ya * w + x] - tmp[ys * w + x];
      }
    }
    return out;
  }

  /* Guided filter (He, Sun and Tang): the mask is filtered with the picture
     itself as a guide, so the edge follows hair and fur instead of the soft
     blur the model leaves behind. */
  function guidedRefine(guide, alpha, w, h, r, eps) {
    var n = w * h, i;
    var mI = boxMean(guide, w, h, r), mp = boxMean(alpha, w, h, r);
    var ip = new Float32Array(n), ii = new Float32Array(n);
    for (i = 0; i < n; i++) { ip[i] = guide[i] * alpha[i]; ii[i] = guide[i] * guide[i]; }
    var mIp = boxMean(ip, w, h, r), mII = boxMean(ii, w, h, r);
    var a = new Float32Array(n), b = new Float32Array(n);
    for (i = 0; i < n; i++) {
      var varI = mII[i] - mI[i] * mI[i];
      var cov = mIp[i] - mI[i] * mp[i];
      var ai = cov / (varI + eps);
      a[i] = ai;
      b[i] = mp[i] - ai * mI[i];
    }
    var ma = boxMean(a, w, h, r), mb = boxMean(b, w, h, r);
    var out = new Float32Array(n);
    for (i = 0; i < n; i++) out[i] = ma[i] * guide[i] + mb[i];
    return out;
  }

  var lastAlpha = null, lastW = 0, lastH = 0, lastBitmap = null;

  function alphaCanvas(alpha, w, h) {
    var out = canvasOf(w, h);
    var ctx = out.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(lastBitmap, 0, 0, w, h);
    var od = ctx.getImageData(0, 0, w, h);
    for (var i = 0, n = w * h; i < n; i++) {
      var v = alpha[i];
      if (v < 0) v = 0; else if (v > 1) v = 1;
      od.data[i * 4 + 3] = (v * 255) | 0;
    }
    ctx.putImageData(od, 0, 0);
    return out;
  }

  /* Softness the visitor picks is a blur radius on the alpha plane, in
     pixels: 0 keeps the edge the model found. */
  function rebuildCut() {
    if (!lastAlpha) return null;
    var a = lastAlpha;
    if (state.soft > 0) a = boxMean(lastAlpha, lastW, lastH, Math.max(1, Math.round(state.soft * 3)));
    return alphaCanvas(a, lastW, lastH);
  }

  function cutOut(bitmap, maskData, size, w, h, crop) {
    if (!maskData || maskData.length !== size * size) throw new Error('mask');
    var mi = Infinity, ma = -Infinity, i, v;
    for (i = 0; i < maskData.length; i++) {
      v = maskData[i];
      if (v < mi) mi = v;
      if (v > ma) ma = v;
    }
    var range = (ma - mi) || 1;
    cleanMask(maskData, size, mi + range * 0.2);

    var m = canvasOf(size, size);
    var mctx = m.getContext('2d');
    var img = mctx.createImageData(size, size);
    for (i = 0; i < size * size; i++) {
      v = (maskData[i] - mi) / range;
      if (v < 0) v = 0; else if (v > 1) v = 1;
      v = v * v * (3 - 2 * v);                    // smoothstep
      v = (v - 0.07) / 0.86;                      // trim the faint halo
      if (v < 0.1) v = 0;                          // and the faint speckles
      else if (v > 1) v = 1;
      var g = v * 255;
      img.data[i * 4] = g; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = g; img.data[i * 4 + 3] = 255;
    }
    mctx.putImageData(img, 0, 0);

    var m2 = canvasOf(w, h);
    var m2ctx = m2.getContext('2d', { willReadFrequently: true });
    m2ctx.imageSmoothingQuality = 'high';
    m2ctx.drawImage(m, crop.x, crop.y, crop.w, crop.h, 0, 0, w, h);
    var alpha = m2ctx.getImageData(0, 0, w, h).data;

    var probe = canvasOf(w, h);
    var pctx = probe.getContext('2d', { willReadFrequently: true });
    pctx.drawImage(bitmap, 0, 0, w, h);
    var pd = pctx.getImageData(0, 0, w, h).data;
    var n2 = w * h;
    var a = new Float32Array(n2), g = new Float32Array(n2);
    for (i = 0; i < n2; i++) {
      a[i] = alpha[i * 4] / 255;
      g[i] = (0.299 * pd[i * 4] + 0.587 * pd[i * 4 + 1] + 0.114 * pd[i * 4 + 2]) / 255;
    }
    var refined = guidedRefine(g, a, w, h, 4, 1e-4);
    lastAlpha = refined; lastW = w; lastH = h; lastBitmap = bitmap;
    return rebuildCut();
  }

  /* ---------- compose with a background ---------- */

  function compose() {
    if (!state.cut) return null;
    var w = state.cut.width, h = state.cut.height;
    var c = canvasOf(w, h);
    var ctx = c.getContext('2d');
    if (state.bg.type === 'color') {
      ctx.fillStyle = state.bg.color || '#ffffff';
      ctx.fillRect(0, 0, w, h);
    } else if (state.bg.type === 'image' && state.bg.bitmap) {
      var bm = state.bg.bitmap;
      var k = Math.max(w / bm.width, h / bm.height);
      var dw = bm.width * k, dh = bm.height * k;
      ctx.drawImage(bm, (w - dw) / 2, (h - dh) / 2, dw, dh);
    }
    ctx.drawImage(state.cut, 0, 0);
    return c;
  }

  function paintAfter() {
    if (!state.cut) return;
    var c = compose();
    if (!el.after) return;
    el.after.width = c.width;
    el.after.height = c.height;
    el.after.getContext('2d').drawImage(c, 0, 0);
    el.afterWrap.style.display = 'block';
  }

  /* ---------- the run ---------- */

  function run(file, done) {
    var ok = false;
    if (state.busy) return;
    if (!file) { say(t('needImage')); return; }
    if (usedToday() >= DAILY_LIMIT) {
      say(t('limitHit', { m: DAILY_LIMIT }));
      return;
    }
    state.lastFile = file;
    state.retryMode = false;
    if (el.again) el.again.textContent = t('another');
    state.busy = true;
    el.actions.style.display = 'none';
    el.opts.style.display = 'none';
    el.panes.style.display = 'none';
    say(t('stageWork'));
    progress(null);

    var startedAt = 0, model = state.model;

    readFile(file).then(function (image) {
      state.image = image;
      var small = downscale(image);
      if (el.before) {
        el.before.width = small.w;
        el.before.height = small.h;
        el.before.getContext('2d').drawImage(small.bitmap, 0, 0, small.w, small.h);
        el.beforeWrap.style.display = 'block';
        el.panes.style.display = 'grid';
      }
      state.phase = 'load';
      return getSession(model).then(function (session) {
        var ort = state.ort;
        var cfg = MODELS[model];
        state.phase = 'run';
        say(t('stageWork'));
        startedAt = (performance && performance.now) ? performance.now() : Date.now();
        var input = toInput(ort, small.bitmap, cfg);
        var feeds = {};
        feeds[session.inputNames[0]] = input.tensor;
        var ran = session.run(feeds).catch(function (e) {
          if (state.epTried[model] !== 'webgpu') throw e;
          state.forceWasm[model] = true;          // this device's GPU cannot run it
          blockGpu();
          delete state.sessions[model];
          return getSession(model).then(function (s2) {
            var f2 = {};
            f2[s2.inputNames[0]] = input.tensor;
            session = s2;
            return s2.run(f2);
          });
        });
        return ran.then(function (out) {
          var mask = out[session.outputNames[0]].data;
          var cut = cutOut(small.bitmap, mask, cfg.size, small.w, small.h, input.crop);
          state.cut = cut;
          ok = true;
          var ended = (performance && performance.now) ? performance.now() : Date.now();
          var secs = Math.max(0.1, (ended - startedAt) / 1000);
          paintAfter();
          bumpUsed();
          showLeft();
          el.actions.style.display = 'flex';
          el.opts.style.display = 'block';
          if (el.dl) el.dl.style.display = '';
          el.again.textContent = t('another');
          state.retryMode = false;
          var msg = t('stageDone', { s: secs.toFixed(secs < 10 ? 1 : 0) });
          if (small.scaledFrom) {
            msg += ' ' + t('scaled', { w: small.scaledFrom, m: Math.max(small.w, small.h) });
          }
          say(msg + ' ' + t('resultReady'));
        });
      });
    }).catch(function (err) {
      var m = (err && err.message) || '';
      var loadFailed = state.phase === 'load' ||
        /http|fetch|import|module|wasm|session|model|onnx/i.test(m);
      if (m === 'decode' || m === 'bitmap') say(t('errImage'));
      else if (m === 'toobig') say(t('errBig'));
      else if (loadFailed) {
        say(t('errModel'));
        state.sessions[model] = null;   // a retry starts the model download again
        downloadText(null);
        state.retryMode = true;
      } else say(t('errRun'));
      el.actions.style.display = 'flex';
      if (el.dl) el.dl.style.display = 'none';
      if (el.again) el.again.textContent = state.retryMode ? t('retry') : t('another');
      if (window.console && console.warn) console.warn('remove-bg:', m);
    }).then(function () {
      state.busy = false;
      progress(null);
      if (done) done(ok ? state.cut : null, file);
    });
  }

  /* ---------- wiring ---------- */

  function takeFile(file) {
    takeFiles([file]);
  }

  /* A batch is worked through one picture at a time, so a phone never holds
     several full-size masks in memory at once. */
  function takeFiles(files) {
    if (!files || !files.length) return;
    if (usedToday() >= DAILY_LIMIT) { say(t('limitHit', { m: DAILY_LIMIT })); return; }
    var left = DAILY_LIMIT - usedToday(), list = [], i;
    for (i = 0; i < files.length && list.length < left; i++) list.push(files[i]);
    if (!list.length) { say(t('limitHit', { m: DAILY_LIMIT })); return; }
    if (files.length > left) say(t('limitHit', { m: DAILY_LIMIT }));
    state.results = [];
    renderResults();
    state.queue = list;
    pump();
  }

  function pump() {
    if (state.busy) return;
    var next = state.queue.shift();
    if (!next) { renderResults(); return; }
    if (state.queue.length) say(t('batchLeft', { n: state.queue.length }));
    run(next, function (cut, file) {
      if (cut) { state.results.push({ name: (file && file.name) || 'picture', canvas: cut }); renderResults(); }
      pump();
    });
  }

  function saveCanvas(canvas, name) {
    var base = (name || 'picture').replace(/\.[^.]+$/, '');
    canvas.toBlob(function (blob) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = base + '-no-background.png';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    }, 'image/png');
  }

  function renderResults() {
    if (!el.list) return;
    while (el.list.firstChild) el.list.removeChild(el.list.firstChild);
    var many = state.results.length > 1;
    el.list.style.display = many ? 'flex' : 'none';
    if (el.dlAll) el.dlAll.style.display = many ? '' : 'none';
    if (el.dlAll) el.dlAll.textContent = t('dlAll');
    if (!many) return;
    state.results.forEach(function (r) {
      var wrap = document.createElement('div');
      wrap.className = 'bgitem';
      var c = document.createElement('canvas');
      var k = Math.min(1, 120 / r.canvas.width);
      c.width = Math.round(r.canvas.width * k);
      c.height = Math.round(r.canvas.height * k);
      c.getContext('2d').drawImage(r.canvas, 0, 0, c.width, c.height);
      var cap = document.createElement('span');
      cap.textContent = r.name;
      cap.title = r.name;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn alt';
      b.textContent = t('download');
      b.addEventListener('click', function () { saveCanvas(r.canvas, r.name); });
      wrap.appendChild(c); wrap.appendChild(cap); wrap.appendChild(b);
      el.list.appendChild(wrap);
    });
  }

  if (el.file) {
    el.file.addEventListener('change', function () {
      var files = el.file.files;
      if (files && files.length) takeFiles(files);
      el.file.value = '';
    });
  }

  if (el.drop) {
    ['dragenter', 'dragover'].forEach(function (ev) {
      el.drop.addEventListener(ev, function (e) {
        e.preventDefault();
        el.drop.classList.add('over');
      });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      el.drop.addEventListener(ev, function (e) {
        e.preventDefault();
        el.drop.classList.remove('over');
      });
    });
    el.drop.addEventListener('drop', function (e) {
      var dt = e.dataTransfer;
      if (dt && dt.files && dt.files.length) takeFiles(dt.files);
    });
  }

  document.addEventListener('paste', function (e) {
    if (!e.clipboardData) return;
    var items = e.clipboardData.items || [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].type && items[i].type.indexOf('image/') === 0) {
        var f = items[i].getAsFile();
        if (f) { e.preventDefault(); takeFile(f); return; }
      }
    }
  });

  if (el.again) {
    el.again.addEventListener('click', function () {
      if (state.retryMode && state.lastFile) {
        run(state.lastFile);
        return;
      }
      if (el.file) el.file.click();
    });
  }

  if (el.dl) {
    el.dl.addEventListener('click', function () {
      var c = compose();
      if (!c) return;
      saveCanvas(c, state.image && state.image.name ? state.image.name : 'picture');
    });
  }

  if (el.dlAll) {
    el.dlAll.addEventListener('click', function () {
      var i = 0;
      (function next() {
        if (i >= state.results.length) return;
        var r = state.results[i++];
        saveCanvas(r.canvas, r.name);
        setTimeout(next, 500);
      })();
    });
  }

  function bindBgRadios() {
    var radios = document.querySelectorAll('input[name="bgbg"]');
    Array.prototype.forEach.call(radios, function (r) {
      r.addEventListener('change', function () {
        state.bg.type = r.value;
        if (el.color) el.color.parentNode.style.display = r.value === 'color' ? 'block' : 'none';
        if (el.bgfile) el.bgfile.parentNode.style.display = r.value === 'image' ? 'block' : 'none';
        paintAfter();
      });
    });
  }
  bindBgRadios();

  if (el.color) {
    el.color.addEventListener('input', function () {
      state.bg.type = 'color';
      state.bg.color = el.color.value;
      var r = document.querySelector('input[name="bgbg"][value="color"]');
      if (r) r.checked = true;
      paintAfter();
    });
  }

  if (el.bgfile) {
    el.bgfile.addEventListener('change', function () {
      var f = el.bgfile.files && el.bgfile.files[0];
      if (!f) return;
      readFile(f).then(function (im) {
        state.bg.type = 'image';
        state.bg.bitmap = im.bitmap;
        var r = document.querySelector('input[name="bgbg"][value="image"]');
        if (r) r.checked = true;
        paintAfter();
      }).catch(function () { say(t('errImage')); });
    });
  }

  if (el.quality) {
    el.quality.addEventListener('change', function () {
      state.model = el.quality.value === 'hq' ? 'hq' : 'fast';
    });
  }

  if (el.soft) {
    el.soft.addEventListener('input', function () {
      state.soft = Number(el.soft.value) || 0;
      if (!state.cut) return;
      state.cut = rebuildCut();
      paintAfter();
    });
  }

  function refreshTexts() {
    showLeft();
    if (el.again) el.again.textContent = t('another');
    if (el.dl) el.dl.textContent = t('download');
    if (el.quality) {
      el.quality.value = state.model;
      var o = el.quality.options;
      if (o[0]) o[0].textContent = t('modelFast');
      if (o[1]) o[1].textContent = t('modelHq');
    }
    if (el.dlAll) el.dlAll.textContent = t('dlAll');
    if (el.hqNote) {
      el.hqNote.textContent = t('modelNote') + (slowLink() ? ' ' + t('hintSlow') : (hasGpu() ? '' : ' ' + t('hintGpu')));
    }
  }
  window.addEventListener('langchange', refreshTexts);


  refreshTexts();
  say('');
})();
