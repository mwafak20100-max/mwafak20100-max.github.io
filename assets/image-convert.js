/* Convert pictures between JPG, PNG, WebP and BMP, entirely in the browser. */
(function () {
  var items = [];
  var input = document.getElementById('file');
  var list = document.getElementById('list');
  var status = document.getElementById('status');
  var result = document.getElementById('result');
  var btn = document.getElementById('go');
  var clearBtn = document.getElementById('clear');
  var fmtSel = document.getElementById('to');
  var quality = document.getElementById('quality');
  var qualityRow = document.getElementById('qualityrow');
  var drop = document.getElementById('drop');

  function t(en, ar) {
    return document.documentElement.getAttribute('dir') === 'rtl' ? ar : en;
  }
  function fmtSize(n) {
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
    if (n >= 1024) return (n / 1024).toFixed(1) + ' KB';
    return n + ' bytes';
  }

  /* a 24 bit BMP, bottom up, no compression */
  function bmpEncode(data, w, h) {
    var rowSize = Math.floor((24 * w + 31) / 32) * 4;
    var size = 54 + rowSize * h;
    var buf = new ArrayBuffer(size);
    var v = new DataView(buf);
    var u8 = new Uint8Array(buf);
    v.setUint8(0, 0x42); v.setUint8(1, 0x4D);
    v.setUint32(2, size, true);
    v.setUint32(10, 54, true);
    v.setUint32(14, 40, true);
    v.setInt32(18, w, true);
    v.setInt32(22, h, true);
    v.setUint16(26, 1, true);
    v.setUint16(28, 24, true);
    v.setUint32(34, rowSize * h, true);
    v.setUint32(38, 2835, true);
    v.setUint32(42, 2835, true);
    for (var y = 0; y < h; y++) {
      var src = (h - 1 - y) * w * 4;
      var dst = 54 + y * rowSize;
      for (var x = 0; x < w; x++) {
        u8[dst++] = data[src + 2];
        u8[dst++] = data[src + 1];
        u8[dst++] = data[src];
        src += 4;
      }
    }
    return new Blob([buf], { type: 'image/bmp' });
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
      size.textContent = fmtSize(f.size);
      var del = document.createElement('button');
      del.type = 'button'; del.className = 'mini'; del.textContent = '\u00d7'; del.title = 'Remove';
      del.onclick = function () { items.splice(i, 1); render(); };
      row.appendChild(name); row.appendChild(size); row.appendChild(del);
      list.appendChild(row);
    });
  }

  function addFiles(fileList) {
    var files = Array.prototype.slice.call(fileList);
    files.forEach(function (f) { items.push({ name: f.name, size: f.size, file: f }); });
    status.textContent = t(items.length + ' picture' + (items.length === 1 ? '' : 's') + ' ready.',
                           items.length + ' صورة جاهزة.');
    render();
  }

  function convertOne(f, type, ext, q) {
    return createImageBitmap(f.file).then(function (bmp) {
      var canvas = document.createElement('canvas');
      canvas.width = bmp.width;
      canvas.height = bmp.height;
      var ctx = canvas.getContext('2d');
      if (type === 'image/jpeg' || type === 'image/bmp') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(bmp, 0, 0);
      if (bmp.close) bmp.close();
      if (type === 'image/bmp') {
        var data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        return { blob: bmpEncode(data, canvas.width, canvas.height), w: canvas.width, h: canvas.height };
      }
      return new Promise(function (resolve) {
        canvas.toBlob(function (blob) {
          resolve({ blob: blob, w: canvas.width, h: canvas.height });
        }, type, q);
      });
    });
  }

  function run() {
    if (!items.length) return;
    var map = { jpg: ['image/jpeg', 'jpg'], png: ['image/png', 'png'], webp: ['image/webp', 'webp'], bmp: ['image/bmp', 'bmp'] };
    var sel = map[fmtSel.value] || map.png;
    var type = sel[0], ext = sel[1];
    var q = parseInt(quality.value, 10) / 100;
    btn.disabled = true;
    result.innerHTML = '';
    var chain = Promise.resolve();
    var made = 0;
    var bad = [];
    items.forEach(function (f) {
      chain = chain.then(function () {
        return convertOne(f, type, ext, q).then(function (out) {
          if (!out.blob || (type === 'image/webp' && out.blob.type !== 'image/webp')) {
            bad.push(f.name);
            return;
          }
          var url = URL.createObjectURL(out.blob);
          var row = document.createElement('div');
          row.className = 'row';
          var a = document.createElement('a');
          a.href = url;
          a.download = f.name.replace(/\.[^.]+$/, '') + '.' + ext;
          a.className = 'btn';
          a.textContent = t('Download ' + a.download, 'نزّل ' + a.download);
          var meta = document.createElement('span');
          meta.className = 'size';
          meta.textContent = out.w + ' x ' + out.h + ', ' + fmtSize(out.blob.size);
          row.appendChild(a); row.appendChild(meta);
          result.appendChild(row);
          made++;
          status.textContent = t('Converted ' + made + ' of ' + items.length + '...',
                                 'حوّلت ' + made + ' من ' + items.length + '...');
        }).catch(function () { bad.push(f.name); });
      });
    });
    chain.then(function () {
      var msg = t('Done: ' + made + ' picture' + (made === 1 ? '' : 's') + '.', 'خلص: ' + made + ' صورة.');
      if (bad.length) {
        msg += t(' Could not convert: ' + bad.join(', ') + '.', ' مقدرتش أحوّل: ' + bad.join('، ') + '.');
      }
      status.textContent = msg;
      btn.disabled = false;
    });
  }

  function syncQuality() {
    var show = fmtSel.value === 'jpg' || fmtSel.value === 'webp';
    qualityRow.style.display = show ? '' : 'none';
  }

  input.addEventListener('change', function () { addFiles(input.files); input.value = ''; });
  btn.addEventListener('click', run);
  fmtSel.addEventListener('change', syncQuality);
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
  syncQuality();
  render();
  status.textContent = t('No pictures yet.', 'مفيش صور لسه.');
  window.addEventListener('langchange', function () {
    if (!items.length) { status.textContent = t('No pictures yet.', 'مفيش صور لسه.'); render(); }
  });
})();
