/* PDF to Word core: reads the text layout of a PDF page and rebuilds it as
   paragraphs and tables. Runs in the browser and in Node (for tests). */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PDF2WordCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ALEF = '\u0627\u0623\u0625\u0622\u0671';
  var LAM = '\u0644';
  var MARKS = '\u064B\u064C\u064D\u064E\u064F\u0650\u0651\u0652\u0653\u0654\u0655\u0656\u0657\u0658\u0670\u06D6\u06D7\u06D8\u06D9\u06DA\u06DB\u06DC\u06DF\u06E0\u06E1\u06E2\u06E3\u06E4\u06E7\u06E8\u06EA\u06EB\u06EC\u06ED';
  var NON_JOINING = '\u0621\u0623\u0624\u0625\u0626\u0627\u0629\u062F\u0630\u0631\u0632\u0648\u0622\u0671';
  var ARTICLE_PREFIX = '\u0648\u0628\u0643\u0641\u0644'; /* و ب ك ف ل */
  var RTL_RE = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
  var RTL_CHAR_RE = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
  var LATIN_RE = /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF]/;
  var BULLET_RE = /^\s*(?:[\u2022\u25AA\u25E6\u25CF\u00B7\u2023\u2043\u2219\uF0B7*\u2013\u2014-]|[\u0661-\u0669\u06F1-\u06F9\d]{1,2}\s*[.)\u066B\u066C]|[a-zA-Z][.)])\s+/;

  function isRtlChar(ch) { return RTL_CHAR_RE.test(ch); }

  function directionOf(text) {
    var rtl = 0, ltr = 0;
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (RTL_CHAR_RE.test(ch)) rtl++;
      else if (LATIN_RE.test(ch)) ltr++;
    }
    return rtl > ltr ? 'rtl' : 'ltr';
  }

  /* ---- Arabic text repair -------------------------------------------------
     Some PDF writers store a lam-alef ligature (لا لأ لإ لآ) as one glyph and
     give its two letters in the order they are drawn, alef first, so the text
     layer reads "ال" where the document says "لا". Swapping every such pair
     would break the definite article, so the swap is limited to the places a
     ligature can hide:
       - any alef with hamza (أ إ آ) before a lam: the article never uses those,
         so the pair is always a ligature;
       - a plain alef before a lam inside a word, when the letter before it is
         not one of the article prefixes (و ب ك ف ل) and the lam is not the last
         letter of the word (a word ending in -ال is spelled, not ligated);
       - a word that is exactly "ال", which is the standalone word "لا".
  */
  /* Words that contain an alef next to a lam are the only ones a ligature can
     damage, so the vocabulary only needs those. */
  var VOCAB = null;
  function setVocabulary(words) {
    VOCAB = null;
    if (!words) return;
    var list = String(words).split(/\s+/);
    var set = Object.create(null);
    for (var i = 0; i < list.length; i++) if (list[i]) set[list[i]] = 1;
    VOCAB = set;
  }
  function inVocab(w) { return !!(VOCAB && VOCAB[w]); }

  var PAIR_RE = /[\u0627\u0623\u0625\u0622]\u0644/g;

  /* Every way of reading one ambiguous pair in a word: the text as it stands,
     and each pair swapped back to lam-alef. */
  function pairVariants(word) {
    var out = [];
    var m;
    PAIR_RE.lastIndex = 0;
    while ((m = PAIR_RE.exec(word))) {
      var i = m.index;
      var variant = word.slice(0, i) + LAM + word.charAt(i) + word.slice(i + 2);
      out.push(variant);
    }
    return out;
  }

  function impossibleLigature(word) {
    return /[\u0627][\u0623\u0625\u0622]\u0644/.test(word);
  }

  /* A ligature that some writers store alef-first is only swapped back when the
     swapped word is a known Arabic word and the text as it stands is not. */
  function repairWord(word, force) {
    if (!word) return word;
    if (impossibleLigature(word)) {
      return word.replace(/([\u0627])([\u0623\u0625\u0622])\u0644/g, '$1' + LAM + '$2');
    }
    if (!VOCAB || inVocab(word)) return word;
    var variants = pairVariants(word);
    for (var i = 0; i < variants.length; i++) {
      if (inVocab(variants[i])) return variants[i];
    }
    return word;
  }

  /* Does this text look like a document whose lam-alef ligatures were stored
     alef-first? Two independent signs: a sequence that correct Arabic cannot
     contain, or several words that only make sense once swapped. */
  function looksLigatureBroken(text) {
    var words = String(text || '').split(/[^\u0621-\u064A\u0671-\u06D3]+/);
    var impossible = 0, swapped = 0, ambiguous = 0;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (!w) continue;
      if (impossibleLigature(w)) { impossible++; continue; }
      if (!VOCAB) continue;
      if (!PAIR_RE.test(w)) continue;
      PAIR_RE.lastIndex = 0;
      if (inVocab(w)) continue;
      ambiguous++;
      var variants = pairVariants(w);
      for (var v = 0; v < variants.length; v++) if (inVocab(variants[v])) { swapped++; break; }
    }
    return impossible > 0 || (swapped >= 3 && swapped >= ambiguous * 0.15);
  }

  function fixArabic(text, opts) {
    if (!text) return text;
    opts = opts || {};
    var out = text;
    if (/[\uFB50-\uFDFF\uFE70-\uFEFF]/.test(out)) {
      try { out = out.normalize('NFKC'); } catch (e) {}
    }
    /* A diacritic separated from its letter by a space belongs on the letter. */
    out = out.replace(new RegExp('\\s+([' + MARKS + '])', 'g'), '$1');
    out = out.replace(/\u0640{2,}/g, '\u0640');
    if (opts.repair === true) {
      out = out.replace(/[\u0621-\u064A\u0671-\u06D3]+/g, function (word) {
        return repairWord(word);
      });
    }
    return out;
  }

  /* ---- items -> lines ---------------------------------------------------- */

  var LIGATURE_MODE = false;
  function setLigatureMode(on) { LIGATURE_MODE = !!on; }

  /* Apply the word-level repair to a finished page model. Kept separate from
     extraction so the whole document can be checked first: the repair only runs
     when the text layer really did store its ligatures alef-first. */
  function repairText(text) {
    if (!text) return text;
    if (!LIGATURE_MODE && !impossibleLigature(text)) return text;
    return text.replace(/[\u0621-\u064A\u0671-\u06D3]+/g, function (word) {
      if (LIGATURE_MODE && word === '\u0627\u0644') return '\u0644\u0627';
      return repairWord(word);
    });
  }

  function repairPages(pages) {
    for (var i = 0; i < pages.length; i++) {
      var page = pages[i];
      if (!page || !page.blocks) continue;
      for (var b = 0; b < page.blocks.length; b++) {
        var block = page.blocks[b];
        if (block.type === 'table') {
          for (var r = 0; r < block.rows.length; r++) {
            for (var c = 0; c < block.rows[r].length; c++) block.rows[r][c] = repairText(block.rows[r][c]);
          }
        } else {
          if (block.text) block.text = repairText(block.text);
          if (block.runs) {
            for (var k = 0; k < block.runs.length; k++) block.runs[k].text = repairText(block.runs[k].text);
          }
        }
      }
    }
    return pages;
  }

  function isBoldFont(name, item) {
    if (!name) return false;
    return /bold|black|heavy|semibold|demi/i.test(name);
  }

  function itemDir(text) {
    if (!text) return null;
    var rtl = 0, ltr = 0;
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (RTL_CHAR_RE.test(ch)) rtl++;
      else if (LATIN_RE.test(ch)) ltr++;
    }
    if (rtl > ltr) return 'rtl';
    if (ltr > 0) return 'ltr';
    return null;
  }

  /* Order items the way they are read. Items come in visual order (left to
     right); a right-to-left line is read from the right, and a Latin run inside
     it keeps its own left-to-right order. */
  function orderItems(items, dir) {
    var groups = [];
    var last = null;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var cls = itemDir(it.s);
      if (!cls) cls = last ? last.cls : dir;
      if (!last || last.cls !== cls) { last = { cls: cls, items: [] }; groups.push(last); }
      last.items.push(it);
    }
    if (dir === 'rtl') groups.reverse();
    var out = [];
    for (var g = 0; g < groups.length; g++) {
      var grp = groups[g];
      if (grp.cls === 'rtl') {
        for (var k = grp.items.length - 1; k >= 0; k--) out.push(grp.items[k]);
      } else {
        for (var m = 0; m < grp.items.length; m++) out.push(grp.items[m]);
      }
    }
    return out;
  }

  function joinItems(items, dir, size) {
    var out = '';
    var prev = null;
    var need = Math.max(0.5, size * (dir === 'rtl' ? 0.22 : 0.16));
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var s = it.s;
      if (!s) continue;
      if (prev) {
        var gap = dir === 'rtl' ? (prev.x - (it.x + it.w)) : (it.x - (prev.x + prev.w));
        if (gap > need && !/^\s/.test(s) && !/\s$/.test(out)) out += ' ';
      }
      out += s;
      prev = it;
    }
    return out;
  }

  function buildLines(items, opts) {
    var rows = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (typeof it.str !== 'string' || !it.str.length) continue;
      var tr = it.transform || [1, 0, 0, 1, 0, 0];
      var size = Math.sqrt(tr[2] * tr[2] + tr[3] * tr[3]) || it.height || 10;
      rows.push({
        x: tr[4], y: tr[5], w: it.width || 0, size: size, i: i, s: it.str,
        bold: isBoldFont(it.fontName, it)
      });
    }
    if (!rows.length) return [];
    rows.sort(function (a, b) { return (b.y - a.y) || (a.x - b.x); });
    var lines = [];
    var cur = null;
    for (var j = 0; j < rows.length; j++) {
      var r = rows[j];
      var tol = Math.max(1.4, Math.min(cur ? cur.size : r.size, r.size) * 0.45);
      if (!cur || Math.abs(r.y - cur.y) > tol) {
        cur = { y: r.y, size: r.size, items: [r] };
        lines.push(cur);
      } else {
        cur.items.push(r);
        if (r.size > cur.size) cur.size = r.size;
        cur.y = (cur.y * (cur.items.length - 1) + r.y) / cur.items.length;
      }
    }
    for (var k = 0; k < lines.length; k++) finishLine(lines[k], opts);
    return lines.filter(function (l) { return l.text.length > 0; });
  }

  function finishLine(line, opts) {
    var items = line.items.slice().sort(function (a, b) { return a.x - b.x; });
    var raw = '';
    for (var i = 0; i < items.length; i++) raw += items[i].s;
    line.dir = directionOf(raw);
    var ordered = orderItems(items, line.dir);
    line.text = fixArabic(joinItems(ordered, line.dir, line.size).replace(/\s+/g, ' ').trim());
    var runs = [];
    var need = Math.max(0.5, line.size * (line.dir === 'rtl' ? 0.22 : 0.16));
    var prevItem = null;
    for (var j = 0; j < ordered.length; j++) {
      var it = ordered[j];
      var txt = it.s;
      if (!txt) continue;
      if (prevItem) {
        var gap = line.dir === 'rtl' ? (prevItem.x - (it.x + it.w)) : (it.x - (prevItem.x + prevItem.w));
        var tail = runs.length ? runs[runs.length - 1].text : '';
        if (gap > need && !/^\s/.test(txt) && !/\s$/.test(tail)) txt = ' ' + txt;
      }
      var last = runs[runs.length - 1];
      if (last && last.bold === it.bold) last.text += txt;
      else runs.push({ text: txt, bold: !!it.bold });
      prevItem = it;
    }
    for (var r2 = 0; r2 < runs.length; r2++) runs[r2].text = fixArabic(runs[r2].text, false, false);
    line.runs = runs;
    line.left = Infinity; line.right = -Infinity;
    var boldChars = 0, allChars = 0;
    for (var m = 0; m < items.length; m++) {
      line.left = Math.min(line.left, items[m].x);
      line.right = Math.max(line.right, items[m].x + items[m].w);
      var len = items[m].s.replace(/\s/g, '').length;
      allChars += len;
      if (items[m].bold) boldChars += len;
    }
    if (!isFinite(line.left)) { line.left = 0; line.right = 0; }
    line.bold = allChars > 0 && boldChars / allChars > 0.6;
    line.items = items;
    return line;
  }

  /* ---- lines -> table blocks -------------------------------------------- */

  var BULLET_GLYPH_RE = /^[\u2022\u25AA\u25E6\u25CF\u2023\u2043\u2219\uF0B7\uF0A7\u00B7*\u2013\u2014-]$/;

  function lineCells(line) {
    var items = line.items.slice();
    /* a list bullet sits in its own little column; it is not a table cell */
    if (items.length > 1) {
      var first = line.dir === 'rtl' ? items[items.length - 1] : items[0];
      if (first && BULLET_GLYPH_RE.test(first.s.trim())) {
        items = items.filter(function (x) { return x !== first; });
      }
    }
    var cells = [];
    var cur = null;
    var size = line.size || 10;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it.s || !it.s.trim()) continue;
      if (!cur) { cur = { left: it.x, right: it.x + it.w, items: [it] }; }
      else {
        var gap = it.x - cur.right;
        if (gap > size * 1.2) { cells.push(cur); cur = { left: it.x, right: it.x + it.w, items: [it] }; }
        else { cur.items.push(it); if (it.x + it.w > cur.right) cur.right = it.x + it.w; }
      }
    }
    if (cur) cells.push(cur);
    for (var c = 0; c < cells.length; c++) {
      var cell = cells[c];
      var raw = cell.items.map(function (x) { return x.s; }).join('');
      var dir = directionOf(raw);
      var ordered = orderItems(cell.items, dir);
      cell.dir = dir;
      cell.text = fixArabic(joinItems(ordered, dir, size).replace(/\s+/g, ' ').trim(), { repair: false });
    }
    return cells;
  }

  function near(a, b, tol) { return Math.abs(a - b) <= tol; }

  function alignScore(cols, cells, tol) {
    var hits = 0;
    for (var i = 0; i < cells.length; i++) {
      for (var j = 0; j < cols.length; j++) {
        if (near(cells[i].left, cols[j], tol)) { hits++; break; }
      }
    }
    return hits;
  }

  function detectTables(lines, pageWidth) {
    var tol = Math.max(4, (pageWidth || 600) * 0.012);
    var out = [];
    var i = 0;
    while (i < lines.length) {
      var cells = lineCells(lines[i]);
      if (cells.length < 2) { i++; continue; }
      var cols = cells.map(function (c) { return c.left; });
      var rows = [{ line: lines[i], cells: cells }];
      var j = i + 1;
      var gaps = [];
      while (j < lines.length) {
        var c2 = lineCells(lines[j]);
        var prevLine = rows[rows.length - 1].line;
        var dy = prevLine.y - lines[j].y;
        if (c2.length >= 2 && alignScore(cols, c2, tol) >= Math.max(2, c2.length - 1) && dy < prevLine.size * 4) {
          rows.push({ line: lines[j], cells: c2 });
          gaps.push(dy);
          j++;
          continue;
        }
        /* a wrapped cell: one fragment that sits inside a single column */
        if (c2.length === 1 && rows.length && dy < (median(gaps) || prevLine.size * 1.4) * 1.25) {
          var cell = c2[0];
          var colIdx = -1;
          for (var cj = 0; cj < cols.length; cj++) if (near(cell.left, cols[cj], tol)) { colIdx = cj; break; }
          var nextCol = colIdx + 1 < cols.length ? cols[colIdx + 1] : Infinity;
          if (colIdx >= 0 && cell.right < nextCol - tol) {
            var row = rows[rows.length - 1];
            var target = null;
            for (var rc = 0; rc < row.cells.length; rc++) if (near(row.cells[rc].left, cell.left, tol)) { target = row.cells[rc]; break; }
            if (target) { target.text = (target.text + ' ' + cell.text).trim(); j++; continue; }
          }
        }
        break;
      }
      var colCount = 0;
      for (var q = 0; q < rows.length; q++) colCount = Math.max(colCount, rows[q].cells.length);
      if (rows.length >= 2 && colCount >= 2) {
        out.push({ start: i, end: j - 1, rows: rows, cols: cols });
        i = j;
      } else {
        i++;
      }
    }
    return out;
  }

  function median(arr) {
    if (!arr.length) return 0;
    var a = arr.slice().sort(function (x, y) { return x - y; });
    return a[Math.floor(a.length / 2)];
  }

  /* Line spacing: the smallest gap that still shows up often. Paragraph gaps are
     bigger than line gaps, and a plain average or median lands between the two. */
  function leading(values) {
    if (!values.length) return 0;
    var hist = {};
    var best = 0;
    for (var i = 0; i < values.length; i++) {
      var key = Math.round(values[i] * 2) / 2;
      hist[key] = (hist[key] || 0) + 1;
      if (hist[key] > best) best = hist[key];
    }
    var keys = Object.keys(hist).map(Number).sort(function (a, b) { return a - b; });
    for (var k = 0; k < keys.length; k++) {
      if (hist[keys[k]] >= best * 0.4) return keys[k];
    }
    return keys[0] || 0;
  }

  function mode(values) {
    var hist = {};
    var best = null, bestCount = 0;
    for (var i = 0; i < values.length; i++) {
      var key = Math.round(values[i] * 2) / 2;
      hist[key] = (hist[key] || 0) + 1;
      if (hist[key] > bestCount) { bestCount = hist[key]; best = key; }
    }
    return best;
  }

  /* ---- lines -> paragraphs ---------------------------------------------- */

  function groupParagraphs(lines) {
    if (!lines.length) return { paragraphs: [], body: 10 };
    var sizes = [], gaps = [];
    var lefts = [], rights = [];
    for (var i = 0; i < lines.length; i++) {
      for (var c = 0; c < Math.max(1, lines[i].text.length); c += 1) sizes.push(lines[i].size);
      lefts.push(lines[i].left); rights.push(lines[i].right);
      if (i > 0) {
        var d = lines[i - 1].y - lines[i].y;
        if (d > 0.4) gaps.push(d);
      }
    }
    var body = mode(sizes) || 10;
    var lead = leading(gaps.filter(function (g) { return g < body * 2.6; })) || body * 1.2;
    if (!(lead > 0)) lead = body * 1.2;
    lefts.sort(function (a, b) { return a - b; });
    rights.sort(function (a, b) { return a - b; });
    var leftMargin = lefts[Math.floor(lefts.length * 0.1)];
    var rightMargin = rights[Math.floor(rights.length * 0.9)];
    var width = Math.max(1, rightMargin - leftMargin);

    var out = [];
    var cur = null;
    for (var p = 0; p < lines.length; p++) {
      var L = lines[p];
      var fresh = !cur;
      if (!fresh) {
        var dy = cur.lastY - L.y;
        if (dy > lead * 1.4 || dy > lead + body * 0.55) fresh = true;
        else if (L.size > cur.sizeMax * 1.16 || L.size < cur.sizeMax * 0.84) fresh = true;
        else if (Math.abs(L.size - body) > body * 0.16) fresh = true;
        else if (L.dir !== cur.dir) fresh = true;
        else if (BULLET_RE.test(L.text) || cur.bullet) fresh = true;
        else if (L.bold && !cur.bold && L.text.length < 90) fresh = true;
        else {
          /* a line that stops well short of the margin ends its paragraph,
             whichever edge the page is aligned to */
          if ((cur.lastRight - cur.lastLeft) < width * 0.82) fresh = true;
        }
      }
      if (fresh) {
        cur = {
          text: L.text, dir: L.dir, bold: L.bold, sizeMax: L.size,
          sizeSum: L.size * L.text.length, chars: L.text.length,
          lastY: L.y, right: L.right, lastLeft: L.left, left: L.left, lastRight: L.right,
          runs: L.runs.map(function (r) { return { text: r.text, bold: r.bold }; }),
          bullet: BULLET_RE.test(L.text)
        };
        out.push(cur);
      } else {
        var lastRun = cur.runs[cur.runs.length - 1];
        if (cur.dir !== 'rtl' && /[A-Za-z]-$/.test(cur.text) && /^[a-z]/.test(L.text) && lastRun) {
          lastRun.text = lastRun.text.replace(/-$/, '');
          for (var li = 0; li < L.runs.length; li++) {
            var lr = L.runs[li];
            var llast = cur.runs[cur.runs.length - 1];
            if (llast && llast.bold === lr.bold) llast.text += lr.text;
            else cur.runs.push({ text: lr.text, bold: lr.bold });
          }
        } else {
          var tail = cur.runs[cur.runs.length - 1];
          if (tail && !/\s$/.test(tail.text)) tail.text += ' ';
          else if (!tail) cur.runs.push({ text: ' ', bold: false });
          for (var lj = 0; lj < L.runs.length; lj++) {
            var run = L.runs[lj];
            var lastR = cur.runs[cur.runs.length - 1];
            if (lastR && lastR.bold === run.bold) lastR.text += run.text;
            else cur.runs.push({ text: run.text, bold: run.bold });
          }
        }
        cur.text = cur.runs.map(function (r) { return r.text; }).join('').replace(/\s+/g, ' ').trim();
        cur.sizeSum += L.size * L.text.length;
        cur.chars += L.text.length;
        if (L.size > cur.sizeMax) cur.sizeMax = L.size;
        cur.lastY = L.y; cur.lastLeft = L.left; cur.lastRight = L.right;
        if (L.right > cur.right) cur.right = L.right;
        cur.bold = cur.bold && L.bold;
      }
    }
    for (var q = 0; q < out.length; q++) {
      var para = out[q];
      para.avgSize = para.chars ? para.sizeSum / para.chars : para.sizeMax;
      para.dir = directionOf(para.text);
      var t = para.text.replace(/\s+/g, ' ').trim();
      var m = t.match(BULLET_RE);
      if (m) { para.bullet = true; para.text = t.slice(m[0].length).trim(); para.runs = stripBullet(para.runs); }
    }
    return { paragraphs: out, body: body };
  }

  function stripBullet(runs) {
    var out = runs.map(function (r) { return { text: r.text, bold: r.bold }; });
    for (var i = 0; i < out.length; i++) {
      var m = out[i].text.match(BULLET_RE);
      if (m) { out[i].text = out[i].text.slice(m[0].length); return out; }
      if (out[i].text.trim()) return out;
    }
    return out;
  }

  function headingLevel(para, body) {
    if (para.text.length > 140) return 0;
    var ratio = para.avgSize / body;
    if (ratio >= 1.5) return 1;
    if (ratio >= 1.24) return 2;
    if (ratio >= 1.1) return 3;
    return 0;
  }

  /* ---- one page ---------------------------------------------------------- */

  function buildPage(textContent, opts) {
    opts = opts || {};
    var items = (textContent && textContent.items) || [];
    var lines = buildLines(items, opts);
    var pageWidth = opts.pageWidth || 0;
    if (!pageWidth) {
      for (var i = 0; i < lines.length; i++) pageWidth = Math.max(pageWidth, lines[i].right);
    }
    var tables = detectTables(lines, pageWidth);
    var blocks = [];
    var tableByStart = {};
    for (var t = 0; t < tables.length; t++) tableByStart[tables[t].start] = tables[t];
    var pending = [];
    var flush = function () {
      if (!pending.length) return;
      var g = groupParagraphs(pending);
      for (var k = 0; k < g.paragraphs.length; k++) {
        var p = g.paragraphs[k];
        blocks.push({
          type: 'paragraph', text: p.text, runs: p.runs, dir: p.dir,
          size: p.avgSize, body: g.body, bold: p.bold,
          heading: headingLevel(p, g.body), bullet: !!p.bullet
        });
      }
      pending = [];
    };
    var i2 = 0;
    while (i2 < lines.length) {
      var table = tableByStart[i2];
      if (table) {
        flush();
        blocks.push(buildTableBlock(table, pageWidth));
        i2 = table.end + 1;
      } else {
        pending.push(lines[i2]);
        i2++;
      }
    }
    flush();
    var chars = 0;
    for (var b = 0; b < blocks.length; b++) {
      if (blocks[b].type === 'paragraph') chars += blocks[b].text.length;
      else for (var r = 0; r < blocks[b].rows.length; r++) for (var c = 0; c < blocks[b].rows[r].length; c++) chars += blocks[b].rows[r][c].length;
    }
    return { blocks: blocks, chars: chars, pageWidth: pageWidth };
  }

  function buildTableBlock(table, pageWidth) {
    var rows = table.rows;
    var colCount = 0;
    var text = '';
    for (var i = 0; i < rows.length; i++) {
      colCount = Math.max(colCount, rows[i].cells.length);
      for (var c = 0; c < rows[i].cells.length; c++) text += rows[i].cells[c].text + ' ';
    }
    var dir = directionOf(text);
    var tol = Math.max(4, (pageWidth || 600) * 0.012);
    var cols = table.cols.slice().sort(function (a, b) { return a - b; });
    var out = [];
    for (var r = 0; r < rows.length; r++) {
      var cells = new Array(colCount).fill('');
      for (var k = 0; k < rows[r].cells.length; k++) {
        var cell = rows[r].cells[k];
        var idx = k;
        for (var j = 0; j < cols.length; j++) if (near(cell.left, cols[j], tol)) { idx = j; break; }
        if (idx >= colCount) idx = colCount - 1;
        cells[idx] = cells[idx] ? cells[idx] + ' ' + cell.text : cell.text;
      }
      out.push(cells);
    }
    if (dir === 'rtl') for (var q = 0; q < out.length; q++) out[q].reverse();
    return { type: 'table', rows: out, dir: dir, cols: colCount };
  }

  /* ---- OCR text ---------------------------------------------------------- */

  function buildPageFromText(text, opts) {
    opts = opts || {};
    /* OCR engines sprinkle direction marks and stray spaces into the text */
    var raw = String(text || '').replace(/\r/g, '')
      .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '')
      .replace(/[ \t]+([,.;:!?\u060C\u061B\u061F])/g, '$1');
    var blocks = [];
    var lines = raw.split('\n');
    var body = opts.body || 11;
    var cur = null;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].replace(/\s+$/, '');
      if (!line.trim()) { cur = null; continue; }
      var clean = line.trim();
      var dir = directionOf(clean);
      var m = clean.match(BULLET_RE);
      if (cur && !m && dir === cur.dir && clean.length > 0) {
        cur.text = (cur.text + ' ' + clean).replace(/\s+/g, ' ').trim();
        cur.runs.push({ text: ' ' + clean, bold: false });
      } else {
        cur = { type: 'paragraph', text: clean, runs: [{ text: clean, bold: false }], dir: dir, size: body, body: body, bold: false, heading: 0, bullet: !!m };
        if (m) { cur.text = clean.slice(m[0].length).trim(); cur.runs = [{ text: cur.text, bold: false }]; }
        blocks.push(cur);
      }
    }
    for (var b = 0; b < blocks.length; b++) {
      blocks[b].text = fixArabic(blocks[b].text, true, true);
      blocks[b].runs = blocks[b].runs.map(function (r) { return { text: fixArabic(r.text, false, false), bold: r.bold }; });
    }
    var chars = 0;
    for (var k = 0; k < blocks.length; k++) chars += blocks[k].text.length;
    return { blocks: blocks, chars: chars, ocr: true };
  }

  /* ---- docx -------------------------------------------------------------- */

  function buildDocx(pages, D, opts) {
    opts = opts || {};
    var children = [];
    var total = 0;
    var bodySize = opts.bodySize || 11;
    for (var i = 0; i < pages.length; i++) {
      var page = pages[i];
      if (!page || !page.blocks || !page.blocks.length) continue;
      if (children.length) children.push(new D.Paragraph({ children: [new D.PageBreak()] }));
      for (var b = 0; b < page.blocks.length; b++) {
        var block = page.blocks[b];
        if (block.type === 'table') {
          children.push(tableToDocx(block, D));
          total += 40;
          continue;
        }
        if (!block.text) continue;
        var size = Math.max(16, Math.round((block.size || bodySize) * 2));
        var rtl = block.dir === 'rtl';
        var runs = [];
        for (var r = 0; r < block.runs.length; r++) {
          var run = block.runs[r];
          if (!run.text) continue;
          runs.push(new D.TextRun({
            text: run.text,
            bold: !!run.bold || block.heading > 0,
            size: size,
            rightToLeft: rtl,
            font: rtl ? 'Arial' : 'Calibri'
          }));
        }
        if (!runs.length) continue;
        var o = {
          children: runs,
          bidirectional: rtl,
          alignment: rtl ? D.AlignmentType.RIGHT : D.AlignmentType.LEFT,
          spacing: { after: block.bullet ? 60 : 120, line: 276 }
        };
        if (block.heading === 1) o.heading = D.HeadingLevel.HEADING_1;
        else if (block.heading === 2) o.heading = D.HeadingLevel.HEADING_2;
        else if (block.heading === 3) o.heading = D.HeadingLevel.HEADING_3;
        if (block.bullet && !block.heading) o.bullet = { level: 0 };
        children.push(new D.Paragraph(o));
        total += block.text.length;
      }
    }
    if (!children.length || total < 10) return Promise.resolve(null);
    var doc = new D.Document({
      creator: 'Tools Library',
      title: 'Converted from PDF',
      sections: [{ properties: {}, children: children }]
    });
    return D.Packer.toBlob(doc);
  }

  function tableToDocx(block, D) {
    var rows = block.rows.map(function (cells) {
      return new D.TableRow({
        children: cells.map(function (text) {
          return new D.TableCell({
            children: [new D.Paragraph({
              children: [new D.TextRun({
                text: text || '',
                size: 21,
                rightToLeft: block.dir === 'rtl',
                font: block.dir === 'rtl' ? 'Arial' : 'Calibri'
              })],
              bidirectional: block.dir === 'rtl',
              alignment: block.dir === 'rtl' ? D.AlignmentType.RIGHT : D.AlignmentType.LEFT
            })],
            margins: { top: 60, bottom: 60, left: 90, right: 90 }
          });
        })
      });
    });
    var opts = {
      rows: rows,
      width: { size: 100, type: D.WidthType.PERCENTAGE },
      borders: {
        top: { style: D.BorderStyle.SINGLE, size: 4, color: '999999' },
        bottom: { style: D.BorderStyle.SINGLE, size: 4, color: '999999' },
        left: { style: D.BorderStyle.SINGLE, size: 4, color: '999999' },
        right: { style: D.BorderStyle.SINGLE, size: 4, color: '999999' },
        insideHorizontal: { style: D.BorderStyle.SINGLE, size: 4, color: '999999' },
        insideVertical: { style: D.BorderStyle.SINGLE, size: 4, color: '999999' }
      }
    };
    if (block.dir === 'rtl') opts.visuallyRightToLeft = true;
    return new D.Table(opts);
  }

  return {
    version: '3.0',
    buildLines: buildLines,
    lineCells: lineCells,
    detectTables: detectTables,
    groupParagraphs: groupParagraphs,
    buildPage: buildPage,
    buildPageFromText: buildPageFromText,
    buildDocx: buildDocx,
    fixArabic: fixArabic,
    repairWord: repairWord,
    repairText: repairText,
    repairPages: repairPages,
    setLigatureMode: setLigatureMode,
    setVocabulary: setVocabulary,
    looksLigatureBroken: looksLigatureBroken,
    directionOf: directionOf
  };
});
