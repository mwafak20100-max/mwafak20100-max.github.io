/* Crop and turn a picture, in the browser, at its own resolution. No upload. */
(function () {
  var work = null;          /* the picture at its own size, already turned */
  var fit = 1;              /* display scale */
  var crop = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };   /* fractions of the picture */
  var input = document.getElementById('file');
  var drop = document.getElementById('drop');
  var canvas = document.getElementById('view');
  var wrap = document.getElementById('wrap');
  var box = document.getElementById('crop');
  var status = document.getElementById('status');
  var result = document.getElementById('result');
  var go = document.getElementById('go');
  var leftBtn = document.getElementById('left');
  var rightBtn = document.getElementById('right');
  var fmtSel = document.getElementById('format');
  var resetBtn = document.getElementById('reset');
  var lastUrl = null;

  function t(en, ar) {
    return document.documentElement.getAttribute('dir') === 'rtl' ? ar : en;
  }
  function fmt(n) {
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
    if (n >= 1024) return (n / 1024).toFixed(0) + ' KB';
    return n + ' bytes';
  }
  function baseName(n) { return n.replace(/\.[^.]+$/, ''); }

  function draw() {
    if (!work) return;
    var maxW = Math.min(640, wrap.clientWidth || 640);
    fit = Math.min(1, maxW / work.width);
    canvas.width = Math.round(work.width * fit);
    canvas.height = Math.round(work.height * fit);
    var x = canvas.getContext('2d');
    x.clearRect(0, 0, canvas.width, canvas.height);
    x.drawImage(work, 0, 0, canvas.width, canvas.height);
    place();
  }

  function place() {
    if (!work) { box.style.display = 'none'; return; }
    box.style.display = 'block';
    box.style.left = Math.round(crop.x * canvas.width) + 'px';
    box.style.top = Math.round(crop.y * canvas.height) + 'px';
    box.style.width = Math.round(crop.w * canvas.width) + 'px';
    box.style.height = Math.round(crop.h * canvas.height) + 'px';
  }

  function load(f) {
    if (!f) return;
    if (!window.createImageBitmap) {
      status.textContent = t('This browser cannot open pictures this way. Try a newer Chrome, Edge, Firefox or Safari.',
                             'المتصفح ده مش قادر يفتح الصور بالطريقة دي. جرّب نسخة أحدث من كروم أو إيدج أو فايرفوكس أو سفاري.');
      return;
    }
    result.innerHTML = '';
    work = null; go.disabled = true;
    createImageBitmap(f).then(function (bmp) {
      var c = document.createElement('canvas');
      c.width = bmp.width; c.height = bmp.height;
      c.getContext('2d').drawImage(bmp, 0, 0);
      if (bmp.close) bmp.close();
      work = c;
      crop = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
      draw();
      go.disabled = false;
      status.textContent = t(f.name + ' - ' + c.width + ' x ' + c.height + ', ' + fmt(f.size) + '.',
                             f.name + ' - ' + c.width + ' x ' + c.height + '، ' + fmt(f.size) + '.');
    }).catch(function () {
      status.textContent = t('That file is not a picture the browser can open.',
                             'الملف ده مش صورة المتصفح يقدر يفتحها.');
    });
  }

  function turn(dir) {
    if (!work) return;
    var c = document.createElement('canvas');
    c.width = work.height; c.height = work.width;
    var x = c.getContext('2d');
    if (dir > 0) { x.translate(c.width, 0); x.rotate(Math.PI / 2); }
    else { x.translate(0, c.height); x.rotate(-Math.PI / 2); }
    x.drawImage(work, 0, 0);
    work = c;
    crop = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
    draw();
    result.innerHTML = '';
  }

  /* dragging the crop box and its corners */
  var drag = null;
  function startDrag(e, mode) {
    if (!work) return;
    var r = canvas.getBoundingClientRect();
    drag = { mode: mode, px: e.clientX, py: e.clientY, r: r,
             x0: crop.x, y0: crop.y, w0: crop.w, h0: crop.h };
    if (box.setPointerCapture) { try { box.setPointerCapture(e.pointerId); } catch (err) {} }
    e.preventDefault();
    e.stopPropagation();
  }
  box.addEventListener('pointerdown', function (e) { startDrag(e, e.target.getAttribute('data-h') || 'move'); });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = (e.clientX - drag.px) / drag.r.width;
    var dy = (e.clientY - drag.py) / drag.r.height;
    var min = 0.02;
    if (drag.mode === 'move') {
      crop.x = Math.min(Math.max(0, drag.x0 + dx), 1 - crop.w);
      crop.y = Math.min(Math.max(0, drag.y0 + dy), 1 - crop.h);
    } else {
      var x1 = drag.x0, y1 = drag.y0, x2 = drag.x0 + drag.w0, y2 = drag.y0 + drag.h0;
      if (drag.mode.indexOf('w') > -1) x1 = Math.min(Math.max(0, x1 + dx), x2 - min);
      if (drag.mode.indexOf('e') > -1) x2 = Math.max(Math.min(1, x2 + dx), x1 + min);
      if (drag.mode.indexOf('n') > -1) y1 = Math.min(Math.max(0, y1 + dy), y2 - min);
      if (drag.mode.indexOf('s') > -1) y2 = Math.max(Math.min(1, y2 + dy), y1 + min);
      crop = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
    }
    place();
    e.preventDefault();
  });
  window.addEventListener('pointerup', function () { drag = null; });

  function run() {
    if (!work) return;
    var type = fmtSel.value === 'png' ? 'image/png' : 'image/jpeg';
    var ext = type === 'image/png' ? 'png' : 'jpg';
    var sx = Math.round(crop.x * work.width);
    var sy = Math.round(crop.y * work.height);
    var sw = Math.max(1, Math.round(crop.w * work.width));
    var sh = Math.max(1, Math.round(crop.h * work.height));
    var c = document.createElement('canvas');
    c.width = sw; c.height = sh;
    var x = c.getContext('2d');
    if (type === 'image/jpeg') { x.fillStyle = '#ffffff'; x.fillRect(0, 0, sw, sh); }
    x.drawImage(work, sx, sy, sw, sh, 0, 0, sw, sh);
    var q = type === 'image/jpeg' ? 0.95 : undefined;
    c.toBlob(function (blob) {
      if (!blob) {
        status.textContent = t('Could not make the file.', 'مقدرتش أعمل الملف.');
        return;
      }
      result.innerHTML = '';
      if (lastUrl) { try { URL.revokeObjectURL(lastUrl); } catch (e) {} }
      var url = URL.createObjectURL(blob);
      lastUrl = url;
      var name = baseName(input.dataset.name || 'picture') + '-cropped.' + ext;
      var a = document.createElement('a');
      a.href = url; a.download = name; a.className = 'btn';
      a.textContent = t('Download ' + name, 'نزّل ' + name);
      result.appendChild(a);
      var meta = document.createElement('span');
      meta.className = 'meta';
      meta.style.marginInlineStart = '12px';
      meta.textContent = sw + ' x ' + sh + ', ' + fmt(blob.size);
      result.appendChild(meta);
      status.textContent = t('Done. ' + sw + ' x ' + sh + ' pixels.', 'خلص. ' + sw + ' x ' + sh + ' بكسل.');
    }, type, q);
  }

  input.addEventListener('change', function () {
    var f = input.files[0];
    input.dataset.name = f ? f.name : '';
    load(f); input.value = '';
  });
  go.addEventListener('click', run);
  leftBtn.addEventListener('click', function () { turn(-1); });
  rightBtn.addEventListener('click', function () { turn(1); });
  resetBtn.addEventListener('click', function () { crop = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 }; place(); });
  if (drop) {
    ['dragenter', 'dragover'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); });
    });
    drop.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        var f = e.dataTransfer.files[0];
        input.dataset.name = f.name;
        load(f);
      }
    });
  }
  window.addEventListener('resize', function () { draw(); });
  window.addEventListener('beforeunload', function () {
    if (lastUrl) { try { URL.revokeObjectURL(lastUrl); } catch (e) {} }
  });
})();
