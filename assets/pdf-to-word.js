/* Turn a text PDF into an editable .docx, inside the browser. Nothing is uploaded. */
(function () {
  'use strict';

  var MAX_BYTES = 20 * 1024 * 1024;
  var MAX_PAGES = 300;
  var MIN_CHARS = 25;
  var DOCX_SRC = '../assets/vendor/docx.umd.js';

  var input = document.getElementById('file');
  var drop = document.getElementById('drop');
  var statusEl = document.getElementById('status');
  var btn = document.getElementById('go');
  var resultEl = document.getElementById('result');
  var bar = document.getElementById('bar');
  var barfill = document.getElementById('barfill');
  var file = null;
  var busy = false;
  var docxLib = null;

  function t(en, ar) {
    return document.documentElement.getAttribute('dir') === 'rtl' ? ar : en;
  }
  function fmt(n) {
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
    if (n >= 1024) return (n / 1024).toFixed(0) + ' KB';
    return n + ' bytes';
  }
  function baseName(n) { return String(n || 'document').replace(/\.pdf$/i, ''); }
  function looksLikePdf(b) {
    return b && b.length > 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46;
  }
  function say(msg) { statusEl.textContent = msg; }
  function notReady() {
    say(t('The file is still loading. Give it a moment, then press again.',
          'الملف لسه بيتحمّل. استنى لحظة ودوس تاني.'));
  }
  function progress(p) {
    if (p === null) { bar.style.display = 'none'; barfill.style.width = '0'; return; }
    bar.style.display = 'block';
    barfill.style.width = Math.max(0, Math.min(100, p)) + '%';
  }

  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = '../assets/vendor/pdfjs/pdf.worker.min.js';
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

  var RTL_RE = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;

  function pushRun(runs, text, bold) {
    if (!text) return;
    var last = runs[runs.length - 1];
    if (last && last.bold === bold) last.text += text;
    else runs.push({ text: text, bold: !!bold });
  }

  function runsText(runs) {
    var out = '';
    for (var i = 0; i < runs.length; i++) out += runs[i].text;
    return out.replace(/\s+/g, ' ').trim();
  }

  // A PDF draws a lam-alef ligature as one glyph, and some writers map that glyph
  // to the two letters in reading order. Reversing the line then swaps them, which
  // turns "لا" into "ال". Two alef letters in a row never happen in Arabic, so a
  // pair like that is always a swapped ligature and can be put back safely.
  var ALEF_FAMILY = '\u0627\u0623\u0625\u0622';
  function repairLamAlef(runs) {
    var parts = [];
    for (var i = 0; i < runs.length; i++) parts.push(runs[i].text);
    var s = parts.join('');
    if (!/[\u0627\u0623\u0625\u0622][\u0627\u0623\u0625\u0622]\u0644/.test(s)) return;
    var chars = s.split('');
    for (var k = 1; k + 1 < chars.length; k++) {
      if (chars[k + 1] !== '\u0644') continue;
      if (ALEF_FAMILY.indexOf(chars[k - 1]) < 0) continue;
      if (ALEF_FAMILY.indexOf(chars[k]) < 0) continue;
      var alef = chars[k];
      chars[k] = '\u0644';
      chars[k + 1] = alef;
    }
    var fixed = chars.join('');
    var at = 0;
    for (var j = 0; j < runs.length; j++) {
      runs[j].text = fixed.substr(at, runs[j].text.length);
      at += runs[j].text.length;
    }
  }

  function finishLine(line) {
    var items = line.items;
    var raw = '';
    for (var i = 0; i < items.length; i++) raw += items[i].s;
    var rtl = RTL_RE.test(raw);
    // A PDF draws glyphs left to right whatever the language, so a right-to-left
    // line is stored in the reverse of its reading order.
    items.sort(function (a, b) {
      var d = rtl ? (b.x - a.x) : (a.x - b.x);
      if (d) return d;
      return rtl ? (b.i - a.i) : (a.i - b.i);
    });
    var runs = [];
    var prev = null;
    for (var j = 0; j < items.length; j++) {
      var it = items[j];
      var piece = it.s;
      if (prev) {
        var gap = rtl ? (prev.x - (it.x + it.w)) : (it.x - (prev.x + prev.w));
        // Right-to-left items are usually whole words, so a smaller gap still means
        // a space. Too high a threshold glues Arabic words to the numbers and
        // Latin words that follow them.
        var need = Math.max(0.6, line.size * (rtl ? 0.22 : 0.16));
        var tail = runs.length ? runs[runs.length - 1].text : '';
        if (gap > need && !/^\s/.test(piece) && !/\s$/.test(tail)) piece = ' ' + piece;
      }
      pushRun(runs, piece, it.bold);
      prev = it;
    }
    // Arabic PDFs often store the joined shapes instead of the letters; NFKC turns
    // them back into letters that can be edited and searched.
    if (/[\uFB50-\uFDFF\uFE70-\uFEFF]/.test(raw)) {
      for (var r = 0; r < runs.length; r++) {
        try { runs[r].text = runs[r].text.normalize('NFKC'); } catch (e) {}
      }
    }
    if (rtl) repairLamAlef(runs);
    line.runs = runs;
    line.text = runsText(runs);
    line.rtl = rtl;
    line.left = Infinity;
    line.right = -Infinity;
    var boldChars = 0;
    var allChars = 0;
    for (var k = 0; k < items.length; k++) {
      line.left = Math.min(line.left, items[k].x);
      line.right = Math.max(line.right, items[k].x + items[k].w);
      var len = items[k].s.replace(/\s/g, '').length;
      allChars += len;
      if (items[k].bold) boldChars += len;
    }
    if (!isFinite(line.left)) { line.left = 0; line.right = 0; }
    line.bold = allChars > 0 && boldChars / allChars > 0.6;
    return line;
  }

  function linesOf(items) {
    var rows = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (typeof it.str !== 'string' || !it.str.length) continue;
      var tr = it.transform || [1, 0, 0, 1, 0, 0];
      var size = Math.sqrt(tr[2] * tr[2] + tr[3] * tr[3]) || it.height || 10;
      rows.push({
        x: tr[4], y: tr[5], w: it.width || 0, size: size, i: rows.length,
        s: it.str, bold: /bold|black|heavy|semibold/i.test(it.fontName || '')
      });
    }
    rows.sort(function (a, b) {
      if (Math.abs(a.y - b.y) > 1.2) return b.y - a.y;
      return a.x - b.x;
    });
    var lines = [];
    var cur = null;
    for (var j = 0; j < rows.length; j++) {
      var r = rows[j];
      var tol = Math.max(1.5, (cur ? Math.min(cur.size, r.size) : r.size) * 0.35);
      if (!cur || Math.abs(r.y - cur.y) > tol) {
        cur = { y: r.y, size: r.size, items: [r] };
        lines.push(cur);
      } else {
        cur.items.push(r);
        if (r.size > cur.size) cur.size = r.size;
      }
    }
    for (var k = 0; k < lines.length; k++) finishLine(lines[k]);
    return lines;
  }

  var BULLET_RE = /^([\u2022\u25AA\u25E6\u00B7*\u2013\u2014-]|\(?\d{1,2}[.)]|[a-zA-Z][.)])\s+/;

  function paragraphsOf(lines) {
    var clean = [];
    for (var i = 0; i < lines.length; i++) if (lines[i].text) clean.push(lines[i]);
    if (!clean.length) return { paragraphs: [], body: 10 };

    var sizes = {};
    for (var s = 0; s < clean.length; s++) {
      var key = Math.round(clean[s].size * 2) / 2;
      sizes[key] = (sizes[key] || 0) + Math.max(1, clean[s].text.length);
    }
    var body = 10;
    var best = -1;
    for (var k in sizes) {
      if (sizes[k] > best) { best = sizes[k]; body = parseFloat(k); }
    }
    if (!(body > 0)) body = 10;

    var gaps = [];
    for (var g = 1; g < clean.length; g++) {
      var d = clean[g - 1].y - clean[g].y;
      if (d > 0.5 && d < body * 3) gaps.push(d);
    }
    gaps.sort(function (a, b) { return a - b; });
    var lead = gaps.length ? gaps[Math.floor(gaps.length / 2)] : body * 1.2;
    if (!(lead > 0)) lead = body * 1.2;

    var rights = [];
    var lefts = [];
    for (var rr = 0; rr < clean.length; rr++) { rights.push(clean[rr].right); lefts.push(clean[rr].left); }
    rights.sort(function (a, b) { return a - b; });
    var maxRight = rights.length ? rights[Math.floor(rights.length * 0.9)] : 0;
    // A right-to-left line ends on the left, so the end of a paragraph shows up
    // there: the line stops short of the left edge that the full lines reach.
    lefts.sort(function (a, b) { return a - b; });
    var minLeft = lefts.length ? lefts[Math.floor(lefts.length * 0.1)] : 0;

    var out = [];
    var cur = null;
    for (var p = 0; p < clean.length; p++) {
      var L = clean[p];
      var fresh = !cur;
      if (!fresh) {
        var dy = cur.lastY - L.y;
        if (dy > lead * 1.45) fresh = true;
        else if (L.size > cur.sizeMax * 1.18 || L.size < cur.sizeMax * 0.82) fresh = true;
        else if (cur.right < maxRight - Math.max(8, cur.sizeMax * 1.1)) fresh = true;
        else if (cur.rtl && cur.lastLeft > minLeft + Math.max(8, cur.sizeMax * 1.1)) fresh = true;
        else if (BULLET_RE.test(L.text)) fresh = true;
      }
      if (fresh) {
        cur = {
          text: L.text, rtl: L.rtl, bold: L.bold, sizeMax: L.size,
          sizeSum: L.size * L.text.length, chars: L.text.length,
          lastY: L.y, right: L.right, lastLeft: L.left, runs: L.runs.map(function (r) { return { text: r.text, bold: r.bold }; })
        };
        out.push(cur);
      } else {
        if (/[A-Za-z]-$/.test(cur.text) && /^[a-z]/.test(L.text)) {
          var lastRun = cur.runs[cur.runs.length - 1];
          if (lastRun) lastRun.text = lastRun.text.replace(/-$/, '');
          for (var li = 0; li < L.runs.length; li++) pushRun(cur.runs, L.runs[li].text, L.runs[li].bold);
        } else {
          pushRun(cur.runs, ' ', false);
          for (var lj = 0; lj < L.runs.length; lj++) pushRun(cur.runs, L.runs[lj].text, L.runs[lj].bold);
        }
        cur.text = runsText(cur.runs);
        cur.sizeSum += L.size * L.text.length;
        cur.chars += L.text.length;
        if (L.size > cur.sizeMax) cur.sizeMax = L.size;
        cur.lastY = L.y;
        cur.lastLeft = L.left;
        if (L.right > cur.right) cur.right = L.right;
        cur.bold = cur.bold && L.bold;
      }
    }
    for (var q = 0; q < out.length; q++) {
      out[q].avgSize = out[q].chars ? out[q].sizeSum / out[q].chars : out[q].sizeMax;
    }
    return { paragraphs: out, body: body };
  }

  function headingLevel(p, body) {
    if (p.text.length > 140) return 0;
    if (p.avgSize >= body * 1.55) return 1;
    if (p.avgSize >= body * 1.28) return 2;
    if (p.avgSize >= body * 1.12) return 3;
    return 0;
  }

  function buildDocx(pages, D) {
    var children = [];
    var total = 0;
    for (var i = 0; i < pages.length; i++) {
      if (i > 0) children.push(new D.Paragraph({ children: [new D.PageBreak()] }));
      var page = pages[i];
      for (var j = 0; j < page.paragraphs.length; j++) {
        var p = page.paragraphs[j];
        var level = headingLevel(p, page.body);
        var size = Math.max(16, Math.round(p.avgSize * 2));
        var childrenRuns = [];
        for (var ri = 0; ri < p.runs.length; ri++) {
          if (!p.runs[ri].text) continue;
          childrenRuns.push(new D.TextRun({
            text: p.runs[ri].text,
            bold: p.runs[ri].bold || level > 0,
            size: size,
            rightToLeft: p.rtl,
            font: p.rtl ? 'Arial' : 'Calibri'
          }));
        }
        if (!childrenRuns.length) continue;
        var opts = {
          children: childrenRuns,
          bidirectional: p.rtl,
          alignment: p.rtl ? D.AlignmentType.RIGHT : D.AlignmentType.LEFT,
          spacing: { after: 120, line: 276 }
        };
        if (level === 1) opts.heading = D.HeadingLevel.HEADING_1;
        else if (level === 2) opts.heading = D.HeadingLevel.HEADING_2;
        else if (level === 3) opts.heading = D.HeadingLevel.HEADING_3;
        children.push(new D.Paragraph(opts));
        total += p.text.length;
      }
    }
    if (!children.length || total < MIN_CHARS) return null;
    var doc = new D.Document({
      creator: 'Tools Library',
      title: 'Converted from PDF',
      sections: [{ properties: {}, children: children }]
    });
    return D.Packer.toBlob(doc);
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

  function showDownload(blob, name, note) {
    reportSmokeBlob(blob, name);
    resultEl.innerHTML = '';
    var a = document.createElement('a');
    a.className = 'btn';
    a.href = '#';
    a.textContent = t('Download the Word file', 'نزّل ملف الـWord');
    a.addEventListener('click', function (ev) {
      ev.preventDefault();
      download(blob, name);
    });
    resultEl.appendChild(a);
    var p = document.createElement('p');
    p.className = 'meta';
    p.textContent = note;
    resultEl.appendChild(p);
    if (!window.__CONVERTER_SMOKE__) download(blob, name);
  }

  function fail(msg) {
    resultEl.innerHTML = '';
    var p = document.createElement('p');
    p.className = 'note';
    p.textContent = msg;
    resultEl.appendChild(p);
  }

  async function convert() {
    if (busy) return;
    if (!file) {
      say(t('Choose a PDF first, then press again.', 'اختار ملف PDF الأول وبعدين دوس تاني.'));
      return;
    }
    busy = true;
    btn.disabled = true;
    resultEl.innerHTML = '';
    progress(0);

    try {
      if (file.size > MAX_BYTES) {
        fail(t('This file is ' + fmt(file.size) + '. The limit is 20 MB.',
               'الملف حجمه ' + fmt(file.size) + '. الحد الأقصى 20 ميجا.'));
        return;
      }
      var buf = await file.arrayBuffer();
      var bytes = new Uint8Array(buf);
      if (!looksLikePdf(bytes)) {
        fail(t('That is not a PDF file.', 'ده مش ملف PDF.'));
        return;
      }

      say(t('Opening the PDF…', 'بيفتح الـPDF…'));
      var pdf;
      try {
        pdf = await window.pdfjsLib.getDocument({ data: bytes, isEvalSupported: false }).promise;
      } catch (e) {
        if (e && (e.name === 'PasswordException' || /password/i.test(e.message || ''))) {
          fail(t('This PDF has a password. Open it once in a reader that removes the password, then try again.',
                 'الملف عليه كلمة سر. افتحه مرة في برنامج بيشيل كلمة السر وجرب تاني.'));
          return;
        }
        fail(t('The PDF could not be opened. It may be damaged.', 'الملف مش بيتفتح. ممكن يكون تالف.'));
        return;
      }

      if (pdf.numPages > MAX_PAGES) {
        fail(t('This PDF has ' + pdf.numPages + ' pages. The limit is 300.',
               'الملف فيه ' + pdf.numPages + ' صفحة. الحد الأقصى 300.'));
        return;
      }

      if (!docxLib) {
        say(t('Loading the Word writer…', 'بيحمّل كاتب الـWord…'));
        await loadScript(DOCX_SRC);
        docxLib = window.docx;
        if (!docxLib) {
          fail(t('The Word writer did not load. Check the connection and try again.',
                 'كاتب الـWord مش اتحمّل. اتأكد من النت وجرب تاني.'));
          return;
        }
      }

      var pages = [];
      var emptyPages = 0;
      var totalChars = 0;
      for (var n = 1; n <= pdf.numPages; n++) {
        say(t('Reading page ' + n + ' of ' + pdf.numPages + '…',
               'بيقرا صفحة ' + n + ' من ' + pdf.numPages + '…'));
        progress((n / pdf.numPages) * 85);
        var page = await pdf.getPage(n);
        var content = await page.getTextContent();
        var paras = paragraphsOf(linesOf(content.items || []));
        var chars = 0;
        for (var pi = 0; pi < paras.paragraphs.length; pi++) chars += paras.paragraphs[pi].text.length;
        if (chars < 3) emptyPages++;
        totalChars += chars;
        pages.push(paras);
        page.cleanup();
        if (n % 5 === 0) await new Promise(function (r) { setTimeout(r, 0); });
      }

      if (totalChars < MIN_CHARS) {
        progress(null);
        fail(t('This PDF is pictures, not text: it has no letters inside, so there is nothing to put in a Word file. A scanned file needs OCR first.',
               'الملف صور مش نص: مفيش حروف جواه، فمفيش حاجة تتحط في ملف Word. الملف الممسوح محتاج OCR الأول.'));
        return;
      }

      say(t('Writing the Word file…', 'بيكتب ملف الـWord…'));
      progress(92);
      var blob = await buildDocx(pages, docxLib);
      if (!blob) {
        progress(null);
        fail(t('No text came out of this PDF.', 'مفيش نص طلع من الملف ده.'));
        return;
      }
      progress(100);
      var note = t('Converted ' + pdf.numPages + ' page' + (pdf.numPages === 1 ? '' : 's') + ' from ' + file.name + '.',
                   'اتحول ' + pdf.numPages + ' صفحة من ' + file.name + '.');
      if (emptyPages) {
        note += ' ' + t(emptyPages + ' page' + (emptyPages === 1 ? '' : 's') + ' had no text and came out empty.',
                        emptyPages + ' صفحة مفيهاش نص ونزلت فاضية.');
      }
      showDownload(blob, baseName(file.name) + '.docx', note);
      say(t('Done. Check the file before you use it.', 'خلص. راجع الملف قبل ما تستخدمه.'));
      setTimeout(function () { progress(null); }, 800);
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
      fail(t('This file is ' + fmt(f.size) + '. The limit is 20 MB.',
             'الملف حجمه ' + fmt(f.size) + '. الحد الأقصى 20 ميجا.'));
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
