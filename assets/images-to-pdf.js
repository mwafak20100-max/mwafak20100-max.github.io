/* Put pictures into one PDF, entirely in the browser. No upload. */
(function () {
  var items = [];            /* {name, bytes, kind} kind = jpg | png | other */
  var input = document.getElementById('file');
  var list = document.getElementById('list');
  var status = document.getElementById('status');
  var result = document.getElementById('result');
  var btn = document.getElementById('go');
  var clearBtn = document.getElementById('clear');
  var sizeSel = document.getElementById('pagesize');
  var drop = document.getElementById('drop');

  function t(en, ar) {
    return document.documentElement.getAttribute('dir') === 'rtl' ? ar : en;
  }
  function fmt(n) {
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
    if (n >= 1024) return (n / 1024).toFixed(1) + ' KB';
    return n + ' bytes';
  }
  function kindOf(b) {
    if (b.length > 3 && b[0] === 0xFF && b[1] === 0xD8) return 'jpg';
    if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return 'png';
    return 'other';
  }

  function render() {
    list.innerHTML = '';
    if (!items.length) {
      list.innerHTML = '<p class="empty">' + t('No pictures yet.', 'مفيش صور لسه.') + '</p>';
      btn.disabled = true;
      return;
    }
    btn.disabled = false;
    items.forEach(function (f, i) {
      var row = document.createElement('div');
      row.className = 'row';
      var name = document.createElement('span');
      name.className = 'name';
      name.textContent = (i + 1) + '. ' + f.name;
      var size = document.createElement('span');
      size.className = 'size';
      size.textContent = fmt(f.bytes.length);
      var up = document.createElement('button');
      up.type = 'button'; up.className = 'mini'; up.textContent = '\u2191'; up.title = 'Move up';
      up.disabled = i === 0;
      up.onclick = function () { var x = items[i - 1]; items[i - 1] = items[i]; items[i] = x; render(); };
      var down = document.createElement('button');
      down.type = 'button'; down.className = 'mini'; down.textContent = '\u2193'; down.title = 'Move down';
      down.disabled = i === items.length - 1;
      down.onclick = function () { var x = items[i + 1]; items[i + 1] = items[i]; items[i] = x; render(); };
      var del = document.createElement('button');
      del.type = 'button'; del.className = 'mini'; del.textContent = '\u00d7'; del.title = 'Remove';
      del.onclick = function () { items.splice(i, 1); render(); };
      row.appendChild(name); row.appendChild(size);
      row.appendChild(up); row.appendChild(down); row.appendChild(del);
      list.appendChild(row);
    });
  }

  /* anything the browser can decode goes through a canvas to PNG */
  function toPng(bytes, type) {
    return new Promise(function (resolve, reject) {
      var blob = new Blob([bytes], { type: type });
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () {
        var canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        canvas.getContext('2d').drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        canvas.toBlob(function (out) {
          if (!out) { reject(new Error('the picture could not be converted')); return; }
          out.arrayBuffer().then(function (buf) { resolve(new Uint8Array(buf)); });
        }, 'image/png');
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('the picture could not be read')); };
      img.src = url;
    });
  }

  function addFiles(fileList) {
    var files = Array.prototype.slice.call(fileList);
    var pending = files.length;
    var skipped = [];
    if (!pending) return;
    status.textContent = t('Reading ' + pending + ' picture' + (pending === 1 ? '' : 's') + '...',
                           'بيقرا ' + pending + ' صورة...');
    /* Each picture keeps the place it was chosen in: a small file decodes
       faster than a big one, and finishing first must not move it up. */
    var slots = new Array(files.length);
    var flush = function () {
      slots.forEach(function (s) { if (s) items.push(s); });
      finishAdd(skipped);
    };
    files.forEach(function (f, idx) {
      f.arrayBuffer().then(function (buf) {
        var bytes = new Uint8Array(buf);
        var kind = kindOf(bytes);
        var done = function (b, k) {
          slots[idx] = { name: f.name, bytes: b, kind: k };
          pending--;
          if (pending === 0) flush();
        };
        if (kind === 'other') {
          toPng(bytes, f.type || 'image/png').then(function (png) { done(png, 'png'); })
            .catch(function () { skipped.push(f.name); pending--; if (pending === 0) flush(); });
        } else {
          done(bytes, kind);
        }
      }).catch(function () {
        skipped.push(f.name);
        pending--;
        if (pending === 0) flush();
      });
    });
  }

  function finishAdd(skipped) {
    var msg = t(items.length + ' picture' + (items.length === 1 ? '' : 's') + ' ready.',
                items.length + ' صورة جاهزة.');
    if (skipped.length) {
      msg += t(' Skipped: ' + skipped.join(', ') + '.', ' اتخطى: ' + skipped.join('، ') + '.');
    }
    status.textContent = msg;
    render();
  }

  function build() {
    if (!items.length) return;
    var PDFDocument = PDFLib.PDFDocument;
    var size = sizeSel.value;
    btn.disabled = true;
    result.innerHTML = '';
    status.textContent = t('Building the PDF...', 'بيبني الملف...');
    PDFDocument.create().then(function (doc) {
      var chain = Promise.resolve();
      items.forEach(function (f, i) {
        chain = chain.then(function () {
          var embed = f.kind === 'jpg' ? doc.embedJpg(f.bytes) : doc.embedPng(f.bytes);
          return embed.then(function (img) {
            var pw, ph, page;
            if (size === 'fit') {
              pw = img.width;
              ph = img.height;
            } else {
              var dims = size === 'a4' ? [595.28, 841.89] : (size === 'a4l' ? [841.89, 595.28] : [612, 792]);
              pw = dims[0]; ph = dims[1];
            }
            page = doc.addPage([pw, ph]);
            var scale = Math.min(pw / img.width, ph / img.height);
            var w = img.width * scale, h = img.height * scale;
            page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
            status.textContent = t('Picture ' + (i + 1) + ' of ' + items.length + '...',
                                   'الصورة ' + (i + 1) + ' من ' + items.length + '...');
          });
        });
      });
      return chain.then(function () { return doc.save(); }).then(function (bytes) {
        var blob = new Blob([bytes], { type: 'application/pdf' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = 'pictures.pdf'; a.className = 'btn';
        if (window.PTGate) window.PTGate.wire(a, [{ blob: blob, name: 'pictures.pdf' }]);
        a.textContent = t('Download pictures.pdf (' + fmt(bytes.length) + ')',
                          'نزّل pictures.pdf (' + fmt(bytes.length) + ')');
        result.innerHTML = '';
        result.appendChild(a);
        var note = document.createElement('p');
        note.className = 'meta';
        note.textContent = t(items.length + ' pictures, ' + items.length + ' pages, ' + fmt(bytes.length) + '.',
                             items.length + ' صورة، ' + items.length + ' صفحة، ' + fmt(bytes.length) + '.');
        result.appendChild(note);
        status.textContent = t('Done. The PDF was built on your device.', 'خلص. الملف اتبنى على جهازك.');
        btn.disabled = false;
      });
    }).catch(function (e) {
      status.textContent = t('Could not build the PDF: ' + String(e && e.message || e),
                             'مقدرتش أبني الملف: ' + String(e && e.message || e));
      btn.disabled = false;
    });
  }

  input.addEventListener('change', function () { addFiles(input.files); input.value = ''; });
  btn.addEventListener('click', build);
  clearBtn.addEventListener('click', function () {
    items = []; result.innerHTML = ''; status.textContent = t('Cleared.', 'اتفضّت.'); render();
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
  status.textContent = t('No pictures yet.', 'مفيش صور لسه.');
  window.addEventListener('langchange', function () {
    if (!items.length) { status.textContent = t('No pictures yet.', 'مفيش صور لسه.'); render(); }
  });
})();
