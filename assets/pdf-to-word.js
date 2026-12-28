/* Turn a PDF into an editable .docx inside the browser: text pages are rebuilt
   as paragraphs and tables, scanned pages are read with OCR on the device.
   Nothing is uploaded. */
(function () {
  'use strict';

  var MAX_BYTES = 20 * 1024 * 1024;
  var MAX_PAGES = 300;
  var MAX_OCR_PAGES = 20;
  var MIN_CHARS = 12;
  var DOCX_SRC = '../assets/vendor/docx.umd.js';
  var CORE_SRC = '../assets/pdf-to-word-core.js?v=3';
  var WORDS_SRC = '../assets/pdf-to-word-ar-words.js?v=3';

  /* ---- on-device OCR (loaded only when a page is a picture) ---- */
/* OCR for scanned pages, on the visitor's device. The recogniser is only
   downloaded when a page turns out to be a picture. */

  var BASE = '../assets/vendor/tesseract/';
  var worker = null;
  var workerLangs = '';
  var loading = null;

  function ensureLibrary() {
    if (window.Tesseract) return Promise.resolve();
    if (!loading) loading = loadScript(BASE + 'tesseract.min.js');
    return loading.then(function () {
      if (!window.Tesseract) throw new Error('The text recogniser did not load.');
    });
  }

  function ensureWorker(langs, onProgress) {
    return ensureLibrary().then(function () {
      if (worker && workerLangs === langs) return worker;
      var previous = worker ? worker.terminate() : Promise.resolve();
      worker = null;
      workerLangs = '';
      return previous.then(function () {
        return window.Tesseract.createWorker(langs, 1, {
          workerPath: BASE + 'worker.min.js',
          corePath: BASE + 'core',
          langPath: BASE + 'lang',
          gzip: true,
          logger: function (m) {
            if (onProgress && m && m.status) onProgress(m);
          }
        });
      }).then(function (w) {
        worker = w;
        workerLangs = langs;
        return w;
      });
    });
  }

  function renderPage(page, targetWidth) {
    var view = page.getViewport({ scale: 1 });
    var scale = Math.min(3, Math.max(1, targetWidth / view.width));
    var viewport = page.getViewport({ scale: scale });
    var canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return page.render({ canvasContext: ctx, viewport: viewport }).promise.then(function () {
      return canvas;
    });
  }

  function recognize(page, opts) {
    opts = opts || {};
    var langs = opts.langs || 'eng';
    var onProgress = opts.onProgress;
    return ensureWorker(langs, onProgress).then(function (w) {
      if (onProgress) onProgress({ status: 'reading the page' });
      return renderPage(page, opts.targetWidth || 2000).then(function (canvas) {
        return w.recognize(canvas).then(function (res) {
          var text = (res && res.data && res.data.text) || '';
          return { text: text, confidence: (res && res.data && res.data.confidence) || 0 };
        });
      });
    });
  }

  function dispose() {
    if (!worker) return Promise.resolve();
    var w = worker;
    worker = null;
    workerLangs = '';
    return w.terminate().catch(function () {});
  }

  var OCR = { recognize: recognize, dispose: dispose };

  var input = document.getElementById('file');
  var drop = document.getElementById('drop');
  var statusEl = document.getElementById('status');
  var btn = document.getElementById('go');
  var resultEl = document.getElementById('result');
  var bar = document.getElementById('bar');
  var barfill = document.getElementById('barfill');
  var file = null;
  var busy = false;
  var docxLib = null;
  var core = null;
  var vocabLoaded = false;
  var ocrLang = null;
  var ocrAsked = false;

  function t(en, ar) {
    return document.documentElement.getAttribute('dir') === 'rtl' ? ar : en;
  }
  function fmt(n) {
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
    if (n >= 1024) return (n / 1024).toFixed(0) + ' KB';
    return n + ' bytes';
  }
  function baseName(n) { return String(n || 'document').replace(/\.pdf$/i, ''); }
  function looksLikePdf(b) {
    return b && b.length > 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46;
  }
  function say(msg) { statusEl.textContent = msg; }
  function progress(p) {
    if (p === null) { bar.style.display = 'none'; barfill.style.width = '0'; return; }
    bar.style.display = 'block';
    barfill.style.width = Math.max(0, Math.min(100, p)) + '%';
  }

  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = '../assets/vendor/pdfjs/pdf.worker.min.js';
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('Could not load ' + src)); };
      document.head.appendChild(s);
    });
  }

  var ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

  function ensureCore() {
    if (core) return Promise.resolve(core);
    return loadScript(CORE_SRC).then(function () {
      core = window.PDF2WordCore;
      if (!core) throw new Error('The converter did not load.');
      return core;
    });
  }

  function ensureVocab() {
    if (vocabLoaded) return Promise.resolve();
    return loadScript(WORDS_SRC).then(function () {
      if (window.PDF2WORD_AR_WORDS && window.PDF2WordCore) {
        window.PDF2WordCore.setVocabulary(window.PDF2WORD_AR_WORDS);
      }
      vocabLoaded = true;
    }).catch(function () { vocabLoaded = true; });
  }

  function ensureOcr() {
    return Promise.resolve(OCR);
  }

  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  function reportSmokeBlob(blob, name) {
    if (!window.__CONVERTER_SMOKE__) return;
    blob.arrayBuffer().then(function (buffer) {
      var bytes = new Uint8Array(buffer).subarray(0, 8);
      var prefix = Array.prototype.map.call(bytes, function (value) {
        return ("0" + value.toString(16)).slice(-2);
      }).join('');
      var record = {
        kind: window.__CONVERTER_SMOKE_KIND__ || 'unknown',
        name: name,
        size: blob.size,
        firstBytesHex: prefix
      };
      var reader = new FileReader();
      reader.onload = function () {
        var data = String(reader.result || '');
        var comma = data.indexOf(',');
        if (comma < 0 || !window.Android || !window.Android.save) {
          var missing = 'Android save bridge was not available for the smoke result';
          console.error('CONVERTER_SMOKE_ERROR:' + missing);
          if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: 'error', kind: record.kind, message: missing }, window.location.origin);
          }
          return;
        }
        window.Android.save(data.substring(comma + 1), name, blob.type || 'application/octet-stream');
        window.__CONVERTER_SMOKE_RESULT__ = record;
        console.log('CONVERTER_SMOKE_RESULT:' + JSON.stringify(record));
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: 'result', kind: record.kind, record: record }, window.location.origin);
        }
      };
      reader.onerror = function () {
        var message = 'Could not read converted output for the smoke test';
        console.error('CONVERTER_SMOKE_ERROR:' + message);
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: 'error', kind: record.kind, message: message }, window.location.origin);
        }
      };
      reader.readAsDataURL(blob);
    }).catch(function (error) {
      var message = error && error.message ? error.message : String(error);
      console.error('CONVERTER_SMOKE_ERROR:' + message);
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: 'error', kind: window.__CONVERTER_SMOKE_KIND__ || 'unknown', message: message }, window.location.origin);
      }
    });
  }

  function showDownload(blob, name, note) {
    reportSmokeBlob(blob, name);
    resultEl.innerHTML = '';
    var a = document.createElement('a');
    a.className = 'btn';
    a.href = '#';
    a.textContent = t('Download the Word file', 'نزّل ملف الـWord');
    a.addEventListener('click', function (ev) {
      ev.preventDefault();
      download(blob, name);
    });
    resultEl.appendChild(a);
    var p = document.createElement('p');
    p.className = 'meta';
    p.textContent = note;
    resultEl.appendChild(p);
    if (!window.__CONVERTER_SMOKE__) download(blob, name);
  }

  function fail(msg) {
    resultEl.innerHTML = '';
    var p = document.createElement('p');
    p.className = 'note';
    p.textContent = msg;
    resultEl.appendChild(p);
  }

  function defaultOcrLang() {
    /* one language reads far better than two: the Latin model turns Arabic
       shapes into stray Latin words when both are loaded together */
    return document.documentElement.getAttribute('dir') === 'rtl' ? 'ara' : 'eng';
  }

  function askOcrLanguage(count) {
    resultEl.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'ocrpick';
    var p = document.createElement('p');
    p.className = 'note';
    p.textContent = t(
      count + ' page' + (count === 1 ? ' is' : 's are') + ' a scan, so the letters have to be read from the picture. ' +
      'That happens here on your device and the reading model (a few MB) downloads once. ' +
      'Which language is the scan in?',
      count + ' صفحة صور مش نص، فالحروف لازم تتقري من الصورة. ده بيحصل على جهازك، ' +
      'وموديل القراءة (كام ميجا) بيتحمّل مرة واحدة. الصفحة بلغة إيه؟');
    wrap.appendChild(p);
    var sel = document.createElement('select');
    sel.id = 'ocrlang';
    var opts = [
      ['ara', t('Arabic', 'عربي')],
      ['eng', t('English', 'إنجليزي')],
      ['ara+eng', t('Both (a mixed document)', 'الاتنين (ملف مختلط)')]
    ];
    for (var i = 0; i < opts.length; i++) {
      var o = document.createElement('option');
      o.value = opts[i][0];
      o.textContent = opts[i][1];
      sel.appendChild(o);
    }
    sel.value = defaultOcrLang();
    wrap.appendChild(sel);
    var go = document.createElement('button');
    go.className = 'btn';
    go.type = 'button';
    go.textContent = t('Read the scan and make the file', 'اقرا الصفحة واعمل الملف');
    go.style.marginInlineStart = '10px';
    go.addEventListener('click', function () {
      ocrLang = sel.value;
      ocrAsked = true;
      convert();
    });
    wrap.appendChild(go);
    resultEl.appendChild(wrap);
    say(t('Ready. Press the button to read the scan.', 'جاهز. دوس الزرار عشان يقرا الصفحة.'));
  }

  async function convert() {
    if (busy) return;
    if (!file) {
      say(t('Choose a PDF first, then press again.', 'اختار ملف PDF الأول وبعدين دوس تاني.'));
      return;
    }
    busy = true;
    btn.disabled = true;
    resultEl.innerHTML = '';
    progress(0);

    try {
      if (file.size > MAX_BYTES) {
        fail(t('This file is ' + fmt(file.size) + '. The limit is 20 MB.',
               'الملف حجمه ' + fmt(file.size) + '. الحد الأقصى 20 ميجا.'));
        return;
      }
      var buf = await file.arrayBuffer();
      var bytes = new Uint8Array(buf);
      if (!looksLikePdf(bytes)) {
        fail(t('That is not a PDF file.', 'ده مش ملف PDF.'));
        return;
      }

      await ensureCore();
      say(t('Opening the PDF…', 'بيفتح الـPDF…'));
      var pdf;
      try {
        pdf = await window.pdfjsLib.getDocument({ data: bytes, isEvalSupported: false }).promise;
      } catch (e) {
        if (e && (e.name === 'PasswordException' || /password/i.test(e.message || ''))) {
          fail(t('This PDF has a password. Open it once in a reader that removes the password, then try again.',
                 'الملف عليه كلمة سر. افتحه مرة في برنامج بيشيل كلمة السر وجرب تاني.'));
          return;
        }
        fail(t('The PDF could not be opened. It may be damaged.', 'الملف مش بيتفتح. ممكن يكون تالف.'));
        return;
      }

      if (pdf.numPages > MAX_PAGES) {
        fail(t('This PDF has ' + pdf.numPages + ' pages. The limit is 300.',
               'الملف فيه ' + pdf.numPages + ' صفحة. الحد الأقصى 300.'));
        return;
      }

      if (!docxLib) {
        say(t('Loading the Word writer…', 'بيحمّل كاتب الـWord…'));
        await loadScript(DOCX_SRC);
        docxLib = window.docx;
        if (!docxLib) {
          fail(t('The Word writer did not load. Check the connection and try again.',
                 'كاتب الـWord مش اتحمل. اتأكد من النت وجرب تاني.'));
          return;
        }
      }

      var models = new Array(pdf.numPages);
      var scanned = [];
      var totalChars = 0;
      for (var n = 1; n <= pdf.numPages; n++) {
        say(t('Reading page ' + n + ' of ' + pdf.numPages + '…',
               'بيقرا صفحة ' + n + ' من ' + pdf.numPages + '…'));
        progress((n / pdf.numPages) * (scanned.length ? 35 : 85));
        var page = await pdf.getPage(n);
        var view = page.getViewport({ scale: 1 });
        var content = await page.getTextContent();
        var model = core.buildPage(content, { pageWidth: view.width });
        models[n - 1] = model;
        if (model.chars < 3) scanned.push(n); else totalChars += model.chars;
        page.cleanup();
        if (n % 5 === 0) await new Promise(function (r) { setTimeout(r, 0); });
      }

      if (scanned.length && !ocrAsked) {
        progress(null);
        askOcrLanguage(scanned.length);
        return;
      }

      if (scanned.length) {
        var toRead = scanned.slice(0, MAX_OCR_PAGES);
        await ensureOcr();
        for (var s = 0; s < toRead.length; s++) {
          var pn = toRead[s];
          say(t('Reading the scan on page ' + pn + ' of ' + pdf.numPages + '… (this takes a few seconds)',
                 'بيقرا الصفحة الممسوحة ' + pn + ' من ' + pdf.numPages + '… (بتاخد كام ثانية)'));
          progress(35 + (s / toRead.length) * 50);
          try {
            var sp = await pdf.getPage(pn);
            var res = await OCR.recognize(sp, {
              langs: ocrLang || defaultOcrLang(),
              onProgress: function (m) {
                if (m && m.status === 'recognizing text') {
                  say(t('Reading the scan on page ' + pn + '…',
                        'بيقرا الصفحة الممسوحة ' + pn + '…'));
                }
              }
            });
            sp.cleanup();
            var textModel = core.buildPageFromText(res.text, {});
            if (textModel.chars >= 3) {
              models[pn - 1] = textModel;
              totalChars += textModel.chars;
            }
          } catch (e) {
            /* one unreadable page should not lose the rest */
          }
        }
        await OCR.dispose();
      }

      if (totalChars < MIN_CHARS) {
        progress(null);
        fail(t('Nothing readable came out of this PDF, so there is no text to put in a Word file.',
               'مفيش نص مقروء طلع من الملف، فمفيش حاجة تتحط في ملف Word.'));
        return;
      }

      var allText = '';
      for (var m = 0; m < models.length; m++) {
        var mm = models[m];
        if (!mm) continue;
        for (var b = 0; b < mm.blocks.length; b++) {
          var blk = mm.blocks[b];
          allText += (blk.type === 'table' ? blk.rows.map(function (r) { return r.join(' '); }).join(' ') : blk.text) + '\n';
        }
      }
      if (ARABIC_RE.test(allText)) {
        say(t('Checking the Arabic letters…', 'بيتأكد من الحروف العربي…'));
        await ensureVocab();
      }
      core.setLigatureMode(core.looksLigatureBroken(allText));
      core.repairPages(models);

      say(t('Writing the Word file…', 'بيكتب ملف الـWord…'));
      progress(92);
      var blob = await core.buildDocx(models, docxLib, {});
      if (!blob) {
        progress(null);
        fail(t('No text came out of this PDF.', 'مفيش نص طلع من الملف ده.'));
        return;
      }
      progress(100);
      var ocrUsed = scanned.length ? Math.min(scanned.length, MAX_OCR_PAGES) : 0;
      var note = t('Converted ' + pdf.numPages + ' page' + (pdf.numPages === 1 ? '' : 's') + ' from ' + file.name + '.',
                   'اتحول ' + pdf.numPages + ' صفحة من ' + file.name + '.');
      if (ocrUsed) {
        note += ' ' + t(ocrUsed + ' of them were scans read with OCR: check the spelling on those pages.',
                        ocrUsed + ' صفحة منهم كانت صور واتقرت بـOCR: راجع الإملاء في الصفحات دي.');
      }
      if (scanned.length > MAX_OCR_PAGES) {
        note += ' ' + t((scanned.length - MAX_OCR_PAGES) + ' more scanned pages were left out.',
                        (scanned.length - MAX_OCR_PAGES) + ' صفحة ممسوحة كمان اتسابت برة.');
      }
      showDownload(blob, baseName(file.name) + '.docx', note);
      say(t('Done. Check the file before you use it.', 'خلص. راجع الملف قبل ما تستخدمه.'));
      setTimeout(function () { progress(null); }, 800);
    } catch (err) {
      progress(null);
      fail(t('Something went wrong: ' + (err && err.message ? err.message : 'unknown error'),
             'حصلت مشكلة: ' + (err && err.message ? err.message : 'خطأ غير معروف')));
    } finally {
      busy = false;
      btn.disabled = !file;
    }
  }

  function takeFile(f) {
    if (!f) return;
    if (f.size > MAX_BYTES) {
      file = null;
      btn.disabled = true;
      fail(t('This file is ' + fmt(f.size) + '. The limit is 20 MB.',
             'الملف حجمه ' + fmt(f.size) + '. الحد الأقصى 20 ميجا.'));
      return;
    }
    file = f;
    ocrAsked = false;
    ocrLang = null;
    resultEl.innerHTML = '';
    progress(null);
    say(t(f.name + ' · ' + fmt(f.size) + ' · ready', f.name + ' · ' + fmt(f.size) + ' · جاهز'));
    btn.disabled = false;
  }

  input.addEventListener('change', function () {
    takeFile(input.files && input.files[0]);
  });

  ['dragenter', 'dragover'].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); });
  });
  drop.addEventListener('drop', function (e) {
    var dt = e.dataTransfer;
    if (dt && dt.files && dt.files[0]) takeFile(dt.files[0]);
  });

  btn.addEventListener('click', convert);
})();
