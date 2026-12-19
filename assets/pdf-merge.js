/* Merge several PDF files into one, entirely in the browser. No upload. */
(function () {
  var files = [];          /* {name, bytes, size} */
  var input = document.getElementById('file');
  var list = document.getElementById('list');
  var status = document.getElementById('status');
  var result = document.getElementById('result');
  var btn = document.getElementById('merge');
  var clearBtn = document.getElementById('clear');
  var drop = document.getElementById('drop');

  function t(en, ar) {
    return document.documentElement.getAttribute('dir') === 'rtl' ? ar : en;
  }

  function fmt(n) {
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
    if (n >= 1024) return (n / 1024).toFixed(1) + ' KB';
    return n + ' bytes';
  }

  function render() {
    list.innerHTML = '';
    if (!files.length) {
      list.innerHTML = '<p class="empty">' + t('No files yet.', 'مفيش ملفات لسه.') + '</p>';
      btn.disabled = true;
      return;
    }
    btn.disabled = files.length < 2;
    files.forEach(function (f, i) {
      var row = document.createElement('div');
      row.className = 'row';
      var name = document.createElement('span');
      name.className = 'name';
      name.textContent = (i + 1) + '. ' + f.name;
      var size = document.createElement('span');
      size.className = 'size';
      size.textContent = fmt(f.size);
      var up = document.createElement('button');
      up.type = 'button'; up.className = 'mini'; up.textContent = '\u2191';
      up.title = 'Move up'; up.disabled = i === 0;
      up.onclick = function () { var t = files[i - 1]; files[i - 1] = files[i]; files[i] = t; render(); };
      var down = document.createElement('button');
      down.type = 'button'; down.className = 'mini'; down.textContent = '\u2193';
      down.title = 'Move down'; down.disabled = i === files.length - 1;
      down.onclick = function () { var t = files[i + 1]; files[i + 1] = files[i]; files[i] = t; render(); };
      var del = document.createElement('button');
      del.type = 'button'; del.className = 'mini'; del.textContent = '\u00d7';
      del.title = 'Remove';
      del.onclick = function () { files.splice(i, 1); render(); };
      row.appendChild(name); row.appendChild(size);
      row.appendChild(up); row.appendChild(down); row.appendChild(del);
      list.appendChild(row);
    });
  }

  function looksLikePdf(bytes) {
    return bytes.length > 4 && bytes[0] === 0x25 && bytes[1] === 0x50 &&
           bytes[2] === 0x44 && bytes[3] === 0x46;   /* %PDF */
  }

  function addFiles(fileList) {
    var items = Array.prototype.slice.call(fileList);
    var pending = items.length;
    var skipped = [];
    if (!pending) return;
    status.textContent = t('Reading ' + pending + ' file' + (pending === 1 ? '' : 's') + '...',
                           'بيقرا ' + pending + ' ملف...');
    items.forEach(function (f) {
      f.arrayBuffer().then(function (buf) {
        var bytes = new Uint8Array(buf);
        if (!looksLikePdf(bytes)) {
          skipped.push(f.name);
        } else {
          files.push({ name: f.name, bytes: bytes, size: bytes.length });
        }
        pending--;
        if (pending === 0) {
          var ready = files.length;
          var msgEn = ready + ' file' + (ready === 1 ? '' : 's') + ' ready.';
          var msgAr = ready + ' ملف جاهز.';
          if (skipped.length) {
            msgEn += ' Skipped, not a PDF: ' + skipped.join(', ') + '.';
            msgAr += ' اتخطى (مش PDF): ' + skipped.join('، ') + '.';
          }
          status.textContent = t(msgEn, msgAr);
          render();
        }
      }).catch(function () {
        pending--;
        skipped.push(f.name);
        if (pending === 0) {
          status.textContent = t('Could not read: ' + skipped.join(', ') + '.',
                                 'مقدرتش أقرا: ' + skipped.join('، ') + '.');
          render();
        }
      });
    });
  }

  function merge() {
    if (files.length < 2) return;
    var PDFDocument = PDFLib.PDFDocument;
    btn.disabled = true;
    status.textContent = t('Merging...', 'بيجمع...');
    result.innerHTML = '';
    PDFDocument.create().then(function (out) {
      var chain = Promise.resolve();
      var pages = 0;
      files.forEach(function (f, i) {
        chain = chain.then(function () {
          return PDFDocument.load(f.bytes).then(function (doc) {
            return out.copyPages(doc, doc.getPageIndices()).then(function (copied) {
              copied.forEach(function (p) { out.addPage(p); });
              pages += copied.length;
              status.textContent = t('Merging ' + (i + 1) + ' of ' + files.length + '...',
                                     'بيجمع ' + (i + 1) + ' من ' + files.length + '...');
            });
          });
        });
      });
      return chain.then(function () { return out.save(); }).then(function (bytes) {
        var blob = new Blob([bytes], { type: 'application/pdf' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = 'merged.pdf'; a.className = 'btn';
        a.textContent = t('Download merged.pdf (' + fmt(bytes.length) + ')',
                          'نزّل merged.pdf (' + fmt(bytes.length) + ')');
        result.appendChild(a);
        if (window.PTGate) window.PTGate.wire(a, [{ blob: blob, name: 'merged.pdf' }]);
        var note = document.createElement('p');
        note.className = 'meta';
        note.textContent = t(files.length + ' files, ' + pages + ' pages, ' + fmt(bytes.length) + ' in one PDF.',
                             files.length + ' ملف، ' + pages + ' صفحة، ' + fmt(bytes.length) + ' في PDF واحد.');
        result.appendChild(note);
        status.textContent = t('Done. The file was built on your device.', 'خلص. الملف اتبني على جهازك.');
        btn.disabled = false;
      });
    }).catch(function (e) {
      var msg = String(e && e.message || e);
      if (/encrypt|password/i.test(msg)) {
        status.textContent = t('One of the files is password protected. This tool cannot open encrypted PDFs.',
                               'واحد من الملفات محمي بكلمة سر. الأداة دي مش بتفتح ملفات مشفّرة.');
      } else {
        status.textContent = t('Could not merge: ' + msg, 'مقدرتش أجمع: ' + msg);
      }
      btn.disabled = false;
    });
  }

  input.addEventListener('change', function () { addFiles(input.files); input.value = ''; });
  btn.addEventListener('click', merge);
  clearBtn.addEventListener('click', function () {
    files = []; result.innerHTML = ''; status.textContent = t('Cleared.', 'اتفضّت.'); render();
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
  render();
  status.textContent = t('No files yet.', 'مفيش ملفات لسه.');
  window.addEventListener('langchange', function () {
    if (!files.length && !result.innerHTML) status.textContent = t('No files yet.', 'مفيش ملفات لسه.');
  });
})();
