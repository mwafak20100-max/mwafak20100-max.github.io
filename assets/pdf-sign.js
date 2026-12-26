/* Put a signature on a page of a PDF, entirely in the browser. No upload. */
(function () {
  var file = null;
  var pdfDoc = null;
  var pageNum = 1;
  var vp = null;            /* viewport of the page as drawn */
  var sig = { x: 0.58, y: 0.80, w: 0.28 };   /* fractions of the drawn page */
  var sigData = null;       /* PNG data URL */
  var sigRatio = 3.5;       /* width / height of the signature picture */

  var input = document.getElementById('file');
  var drop = document.getElementById('drop');
  var canvas = document.getElementById('page');
  var wrap = document.getElementById('wrap');
  var over = document.getElementById('sig');
  var status = document.getElementById('status');
  var result = document.getElementById('result');
  var go = document.getElementById('go');
  function notReady() {
    status.textContent = t('The file is still loading. Give it a moment, then press again.',
                           'الملف لسه بيتحمّل. استنى لحظة ودوس تاني.');
  }
  var goLabel = go.textContent;
  var LOADING_LABEL = t('Loading the file…', 'بيحمّل الملف...');

  var prev = document.getElementById('prev');
  var next = document.getElementById('next');
  var pageInfo = document.getElementById('pageinfo');
  var widthRange = document.getElementById('sigwidth');
  var draw = document.getElementById('draw');
  var imgInput = document.getElementById('sigfile');
  var clearBtn = document.getElementById('clearsig');
  var PDFLib = window.PDFLib || {};

  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = '../assets/vendor/pdfjs/pdf.worker.min.js';
  }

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

  /* ---------- the drawing pad ---------- */
  var ctx = draw.getContext('2d');
  var drawing = false;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#111827';

  function padPoint(e) {
    var r = draw.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (draw.width / r.width), y: (e.clientY - r.top) * (draw.height / r.height) };
  }
  function padDown(e) {
    drawing = true;
    var p = padPoint(e);
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
    if (draw.setPointerCapture) { try { draw.setPointerCapture(e.pointerId); } catch (err) {} }
    e.preventDefault();
  }
  function padMove(e) {
    if (!drawing) return;
    var p = padPoint(e);
    ctx.lineTo(p.x, p.y); ctx.stroke();
    e.preventDefault();
  }
  function padUp() {
    if (!drawing) return;
    drawing = false;
    takeSignature();
  }
  draw.addEventListener('pointerdown', padDown);
  draw.addEventListener('pointermove', padMove);
  draw.addEventListener('pointerup', padUp);
  draw.addEventListener('pointerleave', padUp);
  draw.addEventListener('pointercancel', padUp);

  function takeSignature() {
    sigData = draw.toDataURL('image/png');
    sigRatio = draw.width / draw.height;
    place();
  }

  function clearPad() {
    ctx.clearRect(0, 0, draw.width, draw.height);
    sigData = null;
    over.removeAttribute('src');
    over.style.display = 'none';
  }

  imgInput.addEventListener('change', function () {
    var f = imgInput.files && imgInput.files[0];
    imgInput.value = '';
    if (!f) return;
    var url = URL.createObjectURL(f);
    var im = new Image();
    im.onload = function () {
      var c = document.createElement('canvas');
      c.width = im.naturalWidth; c.height = im.naturalHeight;
      var cx = c.getContext('2d');
      cx.drawImage(im, 0, 0);
      sigData = c.toDataURL('image/png');
      sigRatio = c.width / c.height;
      URL.revokeObjectURL(url);
      place();
      status.textContent = t('Picture ready. Drag it on the page and set its width.',
                             'الصورة جاهزة. اسحبها على الصفحة وظبط عرضها.');
    };
    im.onerror = function () {
      URL.revokeObjectURL(url);
      status.textContent = t('That file is not a picture the browser can open.',
                             'الملف ده مش صورة المتصفح يقدر يفتحها.');
    };
    im.src = url;
  });
  clearBtn.addEventListener('click', clearPad);

  /* ---------- the page preview ---------- */
  function place() {
    if (!vp) return;
    var w = Math.max(30, Math.min(600, vp.width * sig.w));
    var h = w / (sigRatio || 3.5);
    over.style.display = sigData ? 'block' : 'none';
    if (sigData) over.src = sigData;
    over.style.width = w + 'px';
    over.style.height = h + 'px';
    var left = sig.x * vp.width;
    var top = sig.y * vp.height;
    if (left + w > vp.width) left = Math.max(0, vp.width - w);
    if (top + h > vp.height) top = Math.max(0, vp.height - h);
    over.style.left = left + 'px';
    over.style.top = top + 'px';
    sig.x = left / vp.width;
    sig.y = top / vp.height;
  }

  function showPage(n) {
    return pdfDoc.getPage(n).then(function (page) {
      var base = page.getViewport({ scale: 1 });
      var s = Math.min(620 / base.width, 720 / base.height);
      vp = page.getViewport({ scale: s });
      canvas.width = Math.round(vp.width);
      canvas.height = Math.round(vp.height);
      wrap.style.width = canvas.width + 'px';
      wrap.style.height = canvas.height + 'px';
      return page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise.then(function () {
        pageInfo.textContent = t('Page ' + pageNum + ' of ' + pdfDoc.numPages,
                                 'صفحة ' + pageNum + ' من ' + pdfDoc.numPages);
        place();
      });
    });
  }

  prev.addEventListener('click', function () {
    if (!pdfDoc || pageNum <= 1) return;
    pageNum--; showPage(pageNum);
  });
  next.addEventListener('click', function () {
    if (!pdfDoc || pageNum >= pdfDoc.numPages) return;
    pageNum++; showPage(pageNum);
  });

  /* ---------- dragging the signature ---------- */
  var drag = null;
  over.addEventListener('pointerdown', function (e) {
    if (!sigData) return;
    var r = wrap.getBoundingClientRect();
    drag = { dx: e.clientX - r.left - parseFloat(over.style.left || '0'),
             dy: e.clientY - r.top - parseFloat(over.style.top || '0') };
    if (over.setPointerCapture) { try { over.setPointerCapture(e.pointerId); } catch (err) {} }
    e.preventDefault();
  });
  over.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var r = wrap.getBoundingClientRect();
    var w = over.offsetWidth, h = over.offsetHeight;
    var left = Math.min(Math.max(0, e.clientX - r.left - drag.dx), vp.width - w);
    var top = Math.min(Math.max(0, e.clientY - r.top - drag.dy), vp.height - h);
    over.style.left = left + 'px';
    over.style.top = top + 'px';
    sig.x = left / vp.width;
    sig.y = top / vp.height;
    e.preventDefault();
  });
  over.addEventListener('pointerup', function () { drag = null; });
  over.addEventListener('pointercancel', function () { drag = null; });

  widthRange.addEventListener('input', function () {
    sig.w = parseInt(widthRange.value, 10) / 100;
    place();
  });

  /* ---------- loading the PDF ---------- */
  function load(f) {
    if (!f) return;
    result.innerHTML = '';
    file = null; pdfDoc = null; go.disabled = true;
    go.textContent = LOADING_LABEL;
    f.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf);
      if (!looksLikePdf(bytes)) {
        status.textContent = t('"' + f.name + '" is not a PDF file.', '"' + f.name + '" مش ملف PDF.');
        return;
      }
      file = { name: f.name, bytes: bytes };
      window.pdfjsLib.getDocument({ data: bytes.slice(0) }).promise.then(function (pdf) {
        pdfDoc = pdf;
        pageNum = 1;
        return showPage(1).then(function () {
          status.textContent = t(f.name + ' - ' + pdf.numPages + ' pages, ' + fmt(bytes.length) + '.',
                                 f.name + ' - ' + pdf.numPages + ' صفحة، ' + fmt(bytes.length) + '.');
          go.disabled = false;
          go.textContent = goLabel;
        });
      }).catch(function (e) {
        var msg = String((e && e.message) || e);
        status.textContent = /password/i.test(msg)
          ? t('That PDF is locked with a password, so it cannot be opened here.',
              'الملف مقفول بكلمة سر، فمش ممكن يتفتح هنا.')
          : t('Could not read that file: ' + msg, 'مقدرتش اقرا الملف: ' + msg);
      });
    }).catch(function () {
      status.textContent = t('Could not read "' + f.name + '".', 'مقدرتش اقرا "' + f.name + '".');
    });
  }

  /* ---------- writing it into the PDF ---------- */
  function b64ToBytes(dataUrl) {
    var b64 = dataUrl.split(',')[1];
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function run() {
    if (!file || !pdfDoc || !vp) { notReady(); return; }
    if (!sigData) {
      status.textContent = t('Draw your signature first, or load a picture of it, then press again.',
                             'ارسم توقيعك الأول، أو حمّل صورة ليه، وبعدين دوس تاني.');
      return;
    }
    go.disabled = true;
    result.innerHTML = '';
    status.textContent = t('Writing the signature...', 'بيحط التوقيع...');
    var PDFDocument = PDFLib.PDFDocument;
    var w = over.offsetWidth, h = over.offsetHeight;
    var left = parseFloat(over.style.left || '0');
    var top = parseFloat(over.style.top || '0');
    /* viewport pixels -> PDF points, using the viewport transform itself */
    var m = vp.transform;                    /* [a b c d e f] */
    var det = m[0] * m[3] - m[1] * m[2];
    function toPdf(px, py) {
      var dx = px - m[4], dy = py - m[5];
      return [(m[3] * dx - m[2] * dy) / det, (m[0] * dy - m[1] * dx) / det];
    }
    var a = toPdf(left, top);
    var b = toPdf(left + w, top + h);
    var x = Math.min(a[0], b[0]);
    var y = Math.min(a[1], b[1]);
    var pw = Math.abs(b[0] - a[0]);
    var ph = Math.abs(b[1] - a[1]);
    if (!isFinite(x) || !isFinite(y) || !isFinite(pw) || !isFinite(ph) || pw < 1 || ph < 1) {
      go.disabled = false;
      status.textContent = t('Could not work out where the signature goes. Reload the page and try again.',
                             'مقدرتش أحسب مكان التوقيع. اعمل تحديث للصفحة وجرب تاني.');
      return;
    }

    PDFDocument.load(file.bytes, { ignoreEncryption: false }).then(function (doc) {
      return doc.embedPng(b64ToBytes(sigData)).then(function (png) {
        var page = doc.getPage(pageNum - 1);
        page.drawImage(png, { x: x, y: y, width: pw, height: ph });
        return doc.save();
      });
    }).then(function (bytes) {
      var blob = new Blob([bytes], { type: 'application/pdf' });
      var url = URL.createObjectURL(blob);
      var name = baseName(file.name) + '-signed.pdf';
      var link = document.createElement('a');
      link.href = url; link.download = name; link.className = 'btn';
      link.textContent = t('Download ' + name, 'نزّل ' + name);
      result.appendChild(link);
      var meta = document.createElement('span');
      meta.className = 'meta';
      meta.style.marginInlineStart = '12px';
      meta.textContent = fmt(bytes.length) + t(', page ' + pageNum, '، صفحة ' + pageNum);
      result.appendChild(meta);
      status.textContent = t('Done. The signature is on page ' + pageNum + '.',
                             'خلص. التوقيع على صفحة ' + pageNum + '.');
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
  window.addEventListener('langchange', function () {
    if (pdfDoc) pageInfo.textContent = t('Page ' + pageNum + ' of ' + pdfDoc.numPages,
                                         'صفحة ' + pageNum + ' من ' + pdfDoc.numPages);
  });
})();
