/* Squeeze pictures under a size you choose, in the browser. No upload. */
(function () {
  var items = [];
  var input = document.getElementById('file');
  var drop = document.getElementById('drop');
  var list = document.getElementById('list');
  var status = document.getElementById('status');
  var result = document.getElementById('result');
  var go = document.getElementById('go');
  var clearBtn = document.getElementById('clear');
  var targetEl = document.getElementById('target');
  var urls = [];

  function t(en, ar) {
    return document.documentElement.getAttribute('dir') === 'rtl' ? ar : en;
  }
  function fmt(n) {
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
    if (n >= 1024) return (n / 1024).toFixed(0) + ' KB';
    return n + ' bytes';
  }
  function baseName(n) { return n.replace(/\.[^.]+$/, ''); }

  function render() {
    list.innerHTML = '';
    if (!items.length) {
      list.innerHTML = '<p class="empty">' + t('No pictures yet.', 'مفيش صور لسه.') + '</p>';
      go.disabled = true;
      return;
    }
    go.disabled = false;
    items.forEach(function (f, i) {
      var row = document.createElement('div');
      row.className = 'row';
      var name = document.createElement('span');
      name.className = 'name';
      name.textContent = (i + 1) + '. ' + f.name;
      var size = document.createElement('span');
      size.className = 'size';
      size.textContent = fmt(f.size);
      var del = document.createElement('button');
      del.type = 'button'; del.className = 'mini'; del.textContent = '\u00d7';
      del.onclick = function () { items.splice(i, 1); render(); };
      row.appendChild(name); row.appendChild(size); row.appendChild(del);
      list.appendChild(row);
    });
  }

  function addFiles(fileList) {
    var files = Array.prototype.slice.call(fileList);
    files.forEach(function (f) { items.push({ name: f.name, size: f.size, file: f }); });
    render();
    status.textContent = t(items.length + ' picture' + (items.length === 1 ? '' : 's') + ' ready.',
                           items.length + ' صورة جاهزة.');
  }

  function toBlob(canvas, q) {
    return new Promise(function (resolve) {
      canvas.toBlob(function (b) { resolve(b); }, 'image/jpeg', q);
    });
  }

  function squeeze(bmp, target) {
    var q = 0.92, scale = 1, tries = 0, last = null;
    function step() {
      var w = Math.max(1, Math.round(bmp.width * scale));
      var h = Math.max(1, Math.round(bmp.height * scale));
      var c = document.createElement('canvas');
      c.width = w; c.height = h;
      var x = c.getContext('2d');
      x.fillStyle = '#ffffff';
      x.fillRect(0, 0, w, h);
      x.drawImage(bmp, 0, 0, w, h);
      return toBlob(c, q).then(function (blob) {
        tries++;
        last = { blob: blob, w: w, h: h, q: q };
        if (blob && blob.size <= target) return last;
        if (tries >= 14) return last;
        if (q > 0.42) q = Math.max(0.4, q - 0.1);
        else scale = scale * 0.82;
        if (Math.round(bmp.width * scale) < 40) return last;
        return step();
      });
    }
    return step();
  }

  function run() {
    if (!items.length) return;
    var kb = parseInt(targetEl.value, 10) || 200;
    var target = Math.max(20, Math.min(20000, kb)) * 1024;
    go.disabled = true;
    result.innerHTML = '';
    var made = 0, bad = [], chain = Promise.resolve();
    items.forEach(function (f) {
      chain = chain.then(function () {
        return createImageBitmap(f.file).then(function (bmp) {
          return squeeze(bmp, target).then(function (out) {
            if (bmp.close) bmp.close();
            if (!out || !out.blob) { bad.push(f.name); return; }
            var url = URL.createObjectURL(out.blob);
            urls.push(url);
            var row = document.createElement('div');
            row.className = 'row';
            var a = document.createElement('a');
            a.href = url;
            a.download = baseName(f.name) + '-small.jpg';
            a.className = 'btn';
            a.textContent = t('Download ' + a.download, 'نزّل ' + a.download);
            var meta = document.createElement('span');
            meta.className = 'size';
            meta.textContent = fmt(f.size) + ' \u2192 ' + fmt(out.blob.size) +
              '  (' + out.w + ' x ' + out.h + ', ' + Math.round(out.q * 100) + '%)';
            row.appendChild(a); row.appendChild(meta);
            result.appendChild(row);
            made++;
            status.textContent = t('Done ' + made + ' of ' + items.length + '...',
                                   'خلصت ' + made + ' من ' + items.length + '...');
          });
        }).catch(function () { bad.push(f.name); });
      });
    });
    chain.then(function () {
      var msg = t('Finished: ' + made + ' picture' + (made === 1 ? '' : 's') + ' under ' + kb + ' KB.',
                  'خلص: ' + made + ' صورة تحت ' + kb + ' كيلو.');
      if (bad.length) msg += t(' Could not open: ' + bad.join(', ') + '.', ' مقدرتش أفتح: ' + bad.join('، ') + '.');
      status.textContent = msg;
      go.disabled = false;
    });
  }

  input.addEventListener('change', function () { addFiles(input.files); input.value = ''; });
  go.addEventListener('click', run);
  window.addEventListener('beforeunload', function () {
    urls.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) {} });
  });
  clearBtn.addEventListener('click', function () {
    urls.forEach(function (u) { try { URL.revokeObjectURL(u); } catch (e) {} });
    urls = [];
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
  window.addEventListener('langchange', function () { render(); });
})();
