/* Put page numbers and an optional watermark on a PDF, in the browser. No upload. */
(function () {
  var file = null;
  var input = document.getElementById('file');
  var drop = document.getElementById('drop');
  var status = document.getElementById('status');
  var result = document.getElementById('result');
  var go = document.getElementById('go');
  function notReady() {
    status.textContent = t('The file is still loading. Give it a moment, then press again.',
                           'الملف لسه بيتحمّل. استنى لحظة ودوس تاني.');
  }
  var goLabel = go.textContent;
  var LOADING_LABEL = t('Loading the file…', 'بيحمّل الملف...');

  var whereSel = document.getElementById('where');
  var formatSel = document.getElementById('format');
  var startEl = document.getElementById('start');
  var skipEl = document.getElementById('skipfirst');
  var sizeEl = document.getElementById('numsize');
  var wmText = document.getElementById('wmtext');
  var wmOpacity = document.getElementById('wmopacity');
  var PDFLib = window.PDFLib || {};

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
  function baseName(n) { return n.replace(/\.pdf$/i, ''); }

  function libMissing() {
    if (PDFLib && PDFLib.PDFDocument) return false;
    status.textContent = t('The PDF library did not load. Reload the page and try again.',
                           'مكتبة الـPDF مش اتحمّلت. اعمل تحديث للصفحة وجرب تاني.');
    return true;
  }

  function load(f) {
    if (!f) return;
    if (libMissing()) return;
    result.innerHTML = '';
    file = null; go.disabled = true;
    go.textContent = LOADING_LABEL;
    f.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf);
      if (!looksLikePdf(bytes)) {
        status.textContent = t('"' + f.name + '" is not a PDF file.', '"' + f.name + '" مش ملف PDF.');
        return;
      }
      file = { name: f.name, bytes: bytes };
      PDFLib.PDFDocument.load(bytes, { ignoreEncryption: false }).then(function (doc) {
        var n = doc.getPageCount();
        status.textContent = t(f.name + ' - ' + n + ' pages, ' + fmt(bytes.length) + '.',
                               f.name + ' - ' + n + ' صفحة، ' + fmt(bytes.length) + '.');
        go.disabled = false;
        go.textContent = goLabel;
      }).catch(function (e) {
        var msg = String((e && e.message) || e);
        status.textContent = /encrypt|password/i.test(msg)
          ? t('That PDF is locked with a password, so it cannot be opened here.',
              'الملف مقفول بكلمة سر، فمش ممكن يتفتح هنا.')
          : t('Could not read that file: ' + msg, 'مقدرتش اقرا الملف: ' + msg);
      });
    }).catch(function () {
      status.textContent = t('Could not read "' + f.name + '".', 'مقدرتش اقرا "' + f.name + '".');
    });
  }

  function run() {
    if (!file) { notReady(); return; }
    if (libMissing()) return;
    var PDFDocument = PDFLib.PDFDocument;
    var StandardFonts = PDFLib.StandardFonts;
    var rgb = PDFLib.rgb;
    var degrees = PDFLib.degrees;
    var margin = 36;
    var where = whereSel.value;
    var format = formatSel.value;
    var start = Math.max(0, parseInt(startEl.value, 10) || 1);
    var skipFirst = !!skipEl.checked;
    var numSize = Math.min(36, Math.max(6, parseInt(sizeEl.value, 10) || 11));
    var wm = (wmText.value || '').trim();
    var op = Math.min(1, Math.max(0.03, (parseInt(wmOpacity.value, 10) || 20) / 100));

    go.disabled = true;
    result.innerHTML = '';
    status.textContent = t('Writing...', 'بيكتب...');

    PDFDocument.load(file.bytes).then(function (doc) {
      return doc.embedFont(StandardFonts.Helvetica).then(function (font) {
        var pages = doc.getPages();
        var total = pages.length;
        pages.forEach(function (page, i) {
          var size = page.getSize();
          var W = size.width, H = size.height;
          var rot = ((page.getRotation().angle % 360) + 360) % 360;
          if (wm) {
            var ws = Math.min(W, H) / Math.max(4, wm.length * 0.55);
            var ww = font.widthOfTextAtSize(wm, ws);
            var wx = (W - ww * Math.cos(Math.PI / 4)) / 2;
            var wy = (H - ww * Math.sin(Math.PI / 4)) / 2;
            page.drawText(wm, {
              x: Math.max(8, wx), y: Math.max(8, wy), size: ws, font: font,
              color: rgb(0.45, 0.45, 0.5), opacity: op, rotate: degrees(45)
            });
          }
          if (skipFirst && i === 0) return;
          var label = format === 'of' ? (start + i - (skipFirst ? 1 : 0)) + ' / ' + (total - (skipFirst ? 1 : 0))
                                      : String(start + i - (skipFirst ? 1 : 0));
          var tw = font.widthOfTextAtSize(label, numSize);
          var x, y;
          if (where === 'br') { x = W - margin - tw; y = margin; }
          else if (where === 'bl') { x = margin; y = margin; }
          else if (where === 'tr') { x = W - margin - tw; y = H - margin - numSize; }
          else if (where === 'tl') { x = margin; y = H - margin - numSize; }
          else if (where === 'tc') { x = (W - tw) / 2; y = H - margin - numSize; }
          else { x = (W - tw) / 2; y = margin; }
          page.drawText(label, { x: x, y: y, size: numSize, font: font, color: rgb(0.25, 0.25, 0.3) });
        });
        return doc.save();
      });
    }).then(function (bytes) {
      var blob = new Blob([bytes], { type: 'application/pdf' });
      var url = URL.createObjectURL(blob);
      var name = baseName(file.name) + '-numbered.pdf';
      var a = document.createElement('a');
      a.href = url; a.download = name; a.className = 'btn';
      a.textContent = t('Download ' + name, 'نزّل ' + name);
      result.appendChild(a);
      var meta = document.createElement('span');
      meta.className = 'meta';
      meta.style.marginInlineStart = '12px';
      meta.textContent = fmt(bytes.length);
      result.appendChild(meta);
      status.textContent = t('Done. ' + (file.bytes.length ? '' : '') + 'The numbers are on the pages.',
                             'خلص. الأرقام اتحطت على الصفحات.');
      go.disabled = false;
    }).catch(function (e) {
      go.disabled = false;
      status.textContent = t('Could not write the file: ' + ((e && e.message) || e),
                             'مقدرتش أكتب الملف: ' + ((e && e.message) || e));
    });
  }

  input.addEventListener('change', function () { load(input.files[0]); input.value = ''; });
  go.addEventListener('click', run);
  if (drop) {
    ['dragenter', 'dragover'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); });
    });
    drop.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) load(e.dataTransfer.files[0]);
    });
  }
})();
