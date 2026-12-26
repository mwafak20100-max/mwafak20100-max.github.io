/* Turn every page of a PDF into a picture, entirely in the browser. No upload. */
(function () {
  var file = null;
  var input = document.getElementById('file');
  var info = document.getElementById('info');
  var status = document.getElementById('status');
  var result = document.getElementById('result');
  var format = document.getElementById('format');
  var dpi = document.getElementById('dpi');
  var btn = document.getElementById('go');
  function notReady() {
    status.textContent = t('The file is still loading. Give it a moment, then press again.',
                           'الملف لسه بيتحمّل. استنى لحظة ودوس تاني.');
  }
  var goLabel = btn.textContent;
  var LOADING_LABEL = t('Loading the file…', 'بيحمّل الملف...');

  var drop = document.getElementById('drop');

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

  function addFiles(list) {
    var f = list && list[0];
    if (!f) return;
    f.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf);
      if (!looksLikePdf(bytes)) {
        status.textContent = t('"' + f.name + '" is not a PDF file.', '"' + f.name + '" مش ملف PDF.');
        return;
      }
      file = { name: f.name, bytes: bytes };
      result.innerHTML = '';
      info.textContent = t('Reading the file...', 'بيقرا الملف...');
      btn.disabled = true;
      window.pdfjsLib.getDocument({ data: bytes.slice(0) }).promise.then(function (doc) {
        info.textContent = t(f.name + ' - ' + doc.numPages + ' pages.', f.name + ' - ' + doc.numPages + ' صفحة.');
        status.textContent = t('Ready. Pick a format and a size, then press Convert.', 'جاهز. اختار الصيغة والمقاس وبعدين دوس Convert.');
        btn.disabled = false;
        btn.textContent = goLabel;
      }).catch(function (e) {
        info.textContent = '';
        btn.disabled = true;
        var msg = String(e && e.message || e);
        status.textContent = /password/i.test(msg)
          ? t('That PDF is password protected. This tool cannot open encrypted PDFs.',
              'الملف ده محمي بكلمة سر. الأداة دي مش بتفتح ملفات مشفّرة.')
          : t('Could not read that file: ' + msg, 'مقدرتش أقرا الملف: ' + msg);
      });
    }).catch(function () {
      status.textContent = t('Could not read "' + f.name + '".', 'مقدرتش أقرا "' + f.name + '".');
    });
  }

  function render() {
    if (!file) { notReady(); return; }
    var scale = parseInt(dpi.value, 10) / 72;
    var type = format.value === 'jpg' ? 'image/jpeg' : 'image/png';
    var ext = format.value === 'jpg' ? 'jpg' : 'png';
    var quality = format.value === 'jpg' ? 0.92 : undefined;
    btn.disabled = true;
    result.innerHTML = '';
    status.textContent = t('Opening the PDF...', 'بيفتح الملف...');
    window.pdfjsLib.getDocument({ data: file.bytes.slice(0) }).promise.then(function (doc) {
      var total = doc.numPages;
      var chain = Promise.resolve();
      var made = 0;
      for (var p = 1; p <= total; p++) {
        (function (pageNo) {
          chain = chain.then(function () {
            return doc.getPage(pageNo).then(function (page) {
              var viewport = page.getViewport({ scale: scale });
              var canvas = document.createElement('canvas');
              canvas.width = Math.floor(viewport.width);
              canvas.height = Math.floor(viewport.height);
              var ctx = canvas.getContext('2d');
              if (type === 'image/jpeg') {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
              }
              return page.render({ canvasContext: ctx, viewport: viewport }).promise.then(function () {
                return new Promise(function (resolve) {
                  canvas.toBlob(function (blob) {
                    var url = URL.createObjectURL(blob);
                    var row = document.createElement('div');
                    row.className = 'row';
                    var a = document.createElement('a');
                    a.href = url;
                    a.download = baseName(file.name) + ' page ' + pageNo + '.' + ext;
                    a.className = 'btn';
                    a.textContent = t('Download page ' + pageNo, 'نزّل الصفحة ' + pageNo);
                    var meta = document.createElement('span');
                    meta.className = 'size';
                    meta.textContent = canvas.width + ' x ' + canvas.height + ', ' + fmt(blob.size);
                    row.appendChild(a);
                    row.appendChild(meta);
                    result.appendChild(row);
                    made++;
                    status.textContent = t('Page ' + made + ' of ' + total + ' done.',
                                           'خلصت الصفحة ' + made + ' من ' + total + '.');
                    page.cleanup();
                    resolve();
                  }, type, quality);
                });
              });
            });
          });
        })(p);
      }
      return chain.then(function () {
        status.textContent = t('Done: ' + made + ' pictures, made on your device.',
                               'خلص: ' + made + ' صورة، اتعملت على جهازك.');
        btn.disabled = false;
      });
    }).catch(function (e) {
      status.textContent = t('Could not convert: ' + String(e && e.message || e),
                             'مقدرتش أحوّل: ' + String(e && e.message || e));
      btn.disabled = false;
    });
  }

  input.addEventListener('change', function () { addFiles(input.files); input.value = ''; });
  btn.addEventListener('click', render);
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
  status.textContent = t('Choose a PDF to begin.', 'اختار ملف PDF للبداية.');
  window.addEventListener('langchange', function () {
    if (!file) status.textContent = t('Choose a PDF to begin.', 'اختار ملف PDF للبداية.');
  });
})();
