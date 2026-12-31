/* Make a PDF smaller, entirely in the browser. No upload.
 *
 * The pages are drawn by pdf.js onto a canvas and written back into a new
 * PDF as JPEG pictures. That is a real compression for scanned files and
 * picture-heavy files; for a text-only PDF it can come out no smaller, so
 * the page compares the two sizes and says so before the download. */
(function () {
  var file = null;
  var input = document.getElementById('file');
  var info = document.getElementById('info');
  var status = document.getElementById('status');
  var result = document.getElementById('result');
  var levelSel = document.getElementById('quality');
  var btn = document.getElementById('go');
  var drop = document.getElementById('drop');

  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = '../assets/vendor/pdfjs/pdf.worker.min.js';
  }

  /* dpi: how many pixels per inch the page is drawn at.
     q:   JPEG quality for the picture that goes into the new PDF. */
  var LEVELS = {
    high:   { dpi: 150, q: 0.82 },
    medium: { dpi: 110, q: 0.72 },
    small:  { dpi: 80,  q: 0.60 }
  };

  function t(en, ar) {
    return document.documentElement.getAttribute('dir') === 'rtl' ? ar : en;
  }
  function fmt(n) {
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
    if (n >= 1024) return (n / 1024).toFixed(0) + ' KB';
    return n + ' bytes';
  }
  function looksLikePdf(b) {
    return b.length > 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46;
  }
  function baseName(n) { return n.replace(/\.pdf$/i, ''); }
  function pct(before, after) {
    if (!before) return '';
    return Math.round(100 - after * 100 / before);
  }

  function fail(msg) {
    status.textContent = msg;
    btn.disabled = !file;
  }

  function addFile(list) {
    var f = list && list[0];
    if (!f) return;
    result.innerHTML = '';
    info.textContent = t('Reading the file...', 'بيقرا الملف...');
    btn.disabled = true;
    f.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf);
      if (!looksLikePdf(bytes)) {
        info.textContent = '';
        fail(t('"' + f.name + '" is not a PDF file.', '"' + f.name + '" مش ملف PDF.'));
        return;
      }
      file = { name: f.name, bytes: bytes, size: f.size || bytes.length };
      window.pdfjsLib.getDocument({ data: bytes.slice(0) }).promise.then(function (doc) {
        info.textContent = t(f.name + ' - ' + doc.numPages + ' pages, ' + fmt(file.size) + '.',
                             f.name + ' - ' + doc.numPages + ' صفحة، ' + fmt(file.size) + '.');
        status.textContent = t('Ready. Pick a level, then press Compress.',
                               'جاهز. اختار المستوى وبعدين دوس اضغط.');
        btn.disabled = false;
      }).catch(function (e) {
        file = null;
        info.textContent = '';
        var msg = String((e && e.message) || e);
        fail(/password/i.test(msg)
          ? t('That PDF is password protected. This tool cannot open an encrypted file.',
              'الملف ده محمي بكلمة سر. الأداة دي مش بتفتح ملفات مشفّرة.')
          : t('Could not read that file: ' + msg, 'مقدرتش أقرا الملف: ' + msg));
      });
    }).catch(function () {
      info.textContent = '';
      fail(t('Could not read "' + f.name + '".', 'مقدرتش أقرا "' + f.name + '".'));
    });
  }

  /* One page: draw it, turn it into a JPEG, keep its size in points. */
  function pageToJpeg(doc, pageNo, level) {
    return doc.getPage(pageNo).then(function (page) {
      var base = page.getViewport({ scale: 1 });          /* size in points */
      var viewport = page.getViewport({ scale: level.dpi / 72 });
      var canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      return page.render({ canvasContext: ctx, viewport: viewport }).promise.then(function () {
        return new Promise(function (resolve, reject) {
          canvas.toBlob(function (blob) {
            if (!blob) { reject(new Error('canvas produced no picture')); return; }
            blob.arrayBuffer().then(function (b) {
              canvas.width = canvas.height = 0;           /* free the memory */
              page.cleanup();
              resolve({ jpeg: new Uint8Array(b), w: base.width, h: base.height });
            }).catch(reject);
          }, 'image/jpeg', level.q);
        });
      });
    });
  }


  /* ---- target size: keep trying until the file fits ------------------ */
  var targetInput = document.getElementById('targetkb');

  function renderPages(doc, level, onPage) {
    var total = doc.numPages, pages = [], chain = Promise.resolve();
    for (var p = 1; p <= total; p++) {
      (function (pageNo) {
        chain = chain.then(function () {
          return pageToJpeg(doc, pageNo, level).then(function (pg) {
            pages.push(pg);
            if (onPage) onPage(pageNo, total);
          });
        });
      })(p);
    }
    return chain.then(function () { return pages; });
  }

  function buildFromPages(pages) {
    var PDFLib = window.PDFLib;
    if (!PDFLib) throw new Error('PDF library did not load');
    return PDFLib.PDFDocument.create().then(function (out) {
      var add = Promise.resolve();
      pages.forEach(function (pg) {
        add = add.then(function () {
          return out.embedJpg(pg.jpeg).then(function (img) {
            var page = out.addPage([pg.w, pg.h]);
            page.drawImage(img, { x: 0, y: 0, width: pg.w, height: pg.h });
          });
        });
      });
      return add.then(function () { return out.save({ useObjectStreams: true }); });
    });
  }

  function compressToTarget(targetBytes) {
    var ratio = targetBytes / file.size;
    var level = ratio > 0.7 ? { dpi: 150, q: 0.82 }
              : ratio > 0.4 ? { dpi: 110, q: 0.72 }
              : { dpi: 80, q: 0.6 };
    var best = null, bestSize = Infinity, met = false, attempt = 0, totalPages = 0;

    function run() {
      attempt++;
      status.textContent = attempt === 1
        ? t('Compressing towards your target...', 'بيضغط ناحية الحجم اللي طلبته...')
        : t('Trying a smaller version (attempt ' + attempt + ' of 4)...',
            'بنجرب نسخة أصغر (محاولة ' + attempt + ' من ٤)...');
      return window.pdfjsLib.getDocument({ data: file.bytes.slice(0) }).promise.then(function (doc) {
        totalPages = doc.numPages;
        return renderPages(doc, level, function (n, total) {
          status.textContent = t('Page ' + n + ' of ' + total + '...',
                                 'الصفحة ' + n + ' من ' + total + '...');
        }).then(buildFromPages);
      }).then(function (saved) {
        if (saved.length < bestSize) { best = saved; bestSize = saved.length; }
        met = saved.length <= targetBytes;
        if (met || attempt >= 4) return;
        var k = Math.sqrt(targetBytes / saved.length);
        var dpi = Math.max(42, Math.floor(level.dpi * Math.max(0.5, Math.min(0.88, k))));
        if (dpi >= level.dpi) dpi = Math.max(42, Math.floor(level.dpi * 0.7));
        level = { dpi: dpi, q: Math.max(0.45, level.q - 0.07) };
        return run();
      });
    }

    return run().then(function () {
      if (!best) throw new Error('no version could be built');
      var blob = new Blob([best], { type: 'application/pdf' });
      show(blob, totalPages, { target: targetBytes, met: met });
      btn.disabled = false;
    }).catch(function (e) {
      var msg = String((e && e.message) || e);
      status.textContent = /password/i.test(msg)
        ? t('That PDF is password protected, so it cannot be compressed here.',
            'الملف محمي بكلمة سر، فمش هينفع يتضغط هنا.')
        : t('Could not compress the file: ' + msg, 'مقدرتش أضغط الملف: ' + msg);
      btn.disabled = false;
    });
  }

  function compress() {
    if (!file) return;
    var targetKB = targetInput ? (parseInt(targetInput.value, 10) || 0) : 0;
    if (targetKB > 0) {
      btn.disabled = true;
      result.innerHTML = '';
      status.textContent = t('Opening the PDF...', 'بيفتح الملف...');
      compressToTarget(targetKB * 1024);
      return;
    }
    var level = LEVELS[levelSel.value] || LEVELS.medium;
    btn.disabled = true;
    result.innerHTML = '';
    status.textContent = t('Opening the PDF...', 'بيفتح الملف...');

    window.pdfjsLib.getDocument({ data: file.bytes.slice(0) }).promise.then(function (doc) {
      var total = doc.numPages;
      var pages = [];
      var chain = Promise.resolve();
      for (var p = 1; p <= total; p++) {
        (function (pageNo) {
          chain = chain.then(function () {
            return pageToJpeg(doc, pageNo, level).then(function (pg) {
              pages.push(pg);
              status.textContent = t('Page ' + pageNo + ' of ' + total + ' drawn...',
                                     'الصفحة ' + pageNo + ' من ' + total + '...');
            });
          });
        })(p);
      }
      return chain.then(function () {
        status.textContent = t('Building the new PDF...', 'بيجمّع الملف الجديد...');
        var PDFLib = window.PDFLib;
        if (!PDFLib) throw new Error('PDF library did not load');
        return PDFLib.PDFDocument.create().then(function (out) {
          var add = Promise.resolve();
          pages.forEach(function (pg) {
            add = add.then(function () {
              return out.embedJpg(pg.jpeg).then(function (img) {
                var page = out.addPage([pg.w, pg.h]);
                page.drawImage(img, { x: 0, y: 0, width: pg.w, height: pg.h });
              });
            });
          });
          return add.then(function () {
            return out.save({ useObjectStreams: true });
          });
        });
      }).then(function (saved) {
        var blob = new Blob([saved], { type: 'application/pdf' });
        show(blob, total);
        btn.disabled = false;
      });
    }).catch(function (e) {
      var msg = String((e && e.message) || e);
      status.textContent = /password/i.test(msg)
        ? t('That PDF is password protected, so it cannot be compressed here.',
            'الملف محمي بكلمة سر، فمش هينفع يتضغط هنا.')
        : t('Could not compress the file: ' + msg, 'مقدرتش أضغط الملف: ' + msg);
      btn.disabled = false;
    });
  }

  function show(blob, total, info) {
    var before = file.size;
    var after = blob.size;
    var saved = pct(before, after);
    var smaller = after < before;

    var row = document.createElement('div');
    row.className = 'row';

    /* When the rebuilt file came out bigger, the original is the smaller one:
       never offer the bigger file as a download, offer the original instead. */
    /* file is the picked file kept as { name, bytes, size }, not a Blob, so the
       original has to be wrapped in a real Blob before it gets a URL. */
    var offerBlob = smaller ? blob : new Blob([file.bytes], { type: 'application/pdf' });
    var offerName = smaller ? baseName(file.name) + '-smaller.pdf' : file.name;

    var a = document.createElement('a');
    a.className = 'btn';
    a.href = URL.createObjectURL(offerBlob);
    a.download = offerName;
    a.textContent = smaller
      ? t('Download the smaller PDF', 'نزّل الملف الأصغر')
      : t('Download the original file', 'نزّل الملف الأصلي');
    row.appendChild(a);
    if (window.PTGate) window.PTGate.wire(a, [{ blob: offerBlob, name: offerName }]);

    var meta = document.createElement('span');
    meta.className = 'size';
    meta.textContent = smaller
      ? t(fmt(before) + ' became ' + fmt(after) + ' (' + saved + '% less)',
          fmt(before) + ' بقت ' + fmt(after) + ' (وفّرت ' + saved + '٪)')
      : t(fmt(before) + ' became ' + fmt(after) + ', which is not smaller',
          fmt(before) + ' بقت ' + fmt(after) + '، يعني مش أصغر');
    row.appendChild(meta);
    result.appendChild(row);

    var note = document.createElement('p');
    note.className = 'meta';
    note.style.margin = '10px 0 0';
    if (smaller) {
      note.innerHTML = t('Done: ' + total + ' pages, built on your device.',
                         'خلص: ' + total + ' صفحة، اتعملت على جهازك.');
    } else {
      note.innerHTML = t('This file was already tighter than a picture of its pages, ' +
                         'so the rebuilt copy came out bigger and is not offered. ' +
                         'The original is the smaller file, and the button above downloads it ' +
                         'unchanged. Nothing left your device.',
                         'الملف ده أصغر أصلاً من إن صفحاته تتحول صور، فالنسخة اللي اتعملت ' +
                         'طلعت أكبر ومش معروضة للتحميل. الأصل هو الأصغر، والزرار اللي فوق ' +
                         'بينزّله زي ما هو. ومفيش حاجة خرجت من جهازك.');
    }
    result.appendChild(note);

    if (info && info.target) {
      var kbT = Math.round(info.target / 1024);
      var tgt = document.createElement('p');
      tgt.className = 'meta';
      tgt.style.margin = '8px 0 0';
      tgt.textContent = !smaller
        ? t('The file you loaded is already smaller than any copy this page can make, ' +
            'so the ' + kbT + ' KB target does not change anything: the original in your ' +
            'hands is the smallest file you have.',
            'الملف اللي حمّلته أصغر من أي نسخة الصفحة دي تقدر تعملها، فهدف ' + kbT +
            ' كيلو بايت مش بيغيّر حاجة: الأصل اللي في إيدك هو أصغر ملف عندك.')
        : info.met
        ? t(fmt(after) + ' fits your ' + kbT + ' KB target.',
            fmt(after) + ' دخل في ' + kbT + ' كيلو بايت اللي طلبتهم.')
        : t('The smallest version made here is ' + fmt(after) + ', still above ' + kbT +
            ' KB. This file is mostly text or pictures that are already compressed; a desktop ' +
            'compressor would go further only by lowering the resolution of the pictures inside it.',
            'أصغر نسخة وصلنالها ' + fmt(after) + '، ولسه أكبر من ' + kbT + ' كيلو بايت. ' +
            'الملف ده غالبًا نص أو صور مضغوطة أصلاً، واللي بيقلل الحجم أكتر هو تقليل دقة الصور جوه الملف.');
      result.appendChild(tgt);
    }

    status.textContent = smaller
      ? t('Done. ' + saved + '% smaller.', 'خلص. أصغر بنسبة ' + saved + '٪.')
      : t('The original is smaller, so that is what you get.',
          'الأصل أصغر، فالزرار بينزّل الأصل.');
  }

  input.addEventListener('change', function () { addFile(input.files); input.value = ''; });
  btn.addEventListener('click', compress);
  if (drop) {
    ['dragenter', 'dragover'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); });
    });
    drop.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files) addFile(e.dataTransfer.files);
    });
  }
  status.textContent = t('Choose a PDF to begin.', 'اختار ملف PDF للبداية.');
})();
