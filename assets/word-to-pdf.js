/* Turn a .docx into a PDF, inside the browser. Nothing is uploaded. */
(function () {
  'use strict';

  var MAX_BYTES = 15 * 1024 * 1024;
  var MAX_CHARS = 200000;
  var MAX_IMAGE_PAGES = 40;
  var LIBS = [
    '../assets/vendor/mammoth.browser.min.js',
    '../assets/vendor/jspdf.umd.min.js',
    '../assets/vendor/html2canvas.min.js'
  ];

  var input = document.getElementById('file');
  var drop = document.getElementById('drop');
  var statusEl = document.getElementById('status');
  var btn = document.getElementById('go');
  var resultEl = document.getElementById('result');
  var bar = document.getElementById('bar');
  var barfill = document.getElementById('barfill');
  var holder = document.getElementById('render');
  var file = null;
  var busy = false;
  var libsReady = false;

  function t(en, ar) {
    return document.documentElement.getAttribute('dir') === 'rtl' ? ar : en;
  }
  function fmt(n) {
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
    if (n >= 1024) return (n / 1024).toFixed(0) + ' KB';
    return n + ' bytes';
  }
  function baseName(n) { return String(n || 'document').replace(/\.docx$/i, ''); }
  function say(msg) { statusEl.textContent = msg; }
  function progress(p) {
    if (p === null) { bar.style.display = 'none'; barfill.style.width = '0'; return; }
    bar.style.display = 'block';
    barfill.style.width = Math.max(0, Math.min(100, p)) + '%';
  }
  function fail(msg) {
    resultEl.innerHTML = '';
    var p = document.createElement('p');
    p.className = 'note';
    p.textContent = msg;
    resultEl.appendChild(p);
  }
  function note(msg) {
    var p = document.createElement('p');
    p.className = 'note';
    p.textContent = msg;
    resultEl.appendChild(p);
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('Could not load ' + src)); };
      document.head.appendChild(s);
    });
  }

  async function loadLibs() {
    if (libsReady) return;
    for (var i = 0; i < LIBS.length; i++) {
      say(t('Loading the converter…', 'بيحمّل المحوّل…'));
      await loadScript(LIBS[i]);
    }
    if (!window.mammoth || !window.jspdf || !window.html2canvas) {
      throw new Error(t('The converter did not load', 'المحوّل مش اتحمّل'));
    }
    libsReady = true;
  }

  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  function reportSmokeBlob(blob, name) {
    if (!window.__CONVERTER_SMOKE__) return;
    blob.arrayBuffer().then(function (buffer) {
      var bytes = new Uint8Array(buffer).subarray(0, 8);
      var prefix = Array.prototype.map.call(bytes, function (value) {
        return ("0" + value.toString(16)).slice(-2);
      }).join('');
      var record = {
        kind: window.__CONVERTER_SMOKE_KIND__ || 'unknown',
        name: name,
        size: blob.size,
        firstBytesHex: prefix
      };
      var reader = new FileReader();
      reader.onload = function () {
        var data = String(reader.result || '');
        var comma = data.indexOf(',');
        if (comma < 0 || !window.Android || !window.Android.save) {
          var missing = 'Android save bridge was not available for the smoke result';
          console.error('CONVERTER_SMOKE_ERROR:' + missing);
          if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: 'error', kind: record.kind, message: missing }, window.location.origin);
          }
          return;
        }
        window.Android.save(data.substring(comma + 1), name, blob.type || 'application/octet-stream');
        window.__CONVERTER_SMOKE_RESULT__ = record;
        console.log('CONVERTER_SMOKE_RESULT:' + JSON.stringify(record));
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: 'result', kind: record.kind, record: record }, window.location.origin);
        }
      };
      reader.onerror = function () {
        var message = 'Could not read converted output for the smoke test';
        console.error('CONVERTER_SMOKE_ERROR:' + message);
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: 'error', kind: record.kind, message: message }, window.location.origin);
        }
      };
      reader.readAsDataURL(blob);
    }).catch(function (error) {
      var message = error && error.message ? error.message : String(error);
      console.error('CONVERTER_SMOKE_ERROR:' + message);
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: 'error', kind: window.__CONVERTER_SMOKE_KIND__ || 'unknown', message: message }, window.location.origin);
      }
    });
  }

  function showDownload(blob, name, noteText) {
    reportSmokeBlob(blob, name);
    resultEl.innerHTML = '';
    var a = document.createElement('a');
    a.className = 'btn';
    a.href = '#';
    a.textContent = t('Download the PDF', 'نزّل الـPDF');
    a.addEventListener('click', function (ev) {
      ev.preventDefault();
      download(blob, name);
    });
    resultEl.appendChild(a);
    if (noteText) {
      var p = document.createElement('p');
      p.className = 'meta';
      p.textContent = noteText;
      resultEl.appendChild(p);
    }
    if (!window.__CONVERTER_SMOKE__) download(blob, name);
  }

  /* ---------- the document as a list of blocks ---------- */

  function textOf(el) {
    return (el.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function blocksOf(root) {
    var nodes = root.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,blockquote,pre');
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.closest('li') && el.tagName !== 'LI') continue;
      var text = textOf(el);
      if (!text) continue;
      var tag = el.tagName;
      var size = 11, bold = false, indent = 0, gap = 8;
      if (tag === 'H1') { size = 21; bold = true; gap = 14; }
      else if (tag === 'H2') { size = 16.5; bold = true; gap = 12; }
      else if (tag === 'H3') { size = 14; bold = true; gap = 10; }
      else if (tag === 'H4' || tag === 'H5' || tag === 'H6') { size = 12; bold = true; gap = 9; }
      else if (tag === 'LI') {
        indent = 18;
        var parent = el.parentElement;
        if (parent && parent.tagName === 'OL') {
          var idx = Array.prototype.indexOf.call(parent.children, el) + 1;
          text = idx + '. ' + text;
        } else {
          text = '\u2022 ' + text;
        }
      } else if (tag === 'BLOCKQUOTE') { indent = 18; gap = 10; }
      out.push({ text: text, size: size, bold: bold, indent: indent, gap: gap, pre: tag === 'PRE' });
    }
    return out;
  }

  /* ---------- a PDF with real text in it ---------- */

  function textPdf(blocks, doc) {
    var M = 56;
    var W = doc.internal.pageSize.getWidth();
    var H = doc.internal.pageSize.getHeight();
    var y = M;

    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i];
      doc.setFont('helvetica', b.bold ? 'bold' : 'normal');
      doc.setFontSize(b.size);
      var width = W - M * 2 - b.indent;
      var lines = doc.splitTextToSize(b.text, width);
      var lineHeight = b.size * 1.45;
      for (var j = 0; j < lines.length; j++) {
        if (y + lineHeight > H - M) {
          doc.addPage();
          y = M;
        }
        doc.text(lines[j], M + b.indent, y);
        y += lineHeight;
      }
      y += b.gap;
    }
    return doc.output('blob');
  }


  /* The browser lays the page out itself, so the letters keep their shape and
     their order; html2canvas is only the fallback. */
  var COPY_PROPS = ['font-family', 'font-size', 'font-weight', 'font-style', 'line-height',
    'color', 'text-align', 'text-decoration', 'direction', 'white-space', 'vertical-align',
    'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
    'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
    'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
    'border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style',
    'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
    'background-color', 'display', 'width', 'max-width', 'height', 'box-sizing', 'float', 'list-style-type'];

  function copyStyles(from, to) {
    var cs = window.getComputedStyle(from);
    var style = '';
    for (var i = 0; i < COPY_PROPS.length; i++) {
      var v = cs.getPropertyValue(COPY_PROPS[i]);
      if (v) style += COPY_PROPS[i] + ':' + v + ';';
    }
    if (from.tagName === 'IMG') style += 'visibility:hidden;';
    to.setAttribute('style', style);
    var a = from.children;
    var b = to.children;
    for (var k = 0; k < a.length && k < b.length; k++) copyStyles(a[k], b[k]);
  }

  async function drawWithBrowser(root, scale) {
    var w = root.offsetWidth;
    var h = Math.max(root.scrollHeight, root.offsetHeight);
    var clone = root.cloneNode(true);
    copyStyles(root, clone);
    clone.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    var html = new XMLSerializer().serializeToString(clone);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '">' +
      '<foreignObject x="0" y="0" width="100%" height="100%">' + html + '</foreignObject></svg>';
    var url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    try {
      var img = new Image();
      await new Promise(function (resolve, reject) {
        img.onload = resolve;
        img.onerror = function () { reject(new Error('svg')); };
        img.src = url;
      });
      var canvas = document.createElement('canvas');
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, w, h);
      // A picture inside the copy cannot load, so it is drawn on top afterwards.
      var rootRect = root.getBoundingClientRect();
      var pics = root.querySelectorAll('img');
      for (var pi = 0; pi < pics.length; pi++) {
        var pic = pics[pi];
        var r = pic.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        try {
          ctx.drawImage(pic, r.left - rootRect.left, r.top - rootRect.top, r.width, r.height);
        } catch (e) {}
      }
      ctx.getImageData(0, 0, 1, 1);
      return canvas;
    } catch (e) {
      return await window.html2canvas(root, {
        scale: scale,
        backgroundColor: '#ffffff',
        useCORS: true,
        logging: false,
        windowWidth: w
      });
    }
  }

  /* ---------- a PDF that looks exactly like the document ---------- */

  function blankRow(ctx, width, y, step) {
    for (var x = 0; x < width; x += step) {
      var d = ctx.getImageData(x, y, 1, 1).data;
      if (d[0] < 245 || d[1] < 245 || d[2] < 245) return false;
    }
    return true;
  }

  function bestCut(ctx, width, wanted, min, max) {
    var bestY = wanted;
    var bestDist = Infinity;
    for (var d = 0; d < 140; d += 4) {
      var up = wanted - d;
      if (up > min && blankRow(ctx, width, up, 8)) { if (d < bestDist) { bestDist = d; bestY = up; } break; }
      var down = wanted + d;
      if (down < max && blankRow(ctx, width, down, 8)) { if (d < bestDist) { bestDist = d; bestY = down; } break; }
    }
    return bestY;
  }

  async function imagePdf(root, doc) {
    var scale = 2;
    // A canvas copy puts list markers in the wrong place, so the marker becomes
    // part of the text instead.
    var lis = root.querySelectorAll('li');
    for (var li = 0; li < lis.length; li++) {
      var item = lis[li];
      var mark = '\u2022 ';
      var par = item.parentElement;
      if (par && par.tagName === 'OL') mark = (Array.prototype.indexOf.call(par.children, item) + 1) + '. ';
      item.insertBefore(document.createTextNode(mark), item.firstChild);
      item.style.paddingInlineStart = '0';
      item.style.listStyleType = 'none';
      if (par) par.style.paddingInlineStart = '0';
    }
    var canvas = await drawWithBrowser(root, scale);
    var pageW = doc.internal.pageSize.getWidth();    var pageW = doc.internal.pageSize.getWidth();
    var pageH = doc.internal.pageSize.getHeight();
    var marginPt = 56;
    var ptPerCss = pageW / root.offsetWidth;
    var sliceH = Math.round((pageH - marginPt * 2) / ptPerCss * scale);
    var sliceW = canvas.width;
    var pages = Math.ceil(canvas.height / sliceH);
    if (pages > MAX_IMAGE_PAGES) {
      throw new Error(t('This document needs ' + pages + ' pages of pictures. The limit is ' + MAX_IMAGE_PAGES + '.',
                        'المستند محتاج ' + pages + ' صفحة صور. الحد الأقصى ' + MAX_IMAGE_PAGES + '.'));
    }
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    var y = 0;
    for (var p = 0; p < pages; p++) {
      var wanted = Math.min(canvas.height, y + sliceH);
      var cut = (p === pages - 1) ? canvas.height : bestCut(ctx, canvas.width, wanted, y + Math.round(sliceH * 0.6), canvas.height);
      var h = cut - y;
      var part = document.createElement('canvas');
      part.width = sliceW;
      part.height = h;
      var pctx = part.getContext('2d');
      pctx.fillStyle = '#ffffff';
      pctx.fillRect(0, 0, sliceW, h);
      pctx.drawImage(canvas, 0, y, sliceW, h, 0, 0, sliceW, h);
      var img = part.toDataURL('image/jpeg', 0.9);
      if (p > 0) doc.addPage();
      doc.addImage(img, 'JPEG', 0, marginPt, pageW, (h / scale) * ptPerCss);
      progress(60 + ((p + 1) / pages) * 38);
      await new Promise(function (r) { setTimeout(r, 0); });
      y = cut;
    }
    return doc.output('blob');
  }

  async function convert() {
    if (!file || busy) return;
    busy = true;
    btn.disabled = true;
    resultEl.innerHTML = '';
    holder.innerHTML = '';
    progress(0);

    try {
      if (file.size > MAX_BYTES) {
        fail(t('This file is ' + fmt(file.size) + '. The limit is 15 MB.',
               'الملف حجمه ' + fmt(file.size) + '. الحد الأقصى 15 ميجا.'));
        return;
      }
      var buf = await file.arrayBuffer();
      var head = new Uint8Array(buf.slice(0, 4));
      if (!(head[0] === 0x50 && head[1] === 0x4b)) {
        fail(t('That is not a .docx file. A .doc file saved by an old Word is not supported either: save it as .docx first.',
               'ده مش ملف docx. وملفات doc القديمة مش مدعومة: احفظها docx الأول.'));
        return;
      }

      await loadLibs();
      say(t('Reading the document…', 'بيقرا المستند…'));
      progress(10);
      var res = await window.mammoth.convertToHtml({ arrayBuffer: buf }, {
        styleMap: [
          "p[style-name='Title'] => h1:fresh",
          "p[style-name='Subtitle'] => h3:fresh"
        ],
        includeDefaultStyleMap: true
      });
      var html = res.value || '';
      if (!html.replace(/<[^>]+>/g, '').trim() && !/<img/i.test(html)) {
        fail(t('This document is empty.', 'المستند فاضي.'));
        return;
      }

      holder.innerHTML = html;
      progress(30);

      var plain = holder.textContent || '';
      var rtlChars = (plain.match(/[\u0590-\u06FF\u0750-\u077F\uFB1D-\uFDFF\uFE70-\uFEFF]/g) || []).length;
      var wordChars = (plain.match(/[\u0590-\u06FF\u0750-\u077F\uFB1D-\uFDFF\uFE70-\uFEFFA-Za-z]/g) || []).length;
      var rtlDoc = wordChars && rtlChars / wordChars > 0.5;
      holder.setAttribute('dir', rtlDoc ? 'rtl' : 'ltr');
      holder.className = rtlDoc ? 'rtl-doc' : '';
      if (plain.length > MAX_CHARS) {
        fail(t('This document is very long (' + Math.round(plain.length / 1000) + 'k characters). The limit is 200k.',
               'المستند طويل جدًا (' + Math.round(plain.length / 1000) + ' ألف حرف). الحد الأقصى 200 ألف.'));
        return;
      }

      var nonLatin = /[^\u0000-\u024F\u2000-\u206F\u20A0-\u20CF\u2190-\u21FF\u2200-\u22FF]/.test(plain);
      var hasTable = /<table/i.test(html);
      var hasImage = /<img/i.test(html);
      var jsPDF = window.jspdf.jsPDF;
      var doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true });

      var blob;
      var how;
      if (nonLatin || hasTable || hasImage) {
        say(t('Laying the pages out…', 'بيرتّب الصفحات…'));
        progress(45);
        blob = await imagePdf(holder, doc);
        how = 'image';
      } else {
        say(t('Writing the PDF…', 'بيكتب الـPDF…'));
        progress(50);
        blob = textPdf(blocksOf(holder), doc);
        how = 'text';
      }

      progress(100);
      var outName = baseName(file.name) + '.pdf';
      showDownload(blob, outName, t('Made from ' + file.name + '.', 'اتعمل من ' + file.name + '.'));
      if (hasTable || hasImage || nonLatin) {
        note(t('This document has tables, pictures or right-to-left text, so the pages are drawn as they look. Complex layout may differ from Word.',
               'المستند فيه جداول أو صور أو نص من اليمين للشمال، فالصفحات مرسومة زي ما هي. التنسيق المعقد ممكن يختلف عن Word.'));
      } else if (res.messages && res.messages.length) {
        note(t('Some styling in this document is not supported and came out as plain text.',
               'بعض التنسيقات في المستند مش مدعومة وطلعت نص عادي.'));
      }
      say(t('Done. Check the file before you use it.', 'خلص. راجع الملف قبل ما تستخدمه.'));
      setTimeout(function () { progress(null); }, 800);
      holder.innerHTML = '';
    } catch (err) {
      progress(null);
      fail(t('Something went wrong: ' + (err && err.message ? err.message : 'unknown error'),
             'حصلت مشكلة: ' + (err && err.message ? err.message : 'خطأ غير معروف')));
    } finally {
      busy = false;
      btn.disabled = !file;
    }
  }

  function takeFile(f) {
    if (!f) return;
    if (f.size > MAX_BYTES) {
      file = null;
      btn.disabled = true;
      fail(t('This file is ' + fmt(f.size) + '. The limit is 15 MB.',
             'الملف حجمه ' + fmt(f.size) + '. الحد الأقصى 15 ميجا.'));
      return;
    }
    file = f;
    resultEl.innerHTML = '';
    progress(null);
    say(t(f.name + ' · ' + fmt(f.size) + ' · ready', f.name + ' · ' + fmt(f.size) + ' · جاهز'));
    btn.disabled = false;
  }

  input.addEventListener('change', function () {
    takeFile(input.files && input.files[0]);
  });

  ['dragenter', 'dragover'].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); });
  });
  drop.addEventListener('drop', function (e) {
    var dt = e.dataTransfer;
    if (dt && dt.files && dt.files[0]) takeFile(dt.files[0]);
  });

  btn.addEventListener('click', convert);
})();
