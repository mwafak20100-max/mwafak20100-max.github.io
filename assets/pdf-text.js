/* Pull the text out of a PDF, page by page, in the browser. No upload. */
(function () {
  var file = null;
  var input = document.getElementById('file');
  var rangeEl = document.getElementById('range');
  var status = document.getElementById('status');
  var stats = document.getElementById('stats');
  var out = document.getElementById('out');
  var btn = document.getElementById('go');
  var copyBtn = document.getElementById('copy');
  var dlWrap = document.getElementById('result');
  var drop = document.getElementById('drop');
  var text = '';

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

  function parseRange(str, n) {
    var s = String(str || '').trim();
    var all = [];
    for (var i = 1; i <= n; i++) all.push(i);
    if (!s || /^(all|every|كل|الكل)$/i.test(s)) return all;
    var picked = [], seen = {};
    var parts = s.split(',');
    for (var p = 0; p < parts.length; p++) {
      var part = parts[p].trim();
      if (!part) continue;
      var m = part.match(/^(\d+)\s*(?:-\s*(\d+))?$/);
      if (!m) return null;
      var a = parseInt(m[1], 10);
      var b = m[2] ? parseInt(m[2], 10) : a;
      if (a < 1 || b < a || b > n) return null;
      for (var k = a; k <= b; k++) { if (!seen[k]) { seen[k] = 1; picked.push(k); } }
    }
    if (!picked.length) return null;
    picked.sort(function (x, y) { return x - y; });
    return picked;
  }

  function pageText(content) {
    var s = '';
    var items = content.items || [];
    var prev = null;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (typeof it.str !== 'string') continue;
      var tr = it.transform || [1, 0, 0, 1, 0, 0];
      var size = Math.sqrt(tr[2] * tr[2] + tr[3] * tr[3]) || it.height || 10;
      // The pieces of a line come in visual order, so a gap between two of them
      // is a space that the PDF drew as space rather than as a character.
      if (prev && !prev.eol) {
        // Items come in visual order, so the forward gap is the larger of the two
        // directions: it is the right one whether the line runs left to right or
        // right to left.
        var gap = Math.max(tr[4] - (prev.x + prev.w), prev.x - (tr[4] + (it.width || 0)));
        var need = Math.max(0.6, Math.min(prev.size, size) * 0.2);
        if (gap > need && !/^\s/.test(it.str) && !/\s$/.test(s)) s += ' ';
      }
      s += it.str;
      if (it.hasEOL) s += '\n';
      prev = { x: tr[4], w: it.width || 0, size: size, eol: !!it.hasEOL };
    }
    return s.replace(/[ \t]+\n/g, '\n').replace(/[ \t]{2,}/g, ' ').trim();
  }

  function load(f) {
    if (!f) return;
    out.textContent = '';
    stats.textContent = '';
    dlWrap.innerHTML = '';
    text = '';
    file = null; btn.disabled = true;
    f.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf);
      if (!looksLikePdf(bytes)) {
        status.textContent = t('"' + f.name + '" is not a PDF file.', '"' + f.name + '" مش ملف PDF.');
        return;
      }
      file = { name: f.name, bytes: bytes };
      status.textContent = t(f.name + ' - ' + fmt(bytes.length) + '. Press the button to read the text.',
                             f.name + ' - ' + fmt(bytes.length) + '. دوس الزرار عشان يقرا النص.');
      btn.disabled = false;
      if (!window.pdfjsLib) {
        console.error('pdf-text: pdfjsLib is missing (the PDF engine script did not load)');
        status.textContent = t('The PDF reader did not load on this page. Reload the page and try again.',
                               'قارئ الـPDF ماحملش على الصفحة دي. اعمل تحديث للصفحة وجرب تاني.');
        return;
      }
      window.pdfjsLib.getDocument({ data: bytes.slice(0) }).promise.then(function (pdf) {
        file.pages = pdf.numPages;
        status.textContent = t(f.name + ' - ' + pdf.numPages + ' pages. Press the button to read the text.',
                               f.name + ' - ' + pdf.numPages + ' صفحة. دوس الزرار عشان يقرا النص.');
      }).catch(function (e) {
        btn.disabled = true;
        var msg = String((e && e.message) || e);
        status.textContent = /password/i.test(msg)
          ? t('That PDF is locked with a password, so its text cannot be read here.',
              'الملف مقفول بكلمة سر، فمش ممكن نقرا النص بتاعه هنا.')
          : t('That PDF could not be opened: ' + msg, 'الملف ده مش مقروء كـPDF: ' + msg);
        if (!/password/i.test(msg)) { console.error('pdf-text: getDocument failed', f.name, e); }
      });
    }).catch(function (e) {
      console.error('pdf-text: the browser could not open the file', f.name, e);
      status.textContent = t('The browser could not open "' + f.name + '". Pick the file again, or save it to your device and choose it from there.',
                             'المتصفح مقدرش يفتح "' + f.name + '". اختار الملف تاني، أو نزّله على جهازك واختاره من هناك.');
    });
  }

  function run() {
    if (!file || !file.pages) return;
    var pages = parseRange(rangeEl.value, file.pages);
    if (!pages) {
      status.textContent = t('The page range "' + rangeEl.value + '" is not right. Write it like 1-3, 5 or leave it empty for every page.',
                             'مدى الصفحات "' + rangeEl.value + '" مش مظبوط. اكتبه زي 1-3, 5 أو سيبه فاضي لكل الصفحات.');
      return;
    }
    btn.disabled = true;
    out.textContent = '';
    stats.textContent = '';
    dlWrap.innerHTML = '';
    text = '';
    window.pdfjsLib.getDocument({ data: file.bytes.slice(0) }).promise.then(function (pdf) {
      var parts = [];
      var chain = Promise.resolve();
      var empty = [];
      pages.forEach(function (n) {
        chain = chain.then(function () {
          return pdf.getPage(n).then(function (page) {
            return page.getTextContent().then(function (content) {
              var s = pageText(content);
              if (!s) empty.push(n);
              parts.push({ n: n, s: s });
              status.textContent = t('Read page ' + parts.length + ' of ' + pages.length + '...',
                                     'قريت صفحة ' + parts.length + ' من ' + pages.length + '...');
            });
          });
        });
      });
      return chain.then(function () {
        var sep = t('--- Page ', '--- صفحة ');
        text = parts.map(function (p) { return sep + p.n + ' ---\n' + (p.s || ''); }).join('\n\n');
        out.textContent = text;
        var body = parts.map(function (p) { return p.s || ''; }).join('\n');
        var words = body.split(/\s+/).filter(function (w) { return w.length; }).length;
        stats.textContent = t(pages.length + ' pages, ' + body.length + ' characters, ' + words + ' words.',
                              pages.length + ' صفحة، ' + body.length + ' حرف، ' + words + ' كلمة.');
        if (empty.length === pages.length) {
          status.textContent = t('No text at all. This file is probably a scan: the pages are pictures, so there are no letters to read.',
                                 'مفيش نص خالص. الملف غالبًا صورة ممسوحة: الصفحات صور، فمفيش حروف تتقري.');
        } else if (empty.length) {
          status.textContent = t('Done, but ' + empty.length + ' page(s) had no text: ' + empty.join(', ') + '. Those are probably pictures.',
                                 'خلص، بس ' + empty.length + ' صفحة مفيهاش نص: ' + empty.join('، ') + '. دي غالبًا صور.');
        } else {
          status.textContent = t('Done. ' + pages.length + ' pages read.', 'خلص. اتقريت ' + pages.length + ' صفحة.');
        }
        var blob = new Blob(['\ufeff' + text], { type: 'text/plain;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var name = baseName(file.name) + '.txt';
        var a = document.createElement('a');
        a.href = url; a.download = name; a.className = 'btn';
        a.textContent = t('Download ' + name, 'نزّل ' + name);
        dlWrap.appendChild(a);
        var meta = document.createElement('span');
        meta.className = 'meta';
        meta.style.marginInlineStart = '12px';
        meta.textContent = fmt(blob.size);
        dlWrap.appendChild(meta);
        btn.disabled = false;
      });
    }).catch(function (e) {
      btn.disabled = false;
      console.error('pdf-text: the PDF opened but its text could not be extracted', file && file.name, e);
      status.textContent = t('The PDF opened, but its text could not be extracted: ' + ((e && e.message) || e),
                             'الملف اتفتح، بس النص بتاعه مقدرناش نستخرجه: ' + ((e && e.message) || e));
    });
  }

  input.addEventListener('change', function () { load(input.files[0]); input.value = ''; });
  btn.addEventListener('click', run);
  function saidCopied() {
    copyBtn.textContent = t('Copied', 'اتنسخ');
    setTimeout(function () { copyBtn.textContent = t('Copy the text', 'انسخ النص'); }, 1500);
  }
  function oldCopy() {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    if (ok) { saidCopied(); }
    else {
      status.textContent = t('The browser would not let the page copy. Select the text above and copy it yourself.',
                             'المتصفح مش سامح للصفحة تنسخ. اختار النص فوق وانسخه بنفسك.');
    }
  }
  copyBtn.addEventListener('click', function () {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(saidCopied).catch(oldCopy);
    } else {
      oldCopy();
    }
  });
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
