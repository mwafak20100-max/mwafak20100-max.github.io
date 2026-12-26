/* Rotate, reorder and delete pages of a PDF, entirely in the browser. No upload. */
(function () {
  var file = null;
  var items = [];          /* [{ i: source page index, delta: degrees }] */
  var baseRot = [];        /* the /Rotate each source page already has */
  var pageCount = 0;
  var loaded = false;
  var thumbs = {};         /* source index -> small canvas */
  var input = document.getElementById('file');
  var grid = document.getElementById('grid');
  var status = document.getElementById('status');
  var result = document.getElementById('result');
  var btn = document.getElementById('go');
  function notReady() {
    status.textContent = t('The file is still loading. Give it a moment, then press again.',
                           'الملف لسه بيتحمّل. استنى لحظة ودوس تاني.');
  }
  var goLabel = btn.textContent;
  var LOADING_LABEL = t('Loading the file…', 'بيحمّل الملف...');

  var resetBtn = document.getElementById('reset');
  var drop = document.getElementById('drop');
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
  function norm(d) { return ((d % 360) + 360) % 360; }

  /* draw one source thumbnail onto a card canvas, turned by delta */
  function paint(item, card) {
    var src = thumbs[item.i];
    var cv = card.querySelector('canvas');
    if (!src) return;
    var d = norm(item.delta);
    var swap = d === 90 || d === 270;
    var W = swap ? src.height : src.width;
    var H = swap ? src.width : src.height;
    cv.width = W; cv.height = H;
    var x = cv.getContext('2d');
    x.save();
    if (d === 90) { x.translate(W, 0); x.rotate(Math.PI / 2); }
    else if (d === 180) { x.translate(W, H); x.rotate(Math.PI); }
    else if (d === 270) { x.translate(0, H); x.rotate(-Math.PI / 2); }
    x.drawImage(src, 0, 0);
    x.restore();
  }

  function render() {
    grid.innerHTML = '';
    if (!loaded) return;
    if (!items.length) {
      grid.innerHTML = '<p class="empty">' + t('No pages left. Load the file again.', 'مفيش صفحات باقية. حمّل الملف تاني.') + '</p>';
      btn.disabled = true;
      return;
    }
    btn.disabled = false;
    items.forEach(function (item, k) {
      var card = document.createElement('div');
      card.className = 'pg';
      var box = document.createElement('div');
      box.className = 'thumb';
      box.appendChild(document.createElement('canvas'));
      var no = document.createElement('div');
      no.className = 'pgno';
      no.textContent = (k + 1) + ' / ' + items.length + (item.delta ? '  ' + norm(item.delta) + '\u00b0' : '');
      var ctrls = document.createElement('div');
      ctrls.className = 'ctrls';
      [['rl', '\u21ba', t('Turn left', 'لفّ شمال')],
       ['rr', '\u21bb', t('Turn right', 'لفّ يمين')],
       ['left', '\u2190', t('Move earlier', 'قدّم مكان')],
       ['right', '\u2192', t('Move later', 'أخّر مكان')],
       ['del', '\u00d7', t('Delete this page', 'امسح الصفحة دي')]].forEach(function (b) {
        var el = document.createElement('button');
        el.type = 'button'; el.className = 'mini'; el.textContent = b[1]; el.title = b[2];
        el.setAttribute('data-act', b[0]);
        el.onclick = function () { act(k, b[0]); };
        ctrls.appendChild(el);
      });
      card.appendChild(box); card.appendChild(no); card.appendChild(ctrls);
      grid.appendChild(card);
      paint(item, card);
    });
  }

  function act(k, what) {
    if (what === 'rl') items[k].delta = norm(items[k].delta - 90);
    else if (what === 'rr') items[k].delta = norm(items[k].delta + 90);
    else if (what === 'del') items.splice(k, 1);
    else if (what === 'left' && k > 0) { var a = items[k - 1]; items[k - 1] = items[k]; items[k] = a; }
    else if (what === 'right' && k < items.length - 1) { var b = items[k + 1]; items[k + 1] = items[k]; items[k] = b; }
    result.innerHTML = '';
    render();
    status.textContent = t(items.length + ' page' + (items.length === 1 ? '' : 's') + ' will go in the new file.',
                           items.length + ' صفحة هتدخل الملف الجديد.');
  }

  function load(f) {
    if (!f) return;
    items = []; thumbs = {}; grid.innerHTML = ''; result.innerHTML = '';
    loaded = false; file = null;
    f.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf);
      if (!looksLikePdf(bytes)) {
        status.textContent = t('"' + f.name + '" is not a PDF file.', '"' + f.name + '" مش ملف PDF.');
        return;
      }
      file = { name: f.name, bytes: bytes };
      btn.disabled = true;
      status.textContent = t('Reading the file...', 'بيقرا الملف...');
      PDFLib.PDFDocument.load(bytes, { ignoreEncryption: false }).then(function (doc) {
        var pages = doc.getPages();
        baseRot = pages.map(function (p) { return norm(p.getRotation().angle); });
        pageCount = pages.length;
        items = pages.map(function (p, i) { return { i: i, delta: 0 }; });
        loaded = true;
        status.textContent = t(f.name + ' - ' + items.length + ' pages, ' + fmt(bytes.length) + '.',
                               f.name + ' - ' + items.length + ' صفحة، ' + fmt(bytes.length) + '.');
        render();
        return window.pdfjsLib.getDocument({ data: bytes.slice(0) }).promise.then(function (pdf) {
          var small = items.length > 150;
          var chain = Promise.resolve();
          items.forEach(function (item, k) {
            chain = chain.then(function () {
              if (small) return;
              var n = item.i + 1;
              return pdf.getPage(n).then(function (page) {
                var v0 = page.getViewport({ scale: 1 });
                var s = Math.min(150 / v0.width, 200 / v0.height, 1);
                var v = page.getViewport({ scale: s });
                var cv = document.createElement('canvas');
                cv.width = Math.max(1, Math.round(v.width));
                cv.height = Math.max(1, Math.round(v.height));
                return page.render({ canvasContext: cv.getContext('2d'), viewport: v }).promise.then(function () {
                  thumbs[item.i] = cv;
                  var at = -1;
                  for (var q = 0; q < items.length; q++) { if (items[q].i === item.i) { at = q; break; } }
                  if (at > -1 && grid.children[at]) paint(items[at], grid.children[at]);
                });
              }).catch(function () {});
            });
          });
          return chain;
        });
      }).catch(function (e) {
        var msg = String((e && e.message) || e);
        grid.innerHTML = '';
        btn.disabled = true;
        status.textContent = /encrypt|password/i.test(msg)
          ? t('That PDF is locked with a password. This tool does not open locked files - unlock it first, then come back.',
              'الملف ده مقفول بكلمة سر. الأداة دي مش بتفتح الملفات المقفولة — افتحه الأول وبعدين ارجع.')
          : t('Could not read that file: ' + msg, 'مقدرتش أقرا الملف: ' + msg);
      });
    }).catch(function () {
      status.textContent = t('Could not read "' + f.name + '".', 'مقدرتش أقرا "' + f.name + '".');
    });
  }

  function save() {
    if (!file) { notReady(); return; }
    if (!items.length) {
      status.textContent = t('No pages left in the list. Load the file again.',
                             'مفيش صفحات باقية في اللستة. حمّل الملف تاني.');
      return;
    }
    var PDFDocument = PDFLib.PDFDocument;
    var degrees = PDFLib.degrees;
    btn.disabled = true;
    result.innerHTML = '';
    status.textContent = t('Building the new file...', 'بيبني الملف الجديد...');
    PDFDocument.load(file.bytes).then(function (src) {
      return PDFDocument.create().then(function (out) {
        return out.copyPages(src, items.map(function (x) { return x.i; })).then(function (copied) {
          copied.forEach(function (pg, k) {
            var base = pg.getRotation().angle;
            pg.setRotation(degrees(norm(base + items[k].delta)));
            out.addPage(pg);
          });
          return out.save().then(function (bytes) {
            var blob = new Blob([bytes], { type: 'application/pdf' });
            var url = URL.createObjectURL(blob);
            var name = baseName(file.name) + '-pages.pdf';
            var a = document.createElement('a');
            a.href = url; a.download = name; a.className = 'btn';
            a.textContent = t('Download ' + name, 'نزّل ' + name);
            result.appendChild(a);
            var meta = document.createElement('span');
            meta.className = 'meta';
            meta.style.marginInlineStart = '12px';
            meta.textContent = items.length + t(' pages, ', ' صفحة، ') + fmt(bytes.length);
            result.appendChild(meta);
            status.textContent = t('Done. ' + items.length + ' pages in the new file.', 'خلص. ' + items.length + ' صفحة في الملف الجديد.');
            btn.disabled = false;
          });
        });
      });
    }).catch(function (e) {
      btn.disabled = false;
      status.textContent = t('Could not build the file: ' + ((e && e.message) || e),
                             'مقدرتش أبني الملف: ' + ((e && e.message) || e));
    });
  }

  function resetAll() {
    var all = [];
    for (var q = 0; q < pageCount; q++) all.push({ i: q, delta: 0 });
    items = all;
    result.innerHTML = '';
    render();
    status.textContent = t('Back to the original order.', 'رجعت للترتيب الأصلي.');
  }

  input.addEventListener('change', function () { load(input.files[0]); input.value = ''; });
  btn.addEventListener('click', save);
  resetBtn.addEventListener('click', resetAll);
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
  render();
  window.addEventListener('langchange', function () { render(); });
})();
