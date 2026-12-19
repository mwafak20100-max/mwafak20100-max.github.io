/* Split a PDF into several files, entirely in the browser. No upload. */
(function () {
  var file = null;          /* {name, bytes} */
  var pageCount = 0;
  var input = document.getElementById('file');
  var info = document.getElementById('info');
  var status = document.getElementById('status');
  var result = document.getElementById('result');
  var mode = document.getElementById('mode');
  var everyRow = document.getElementById('everyrow');
  var rangeRow = document.getElementById('rangerow');
  var every = document.getElementById('every');
  var ranges = document.getElementById('ranges');
  var btn = document.getElementById('split');
  var drop = document.getElementById('drop');
  var batch = [];            /* every part made in this run, for the download gate */

  function t(en, ar) {
    return document.documentElement.getAttribute('dir') === 'rtl' ? ar : en;
  }
  function fmt(n) {
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
    if (n >= 1024) return (n / 1024).toFixed(1) + ' KB';
    return n + ' bytes';
  }
  function looksLikePdf(b) {
    return b.length > 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46;
  }

  /* "1-3, 5, 8-10" -> [[1,3],[5,5],[8,10]] (1 based) or null with an error */
  function parseRanges(text, max) {
    var out = [], parts = text.split(',');
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].trim();
      if (!p) continue;
      var m = p.match(/^(\d+)\s*(?:-\s*(\d+))?$/);
      if (!m) return { error: p };
      var a = parseInt(m[1], 10);
      var b = m[2] ? parseInt(m[2], 10) : a;
      if (a < 1 || b < a || b > max) return { error: p };
      out.push([a, b]);
    }
    if (!out.length) return { error: text };
    return { ranges: out };
  }

  function plan() {
    if (!file) return null;
    if (mode.value === 'every') {
      var n = parseInt(every.value, 10);
      if (!n || n < 1) return null;
      var list = [];
      for (var s = 1; s <= pageCount; s += n) list.push([s, Math.min(s + n - 1, pageCount)]);
      return list;
    }
    var r = parseRanges(ranges.value, pageCount);
    return r.ranges || null;
  }

  function setFile(f) {
    file = f;
    pageCount = 0;
    result.innerHTML = '';
    info.textContent = t('Reading the file...', 'بيقرا الملف...');
    btn.disabled = true;
    PDFLib.PDFDocument.load(f.bytes).then(function (doc) {
      pageCount = doc.getPageCount();
      info.textContent = t(f.name + ' - ' + pageCount + ' pages.', f.name + ' - ' + pageCount + ' صفحة.');
      ranges.value = '1-' + pageCount;
      every.value = '10';
      status.textContent = t('Ready. Choose how to split, then press Split.', 'جاهز. اختار طريقة التقسيم وبعدين دوس Split.');
      btn.disabled = false;
    }).catch(function (e) {
      var msg = String(e && e.message || e);
      info.textContent = '';
      status.textContent = /encrypt|password/i.test(msg)
        ? t('That PDF is password protected. This tool cannot open encrypted PDFs.',
            'الملف ده محمي بكلمة سر. الأداة دي مش بتفتح ملفات مشفّرة.')
        : t('Could not read that file: ' + msg, 'مقدرتش أقرا الملف: ' + msg);
    });
  }

  function addFiles(list) {
    var f = list && list[0];
    if (!f) return;
    f.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf);
      if (!looksLikePdf(bytes)) {
        status.textContent = t('"' + f.name + '" is not a PDF file.', '"' + f.name + '" مش ملف PDF.');
        return;
      }
      setFile({ name: f.name, bytes: bytes });
    }).catch(function () {
      status.textContent = t('Could not read "' + f.name + '".', 'مقدرتش أقرا "' + f.name + '".');
    });
  }

  function split() {
    var list = plan();
    if (!file || !list || !list.length) {
      status.textContent = t('Check the page numbers: they have to be inside 1 to ' + pageCount + '.',
                             'راجع أرقام الصفحات: لازم تكون بين 1 و' + pageCount + '.');
      return;
    }
    btn.disabled = true;
    result.innerHTML = '';
    status.textContent = t('Splitting...', 'بيقسم...');
    var PDFDocument = PDFLib.PDFDocument;
    var base = file.name.replace(/\.pdf$/i, '');
    var chain = Promise.resolve();
    var made = 0;
    list.forEach(function (r, i) {
      chain = chain.then(function () {
        return PDFDocument.load(file.bytes).then(function (src) {
          return PDFDocument.create().then(function (out) {
            var idx = [];
            for (var p = r[0]; p <= r[1]; p++) idx.push(p - 1);
            return out.copyPages(src, idx).then(function (copied) {
              copied.forEach(function (pg) { out.addPage(pg); });
              return out.save();
            });
          });
        }).then(function (bytes) {
          var blob = new Blob([bytes], { type: 'application/pdf' });
          var url = URL.createObjectURL(blob);
          var row = document.createElement('div');
          row.className = 'row';
          var a = document.createElement('a');
          a.href = url;
          a.download = base + ' part ' + (i + 1) + '.pdf';
          a.className = 'btn';
          a.textContent = t('Download part ' + (i + 1), 'نزّل الجزء ' + (i + 1));
          batch.push({ blob: blob, name: base + ' part ' + (i + 1) + '.pdf' });
          if (window.PTGate) window.PTGate.wire(a, batch);
          var meta = document.createElement('span');
          meta.className = 'size';
          meta.textContent = t('pages ' + r[0] + '-' + r[1] + ', ' + fmt(bytes.length),
                               'صفحات ' + r[0] + '-' + r[1] + '، ' + fmt(bytes.length));
          row.appendChild(a);
          row.appendChild(meta);
          result.appendChild(row);
          made++;
          status.textContent = t('Splitting ' + made + ' of ' + list.length + '...',
                                 'بيقسم ' + made + ' من ' + list.length + '...');
        });
      });
    });
    chain.then(function () {
      status.textContent = t('Done: ' + made + ' files, built on your device.',
                             'خلص: ' + made + ' ملف، اتبنوا على جهازك.');
      btn.disabled = false;
    }).catch(function (e) {
      status.textContent = t('Could not split: ' + String(e && e.message || e),
                             'مقدرتش أقسم: ' + String(e && e.message || e));
      btn.disabled = false;
    });
  }

  input.addEventListener('change', function () { addFiles(input.files); input.value = ''; });
  btn.addEventListener('click', split);
  mode.addEventListener('change', function () {
    var everyMode = mode.value === 'every';
    everyRow.style.display = everyMode ? '' : 'none';
    rangeRow.style.display = everyMode ? 'none' : '';
  });
  if (drop) {
    ['dragenter', 'dragover'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); });
    });
    drop.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
    });
  }
  mode.dispatchEvent(new Event('change'));
  status.textContent = t('Choose a PDF to begin.', 'اختار ملف PDF للبداية.');
  window.addEventListener('langchange', function () {
    if (!file) status.textContent = t('Choose a PDF to begin.', 'اختار ملف PDF للبداية.');
    else if (!result.innerHTML) status.textContent = t('Ready. Choose how to split, then press Split.', 'جاهز. اختار طريقة التقسيم وبعدين دوس Split.');
  });
})();
