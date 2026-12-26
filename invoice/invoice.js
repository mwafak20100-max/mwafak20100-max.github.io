/* Invoice generator — tools-library.pages.dev/invoice/
   Runs entirely in the browser: no upload, no account, no network calls. */
(function () {
  'use strict';

  var PT = 72, DPI = 200, S = DPI / PT;      // canvas pixels per PDF point
  var A4W = 595.28, A4H = 841.89;            // A4 in points
  var PW = Math.round(A4W * S), PH = Math.round(A4H * S);
  var M = 40, CW = A4W - M * 2, BOT = A4H - 48;

  var CUR = {USD:'$',EUR:'€',GBP:'£',SAR:'SAR',AED:'AED',EGP:'EGP',KWD:'KWD',QAR:'QAR',JOD:'JOD',
    MAD:'MAD',DZD:'DZD',TND:'TND',LYD:'LYD',IQD:'IQD',OMR:'OMR',BHD:'BHD',TRY:'₺',INR:'₹',
    PKR:'PKR',BDT:'৳',NGN:'₦',KES:'KES',ZAR:'R',IDR:'Rp',MYR:'RM',PHP:'₱',BRL:'R$',MXN:'MX$',
    CAD:'C$',AUD:'A$',CNY:'¥',JPY:'¥',CHF:'CHF',SEK:'kr',NOK:'kr',DKK:'kr',PLN:'zł',RUB:'₽',UAH:'₴'};

  var T = {
    en: {
      dir:'ltr', brand:'Invoice generator', allTools:'All tools', switchLang:'العربية',
      seller:'Your details', client:'Bill to', invoicedata:'Invoice', items:'Items',
      totals:'Discount and tax', extra:'Notes and terms',
      name:'Business or your name', addr:'Address', phone:'Phone', email:'Email',
      taxid:'Tax / VAT number', logo:'Logo', logoPick:'Upload a logo', logoClear:'Remove logo',
      logoHint:'PNG, JPG or SVG from your device. It stays in this browser.',
      pickClient:'Saved clients', saveClient:'Save this client', delClient:'Delete',
      newClient:'— new client —', clientName:'Client name',
      number:'Invoice number', date:'Invoice date', due:'Payment due', currency:'Currency',
      template:'Template', accent:'Colour',
      tplModern:'Modern', tplClassic:'Classic', tplMinimal:'Minimal',
      desc:'Description', qty:'Qty', price:'Unit price', amount:'Amount',
      addItem:'+ Add a line', saveProduct:'Save as product', delRow:'Remove line',
      prodHint:'Start typing a saved product name to fill its price.',
      discount:'Discount', discPct:'%', discAmt:'amount', tax:'Tax / VAT %',
      notes:'Notes', terms:'Payment terms', notesPh:'Thank you for your business.',
      termsPh:'Payment within 14 days to the account below.',
      btnPdf:'Download PDF', btnPrint:'Print', btnNew:'New invoice', btnSample:'Fill a sample',
      pagesOne:'1 page', pagesMany:'{n} pages', saved:'Saved in this browser.',
      clientSaved:'Client saved.', clientDeleted:'Client deleted.', productSaved:'Product saved.',
      newDone:'New invoice started.', sampleDone:'Sample filled in.', logoBig:'That image is too large (max 2 MB).',
      noName:'Add the client name first.', pdfDone:'PDF downloaded.', pdfErr:'Could not build the PDF.',
      restored:'Your last invoice was restored from this browser.',
      // invoice sheet labels
      sInvoice:'INVOICE', sBillTo:'BILL TO', sFrom:'FROM', sNo:'Invoice no.', sDate:'Date',
      sDue:'Due', sDesc:'Description', sQty:'Qty', sPrice:'Unit price', sAmount:'Amount',
      sSub:'Subtotal', sDisc:'Discount', sTax:'Tax', sTotal:'Total', sNotes:'Notes',
      sTerms:'Payment terms', sPage:'Page {a} of {b}', sEmpty:'No items yet.',
      required:'Required fields: invoice number and date, your name and address, the client name, at least one line with a description, a quantity and a price, and the tax rate that applies to you.'
    },
    ar: {
      dir:'rtl', brand:'مولّد الفواتير', allTools:'كل الأدوات', switchLang:'English',
      seller:'بياناتك', client:'الفاتورة على', invoicedata:'الفاتورة', items:'البنود',
      totals:'الخصم والضريبة', extra:'ملاحظات وشروط',
      name:'اسم الشركة أو اسمك', addr:'العنوان', phone:'التليفون', email:'الإيميل',
      taxid:'الرقم الضريبي', logo:'اللوجو', logoPick:'ارفع لوجو', logoClear:'شيل اللوجو',
      logoHint:'صورة PNG أو JPG أو SVG من جهازك، وبتفضل في المتصفح ده.',
      pickClient:'عملاء محفوظين', saveClient:'احفظ العميل', delClient:'حذف',
      newClient:'— عميل جديد —', clientName:'اسم العميل',
      number:'رقم الفاتورة', date:'تاريخ الفاتورة', due:'تاريخ السداد', currency:'العملة',
      template:'القالب', accent:'اللون',
      tplModern:'عصري', tplClassic:'كلاسيك', tplMinimal:'بسيط',
      desc:'الوصف', qty:'الكمية', price:'سعر الوحدة', amount:'الإجمالي',
      addItem:'+ بند جديد', saveProduct:'احفظ كمنتج', delRow:'شيل البند',
      prodHint:'اكتب أول حروف اسم منتج محفوظ وهو يملأ السعر لوحده.',
      discount:'الخصم', discPct:'%', discAmt:'مبلغ', tax:'الضريبة %',
      notes:'ملاحظات', terms:'شروط الدفع', notesPh:'شكرًا لتعاملكم معنا.',
      termsPh:'السداد خلال ١٤ يوم على الحساب المذكور.',
      btnPdf:'تنزيل PDF', btnPrint:'طباعة', btnNew:'فاتورة جديدة', btnSample:'املأ مثال',
      pagesOne:'صفحة واحدة', pagesMany:'{n} صفحات', saved:'محفوظة في المتصفح ده.',
      clientSaved:'العميل اتحفظ.', clientDeleted:'العميل اتحذف.', productSaved:'المنتج اتحفظ.',
      newDone:'فاتورة جديدة.', sampleDone:'اتملى مثال جاهز.', logoBig:'الصورة كبيرة (٢ ميجا بحد أقصى).',
      noName:'اكتب اسم العميل الأول.', pdfDone:'الـPDF نزل.', pdfErr:'مش قادر أعمل الـPDF.',
      restored:'رجّعنا آخر فاتورة كانت محفوظة في المتصفح ده.',
      sInvoice:'فاتورة', sBillTo:'فاتورة على', sFrom:'من', sNo:'رقم الفاتورة', sDate:'التاريخ',
      sDue:'السداد', sDesc:'الوصف', sQty:'الكمية', sPrice:'سعر الوحدة', sAmount:'الإجمالي',
      sSub:'الإجمالي قبل الخصم', sDisc:'الخصم', sTax:'الضريبة', sTotal:'الإجمالي المستحق',
      sNotes:'ملاحظات', sTerms:'شروط الدفع', sPage:'صفحة {a} من {b}', sEmpty:'مفيش بنود لسه.',
      required:'الحقول اللي مينفعش تنقص: رقم الفاتورة وتاريخها، اسمك وعنوانك، اسم العميل، وبند واحد على الأقل فيه وصف وكمية وسعر، ونسبة الضريبة اللي تنطبق عليك.'
    }
  };

  var KEY_DRAFT = 'tl-inv-draft-v1', KEY_CLIENTS = 'tl-inv-clients-v1',
      KEY_PRODUCTS = 'tl-inv-products-v1', KEY_LANG = 'tl-inv-lang-v1',
      KEY_LOGO = 'tl-inv-logo-v1';

  var ACCENTS = ['#2563eb', '#0f766e', '#b45309', '#7c3aed', '#1f2328'];

  /* ---------- small helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function num(v) { var n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; }
  function round2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }
  function fmt(n) {
    return new Intl.NumberFormat('en-US', {minimumFractionDigits:2, maximumFractionDigits:2}).format(round2(n));
  }
  function money(n, cur) { return (CUR[cur] || cur) + ' ' + fmt(n); }
  function todayISO() { var d = new Date(); return d.toISOString().slice(0, 10); }
  function addDays(iso, n) {
    var d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function showDate(iso) {
    if (!iso) return '';
    var p = String(iso).split('-');
    return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : String(iso);
  }
  function store(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  function load(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function toast(el, text, kind) {
    if (!el) return;
    el.textContent = text;
    el.className = 'msg on ' + (kind || 'ok');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.className = 'msg'; }, 3200);
  }

  /* ---------- form ---------- */
  function rowHTML(L, it) {
    it = it || {};
    return '<div class="row">' +
      '<div class="r1">' +
        '<div><label class="f">' + L.desc + '</label>' +
        '<input class="i-desc" type="text" list="prod-names" value="' + esc(it.desc || '') + '"></div>' +
        '<div><label class="f">' + L.qty + '</label>' +
        '<input class="i-qty" type="number" min="0" step="0.01" inputmode="decimal" value="' + esc(it.qty == null ? 1 : it.qty) + '"></div>' +
        '<div><label class="f">' + L.price + '</label>' +
        '<input class="i-price" type="number" min="0" step="0.01" inputmode="decimal" value="' + esc(it.price == null ? '' : it.price) + '"></div>' +
      '</div>' +
      '<div class="r2">' +
        '<button type="button" class="iconbtn i-save">' + L.saveProduct + '</button>' +
        '<button type="button" class="iconbtn del i-del" aria-label="' + L.delRow + '">✕</button>' +
        '<span class="amt"></span>' +
      '</div>' +
    '</div>';
  }

  function formHTML(L) {
    var curOpts = Object.keys(CUR).map(function (c) {
      return '<option value="' + c + '"' + (c === 'USD' ? ' selected' : '') + '>' + c + '  (' + CUR[c] + ')</option>';
    }).join('');
    var sw = ACCENTS.map(function (c, i) {
      return '<button type="button" class="sw" data-accent="' + c + '" style="background:' + c +
        '" aria-pressed="' + (i === 0) + '" aria-label="' + c + '"></button>';
    }).join('');
    return '' +
    '<fieldset><legend>' + L.seller + '</legend>' +
      '<label class="f" for="f-seller-name">' + L.name + '</label>' +
      '<input id="f-seller-name" type="text" autocomplete="organization">' +
      '<div class="grid2" style="margin-top:10px">' +
        '<div><label class="f" for="f-seller-phone">' + L.phone + '</label>' +
          '<input id="f-seller-phone" type="tel" autocomplete="tel"></div>' +
        '<div><label class="f" for="f-seller-email">' + L.email + '</label>' +
          '<input id="f-seller-email" type="email" autocomplete="email"></div>' +
      '</div>' +
      '<div style="margin-top:10px"><label class="f" for="f-seller-addr">' + L.addr + '</label>' +
        '<textarea id="f-seller-addr" rows="2"></textarea></div>' +
      '<div style="margin-top:10px"><label class="f" for="f-seller-tax">' + L.taxid + '</label>' +
        '<input id="f-seller-tax" type="text"></div>' +
      '<div style="margin-top:12px"><span class="f">' + L.logo + '</span>' +
        '<div class="logo-box">' +
          '<label class="btn alt small" style="cursor:pointer">' + L.logoPick +
            '<input id="f-logo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden></label>' +
          '<img id="f-logo-img" alt="" hidden>' +
          '<button type="button" class="iconbtn" id="f-logo-clear" hidden>' + L.logoClear + '</button>' +
        '</div><p class="hint">' + L.logoHint + '</p></div>' +
    '</fieldset>' +

    '<fieldset><legend>' + L.client + '</legend>' +
      '<label class="f" for="f-client-pick">' + L.pickClient + '</label>' +
      '<select id="f-client-pick"><option value="">' + L.newClient + '</option></select>' +
      '<div style="margin-top:10px"><label class="f" for="f-client-name">' + L.clientName + '</label>' +
        '<input id="f-client-name" type="text"></div>' +
      '<div class="grid2" style="margin-top:10px">' +
        '<div><label class="f" for="f-client-phone">' + L.phone + '</label><input id="f-client-phone" type="tel"></div>' +
        '<div><label class="f" for="f-client-email">' + L.email + '</label><input id="f-client-email" type="email"></div>' +
      '</div>' +
      '<div style="margin-top:10px"><label class="f" for="f-client-addr">' + L.addr + '</label>' +
        '<textarea id="f-client-addr" rows="2"></textarea></div>' +
      '<div style="margin-top:10px"><label class="f" for="f-client-tax">' + L.taxid + '</label>' +
        '<input id="f-client-tax" type="text"></div>' +
      '<div class="actions"><button type="button" class="btn small alt" id="f-client-save">' + L.saveClient + '</button>' +
        '<button type="button" class="btn small ghost" id="f-client-del">' + L.delClient + '</button></div>' +
    '</fieldset>' +

    '<fieldset><legend>' + L.invoicedata + '</legend>' +
      '<div class="grid2">' +
        '<div><label class="f" for="f-number">' + L.number + '</label><input id="f-number" type="text"></div>' +
        '<div><label class="f" for="f-currency">' + L.currency + '</label><select id="f-currency">' + curOpts + '</select></div>' +
      '</div>' +
      '<div class="grid2" style="margin-top:10px">' +
        '<div><label class="f" for="f-date">' + L.date + '</label><input id="f-date" type="date"></div>' +
        '<div><label class="f" for="f-due">' + L.due + '</label><input id="f-due" type="date"></div>' +
      '</div>' +
      '<div style="margin-top:12px"><span class="f">' + L.template + '</span>' +
        '<div class="tpls" role="group">' +
          '<button type="button" class="tpl" data-tpl="modern" aria-pressed="true">' + L.tplModern + '</button>' +
          '<button type="button" class="tpl" data-tpl="classic" aria-pressed="false">' + L.tplClassic + '</button>' +
          '<button type="button" class="tpl" data-tpl="minimal" aria-pressed="false">' + L.tplMinimal + '</button>' +
        '</div></div>' +
      '<div style="margin-top:12px"><span class="f">' + L.accent + '</span>' +
        '<div class="tpls" style="gap:10px" role="group">' + sw + '</div></div>' +
    '</fieldset>' +

    '<fieldset><legend>' + L.items + '</legend>' +
      '<div id="items"></div>' +
      '<datalist id="prod-names"></datalist>' +
      '<div class="actions"><button type="button" class="btn small" id="f-add">' + L.addItem + '</button></div>' +
      '<p class="hint">' + L.prodHint + '</p>' +
    '</fieldset>' +

    '<fieldset><legend>' + L.totals + '</legend>' +
      '<div class="grid3">' +
        '<div><label class="f" for="f-discount">' + L.discount + '</label>' +
          '<input id="f-discount" type="number" min="0" step="0.01" inputmode="decimal" value="0"></div>' +
        '<div><label class="f" for="f-discount-type">' + L.discount + '</label>' +
          '<select id="f-discount-type"><option value="pct">' + L.discPct + '</option><option value="amt">' + L.discAmt + '</option></select></div>' +
        '<div><label class="f" for="f-tax">' + L.tax + '</label>' +
          '<input id="f-tax" type="number" min="0" step="0.01" inputmode="decimal" value="0"></div>' +
      '</div>' +
    '</fieldset>' +

    '<fieldset><legend>' + L.extra + '</legend>' +
      '<label class="f" for="f-notes">' + L.notes + '</label>' +
      '<textarea id="f-notes" rows="2" placeholder="' + esc(L.notesPh) + '"></textarea>' +
      '<div style="margin-top:10px"><label class="f" for="f-terms">' + L.terms + '</label>' +
        '<textarea id="f-terms" rows="2" placeholder="' + esc(L.termsPh) + '"></textarea></div>' +
    '</fieldset>' +

    '<div class="actions">' +
      '<button type="button" class="btn" id="f-pdf">' + L.btnPdf + '</button>' +
      '<button type="button" class="btn alt" id="f-print">' + L.btnPrint + '</button>' +
      '<button type="button" class="btn ghost" id="f-new">' + L.btnNew + '</button>' +
      '<button type="button" class="btn ghost" id="f-sample">' + L.btnSample + '</button>' +
    '</div>';
  }

  function readForm() {
    var items = [];
    var rows = document.querySelectorAll('#items .row');
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      items.push({
        desc: r.querySelector('.i-desc').value,
        qty: num(r.querySelector('.i-qty').value),
        price: num(r.querySelector('.i-price').value)
      });
    }
    var tplBtn = document.querySelector('.tpl[aria-pressed="true"]');
    var swBtn = document.querySelector('.sw[aria-pressed="true"]');
    return {
      seller: {
        name: $('f-seller-name').value, addr: $('f-seller-addr').value,
        phone: $('f-seller-phone').value, email: $('f-seller-email').value,
        tax: $('f-seller-tax').value
      },
      client: {
        name: $('f-client-name').value, addr: $('f-client-addr').value,
        phone: $('f-client-phone').value, email: $('f-client-email').value,
        tax: $('f-client-tax').value
      },
      inv: {
        number: $('f-number').value, date: $('f-date').value, due: $('f-due').value,
        currency: $('f-currency').value,
        template: tplBtn ? tplBtn.getAttribute('data-tpl') : 'modern',
        accent: swBtn ? swBtn.getAttribute('data-accent') : ACCENTS[0],
        discount: num($('f-discount').value),
        discountType: $('f-discount-type').value,
        tax: num($('f-tax').value),
        notes: $('f-notes').value, terms: $('f-terms').value
      },
      items: items
    };
  }

  function totalsOf(d) {
    var sub = 0;
    d.items.forEach(function (it) { sub += num(it.qty) * num(it.price); });
    var disc = d.inv.discountType === 'pct' ? sub * num(d.inv.discount) / 100 : num(d.inv.discount);
    if (disc > sub) disc = sub;
    var base = sub - disc;
    var tax = base * num(d.inv.tax) / 100;
    return {sub: round2(sub), disc: round2(disc), base: round2(base), tax: round2(tax), total: round2(base + tax)};
  }

  /* ---------- canvas renderer ---------- */
  var INK = '#1f2328', MUTED = '#6b7280', LINE = '#e2e6ee';
  var FAM_SANS = '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Noto Sans",Arial,sans-serif';
  var FAM_SERIF = 'Georgia,"Times New Roman","Noto Serif",serif';

  function setFont(g, size, weight, fam) {
    g.font = (weight || 400) + ' ' + (size * S).toFixed(2) + 'px ' + (fam || FAM_SANS);
  }
  function meas(g, s) { return g.measureText(String(s)).width / S; }
  function draw(g, s, x, y, o) {
    o = o || {};
    setFont(g, o.size || 10, o.weight || 400, o.fam);
    g.fillStyle = o.color || INK;
    g.textAlign = o.align || 'left';
    g.direction = o.dir || 'ltr';
    if (o.alpha != null) { g.globalAlpha = o.alpha; }
    g.fillText(String(s), x * S, y * S);
    g.globalAlpha = 1;
  }
  function wrapLines(g, str, maxW, o) {
    setFont(g, o.size, o.weight, o.fam);
    var words = String(str == null ? '' : str).replace(/\s+/g, ' ').trim().split(' ');
    var out = [], cur = '';
    function addWord(w) {
      var t = cur ? cur + ' ' + w : w;
      if (meas(g, t) <= maxW) { cur = t; return; }
      if (cur) { out.push(cur); cur = ''; }
      if (meas(g, w) <= maxW) { cur = w; return; }
      var piece = '';
      for (var k = 0; k < w.length; k++) {
        if (piece && meas(g, piece + w[k]) > maxW) { out.push(piece); piece = w[k]; }
        else { piece += w[k]; }
      }
      cur = piece;
    }
    for (var i = 0; i < words.length; i++) addWord(words[i]);
    if (cur) out.push(cur);
    return out;
  }
  function hexA(hex, a) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16), gg = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ',' + gg + ',' + b + ',' + a + ')';
  }
  function line(g, x1, y1, x2, y2, color, w) {
    g.strokeStyle = color || LINE; g.lineWidth = (w || 0.8) * S;
    g.beginPath(); g.moveTo(x1 * S, y1 * S); g.lineTo(x2 * S, y2 * S); g.stroke();
  }
  function box(g, x, y, w, h, color) { g.fillStyle = color; g.fillRect(x * S, y * S, w * S, h * S); }
  function drawLogo(g, img, x, y, maxW, maxH) {
    if (!img || !img.complete || !img.naturalWidth) return 0;
    var k = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
    var dw = img.naturalWidth * k, dh = img.naturalHeight * k;
    g.drawImage(img, x * S, y * S, dw * S, dh * S);
    return dw;
  }
  function contactLine(o) {
    var parts = [];
    if (o.phone) parts.push(o.phone);
    if (o.email) parts.push(o.email);
    if (o.tax) parts.push(o.tax);
    return parts.join('  ·  ');
  }

  /* header of a page; returns the y where content may start */
  function drawHeader(g, d, L, tpl, accent, rtl) {
    var fam = tpl === 'classic' ? FAM_SERIF : FAM_SANS;
    var startX = rtl ? A4W - M : M, endX = rtl ? M : A4W - M;
    var startA = rtl ? 'right' : 'left', endA = rtl ? 'left' : 'right';
    var s = d.seller, y = 0;

    if (tpl === 'modern') {
      var bandH = 102;
      box(g, 0, 0, A4W, bandH, accent);
      var lw = 0, nameX = startX;
      if (d._logo && d._logo.complete && d._logo.naturalWidth) {
        var k = Math.min(118 / d._logo.naturalWidth, 44 / d._logo.naturalHeight);
        lw = d._logo.naturalWidth * k;
        drawLogo(g, d._logo, rtl ? startX - lw : startX, 26, 118, 44);
        nameX = rtl ? startX - lw - 14 : startX + lw + 14;
      }
      var nameSize = 15, nameTxt = s.name || '';
      var room = Math.abs((rtl ? startX - lw - 14 : startX + lw + 14) - endX) - 150;
      setFont(g, nameSize, 700, fam);
      while (nameSize > 9 && meas(g, nameTxt) > room) { nameSize -= 1; setFont(g, nameSize, 700, fam); }
      draw(g, nameTxt, nameX, 46, {size:nameSize, weight:700, color:'#fff', align:startA, fam:fam});
      var c = contactLine(s);
      if (c) draw(g, c, nameX, 62, {size:8.6, color:'#fff', align:startA, alpha:.86, fam:fam});
      draw(g, L.sInvoice, endX, 54, {size:22, weight:700, color:'#fff', align:endA, fam:fam});
      if (s.addr) {
        var al = wrapLines(g, s.addr, CW * 0.6, {size:8.6, fam:fam}).slice(0, 2);
        al.forEach(function (t, i) { draw(g, t, startX, 118 + i * 11, {size:8.6, color:MUTED, align:startA, fam:fam}); });
        y = 118 + al.length * 11;
      } else { y = 118; }
      return y + 8;
    }

    if (tpl === 'classic') {
      var cx = A4W / 2;
      if (d._logo) {
        var lw2 = Math.min(150, d._logo.naturalWidth * Math.min(150 / d._logo.naturalWidth, 48 / d._logo.naturalHeight));
        drawLogo(g, d._logo, cx - lw2 / 2, 34, 150, 48);
        y = 34 + Math.min(48, d._logo.naturalHeight * Math.min(150 / d._logo.naturalWidth, 48 / d._logo.naturalHeight));
      } else { y = 34; }
      draw(g, s.name || '', cx, y + 20, {size:18, weight:700, align:'center', fam:fam});
      var c2 = contactLine(s);
      if (c2) draw(g, c2, cx, y + 35, {size:8.8, color:MUTED, align:'center', fam:fam});
      if (s.addr) {
        var al2 = wrapLines(g, s.addr, CW * 0.8, {size:8.8, fam:fam}).slice(0, 2);
        al2.forEach(function (t, i) { draw(g, t, cx, y + 48 + i * 11, {size:8.8, color:MUTED, align:'center', fam:fam}); });
        y += al2.length * 11;
      }
      y += 56;
      line(g, M, y, A4W - M, y, INK, 1.2);
      draw(g, L.sInvoice, startX, y + 20, {size:12, weight:700, align:startA, fam:fam});
      draw(g, d.inv.date ? showDate(d.inv.date) : '', endX, y + 20, {size:9.5, color:MUTED, align:endA, fam:fam});
      return y + 32;
    }

    /* minimal */
    var ny = 58;
    if (d._logo) { drawLogo(g, d._logo, startX, 26, 110, 40); ny = 84; }
    draw(g, s.name || '', startX, ny, {size:12.5, weight:600, align:startA, fam:fam});
    var cy3 = ny;
    var c3 = contactLine(s);
    if (c3) { cy3 = ny + 14; draw(g, c3, startX, cy3, {size:8.6, color:MUTED, align:startA, fam:fam}); }
    if (s.addr) {
      var al3 = wrapLines(g, s.addr, CW * 0.55, {size:8.6, fam:fam}).slice(0, 2);
      al3.forEach(function (t, i) {
        draw(g, t, startX, cy3 + 13 + i * 11, {size:8.6, color:MUTED, align:startA, fam:fam});
      });
      cy3 += 13 + al3.length * 11;
    }
    draw(g, L.sInvoice, endX, 58, {size:26, weight:300, color:accent, align:endA, fam:fam});
    y = Math.max(cy3, 74);
    line(g, M, y + 14, A4W - M, y + 14, LINE, 0.8);
    return y + 28;
  }

  function contHeader(g, d, L, tpl, accent, rtl, pageNo) {
    var startX = rtl ? A4W - M : M, endX = rtl ? M : A4W - M;
    var startA = rtl ? 'right' : 'left', endA = rtl ? 'left' : 'right';
    if (tpl === 'modern') { box(g, 0, 0, A4W, 46, accent); }
    else if (tpl !== 'classic') { box(g, 0, 0, A4W, 5, accent); }
    draw(g, L.sInvoice + ' ' + (d.inv.number || ''), startX, 30, {size:10, weight:600, align:startA, color: tpl === 'modern' ? '#fff' : INK});
    draw(g, showDate(d.inv.date), endX, 30, {size:9, color: tpl === 'modern' ? '#fff' : MUTED, align:endA, alpha: tpl === 'modern' ? .9 : 1});
    if (tpl === 'classic') line(g, M, 40, A4W - M, 40, INK, 1);
    return 62;
  }

  function colEdges(rtl) {
    var W = {idx:24, desc:CW - 24 - 46 - 82 - 90, qty:46, price:82, amt:90};
    var order = ['idx', 'desc', 'qty', 'price', 'amt'];
    var out = {}, cur = rtl ? A4W - M : M;
    order.forEach(function (k) {
      if (rtl) { out[k] = [cur - W[k], cur]; cur -= W[k]; }
      else { out[k] = [cur, cur + W[k]]; cur += W[k]; }
    });
    return out;
  }
  function cellAt(col, rtl, kind, pad) {
    pad = pad == null ? 7 : pad;
    if (kind === 'start') return rtl ? [col[1] - pad, 'right'] : [col[0] + pad, 'left'];
    return rtl ? [col[0] + pad, 'left'] : [col[1] - pad, 'right'];
  }

  function drawTableHead(g, c, y) {
    var L = c.L, tpl = c.tpl, accent = c.accent, rtl = c.rtl, cols = c.cols;
    var h = 20;
    if (tpl === 'modern') {
      box(g, M, y, CW, h, hexA(accent, .10));
    } else if (tpl === 'classic') {
      line(g, M, y, A4W - M, y, INK, 1);
      line(g, M, y + h, A4W - M, y + h, INK, 1);
    }
    var mid = y + h / 2 + 3.2;
    function th(key, text, kind) {
      var p = cellAt(cols[key], rtl, kind, key === 'desc' ? 8 : 7);
      draw(g, text, p[0], mid, {size:8.4, weight:700, color: tpl === 'modern' ? accent : INK, align:p[1], fam:c.fam});
    }
    th('idx', '#', 'start');
    th('desc', L.sDesc, 'start');
    th('qty', L.sQty, 'end');
    th('price', L.sPrice, 'end');
    th('amt', L.sAmount, 'end');
    if (tpl === 'minimal') line(g, M, y + h, A4W - M, y + h, LINE, .8);
    return y + h + 4;
  }

  function drawItemRow(g, it, i, y, c) {
    var cols = c.cols, rtl = c.rtl, tpl = c.tpl, accent = c.accent, fam = c.fam, L = c.L;
    var descW = cols.desc[1] - cols.desc[0] - 16;
    var lines = wrapLines(g, it.desc || '', descW, {size:9.6, fam:fam});
    if (!lines.length) lines = [''];
    var rh = Math.max(24, lines.length * 12.6 + 11);
    if (tpl === 'modern' && i % 2 === 1) box(g, M, y, CW, rh, '#f8fafc');
    if (tpl === 'classic') {
      line(g, M, y + rh, A4W - M, y + rh, LINE, .8);
      ['desc', 'qty', 'price', 'amt'].forEach(function (k) {
        line(g, cols[k][rtl ? 1 : 0], y, cols[k][rtl ? 1 : 0], y + rh, LINE, .7);
      });
      line(g, cols.amt[rtl ? 0 : 1], y, cols.amt[rtl ? 0 : 1], y + rh, LINE, .7);
    } else if (tpl === 'minimal') {
      line(g, M, y + rh, A4W - M, y + rh, LINE, .6);
    }
    var base = y + 15;
    var p = cellAt(cols.idx, rtl, 'start', 7);
    draw(g, String(i + 1), p[0], base, {size:9, color:MUTED, align:p[1], fam:fam});
    p = cellAt(cols.desc, rtl, 'start', 8);
    lines.forEach(function (t, k) {
      draw(g, t, p[0], base + k * 12.6, {size:9.6, align:p[1], fam:fam});
    });
    p = cellAt(cols.qty, rtl, 'end');
    draw(g, String(it.qty == null ? '' : it.qty), p[0], base, {size:9.6, align:p[1], fam:fam});
    p = cellAt(cols.price, rtl, 'end');
    draw(g, fmt(num(it.price)), p[0], base, {size:9.6, align:p[1], fam:fam});
    p = cellAt(cols.amt, rtl, 'end');
    draw(g, fmt(num(it.qty) * num(it.price)), p[0], base, {size:9.6, weight:600, align:p[1], fam:fam});
    return rh;
  }

  function totalsHeight(d, t) {
    var n = 1 + (t.disc > 0 ? 1 : 0) + (num(d.inv.tax) > 0 ? 1 : 0);
    return n * 16 + 34;
  }

  function drawTotals(g, d, t, y, c) {
    var L = c.L, tpl = c.tpl, accent = c.accent, rtl = c.rtl, fam = c.fam, cur = d.inv.currency;
    var w = 250, x0 = rtl ? M : A4W - M - w, h = totalsHeight(d, t);
    if (tpl === 'modern') box(g, x0, y, w, h, '#f6f8fc');
    var rows = [[L.sSub, money(t.sub, cur)]];
    if (t.disc > 0) {
      rows.push([L.sDisc + (d.inv.discountType === 'pct' ? ' (' + num(d.inv.discount) + '%)' : ''), '− ' + money(t.disc, cur)]);
    }
    if (num(d.inv.tax) > 0) rows.push([L.sTax + ' (' + num(d.inv.tax) + '%)', money(t.tax, cur)]);
    var ly = y + 14;
    var lStart = rtl ? x0 + w - 12 : x0 + 12, lA = rtl ? 'right' : 'left';
    var lEnd = rtl ? x0 + 12 : x0 + w - 12, eA = rtl ? 'left' : 'right';
    rows.forEach(function (r) {
      draw(g, r[0], lStart, ly, {size:9, color:MUTED, align:lA, fam:fam});
      draw(g, r[1], lEnd, ly, {size:9.6, align:eA, fam:fam});
      ly += 16;
    });
    var ty = y + h - 26;
    if (tpl === 'classic') line(g, x0, ty - 6, x0 + w, ty - 6, INK, 1);
    if (tpl === 'minimal') line(g, x0, ty - 6, x0 + w, ty - 6, accent, 1.2);
    if (tpl === 'modern') box(g, x0, ty, w, 26, accent);
    var tcol = tpl === 'modern' ? '#fff' : INK;
    draw(g, L.sTotal, lStart, ty + 17, {size:10, weight:700, color:tcol, align:lA, fam:fam});
    draw(g, money(t.total, cur), lEnd, ty + 17, {size:12, weight:700, color: tpl === 'modern' ? '#fff' : accent, align:eA, fam:fam});
    return y + h;
  }

  function drawTextBlock(g, label, text, y, c) {
    if (!text) return y;
    var L = c.L, rtl = c.rtl, fam = c.fam;
    var x = rtl ? A4W - M : M, a = rtl ? 'right' : 'left';
    draw(g, label, x, y + 9, {size:8.4, weight:700, color:MUTED, align:a, fam:fam});
    var lines = wrapLines(g, text, CW, {size:9.4, fam:fam});
    lines.forEach(function (t, i) {
      draw(g, t, x, y + 23 + i * 12.4, {size:9.4, align:a, fam:fam});
    });
    return y + 26 + lines.length * 12.4;
  }
  function textBlockHeight(g, text, c) {
    if (!text) return 0;
    return 26 + wrapLines(g, text, CW, {size:9.4, fam:c.fam}).length * 12.4;
  }

  function drawInfo(g, d, L, y, c) {
    var rtl = c.rtl, fam = c.fam;
    var startX = rtl ? A4W - M : M, startA = rtl ? 'right' : 'left';
    var endX = rtl ? M : A4W - M, endA = rtl ? 'left' : 'right';
    var colW = CW * 0.52;

    draw(g, L.sBillTo, startX, y + 8, {size:8, weight:700, color:MUTED, align:startA, fam:fam});
    var cy = y + 24;
    var nl = wrapLines(g, d.client.name || '', colW, {size:11.5, weight:700, fam:fam}).slice(0, 2);
    nl.forEach(function (t, i) { draw(g, t, startX, cy + i * 14, {size:11.5, weight:700, align:startA, fam:fam}); });
    cy += Math.max(1, nl.length) * 14;
    if (d.client.addr) {
      var al = wrapLines(g, d.client.addr, colW, {size:9.4, fam:fam}).slice(0, 3);
      al.forEach(function (t, i) { draw(g, t, startX, cy + 4 + i * 12, {size:9.4, color:'#3d434c', align:startA, fam:fam}); });
      cy += 4 + al.length * 12;
    }
    var cc = contactLine(d.client);
    if (cc) { draw(g, cc, startX, cy + 6, {size:9, color:MUTED, align:startA, fam:fam}); cy += 12; }

    var rows = [[L.sNo, d.inv.number || ''], [L.sDate, showDate(d.inv.date)], [L.sDue, showDate(d.inv.due)]];
    var my = y + 14;
    rows.forEach(function (r) {
      if (!r[1]) return;
      if (rtl) {
        draw(g, r[0], M + 118, my, {size:8.6, color:MUTED, align:'left', fam:fam});
        draw(g, r[1], M, my, {size:9.6, weight:600, align:'left', fam:fam});
      } else {
        draw(g, r[0], A4W - M - 118, my, {size:8.6, color:MUTED, align:'left', fam:fam});
        draw(g, r[1], A4W - M, my, {size:9.6, weight:600, align:'right', fam:fam});
      }
      my += 14;
    });

    return Math.max(cy, my) + 12;
  }

  function renderPages(d, L, dpi) {
    S = (dpi || 200) / PT;
    PW = Math.round(A4W * S); PH = Math.round(A4H * S);
    var tpl = d.inv.template || 'modern', accent = d.inv.accent || ACCENTS[0];
    var rtl = L.dir === 'rtl', fam = tpl === 'classic' ? FAM_SERIF : FAM_SANS;
    var cols = colEdges(rtl), pages = [];
    var c = {L:L, tpl:tpl, accent:accent, rtl:rtl, fam:fam, cols:cols};

    function blank() {
      var cv = document.createElement('canvas'); cv.width = PW; cv.height = PH;
      var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, PW, PH);
      pages.push(cv); return g;
    }
    function startPage(withHead) {
      var g = blank();
      var y;
      if (pages.length === 1) {
        y = drawHeader(g, d, L, tpl, accent, rtl);
        y = drawInfo(g, d, L, y, c);
      } else {
        y = contHeader(g, d, L, tpl, accent, rtl, pages.length);
      }
      if (withHead) y = drawTableHead(g, c, y);
      return {g:g, y:y};
    }

    var st = startPage(true);
    var g = st.g, y = st.y;

    if (!d.items.length) {
      draw(g, L.sEmpty, rtl ? A4W - M : M, y + 16, {size:9.6, color:MUTED, align: rtl ? 'right' : 'left', fam:fam});
      y += 30;
    }
    d.items.forEach(function (it, i) {
      var probe = wrapLines(g, it.desc || '', cols.desc[1] - cols.desc[0] - 16, {size:9.6, fam:fam});
      var rh = Math.max(24, (probe.length || 1) * 12.6 + 11);
      if (y + rh > BOT) { st = startPage(true); g = st.g; y = st.y; }
      y += drawItemRow(g, it, i, y, c);
    });
    if (tpl === 'classic' && d.items.length) line(g, M, y, A4W - M, y, INK, 1);

    var t = totalsOf(d);
    var th = totalsHeight(d, t);
    if (y + th + 6 > BOT) { st = startPage(false); g = st.g; y = st.y; }
    y = drawTotals(g, d, t, y + 8, c) + 14;

    [['notes', L.sNotes, d.inv.notes], ['terms', L.sTerms, d.inv.terms]].forEach(function (b) {
      var bh = textBlockHeight(g, b[2], c);
      if (!bh) return;
      if (y + bh > BOT) { st = startPage(false); g = st.g; y = st.y; }
      y = drawTextBlock(g, b[1], b[2], y, c) + 6;
    });

    /* footers */
    var total = pages.length;
    pages.forEach(function (cv, i) {
      var gg = cv.getContext('2d');
      line(gg, M, A4H - 38, A4W - M, A4H - 38, LINE, .7);
      var label = L.sPage.replace('{a}', String(i + 1)).replace('{b}', String(total));
      draw(gg, label, A4W / 2, A4H - 24, {size:8.2, color:MUTED, align:'center', fam:fam});
      var side = d.inv.number ? L.sNo + ' ' + d.inv.number : '';
      if (side) {
        draw(gg, side, rtl ? A4W - M : M, A4H - 24, {size:8.2, color:MUTED, align: rtl ? 'right' : 'left', fam:fam});
      }
    });
    return pages;
  }

  /* ---------- PDF writer (JPEG page images inside a real A4 PDF) ---------- */
  function pdfU8(imgs) {
    var enc = new TextEncoder(), parts = [], len = 0;
    function put(u8) { parts.push(u8); len += u8.length; }
    function str(s) { put(enc.encode(s)); }
    var offsets = [];
    function beginObj(n) { offsets[n] = len; str(n + ' 0 obj\n'); }
    function endObj() { str('endobj\n'); }
    var nPages = imgs.length, total = 2 + nPages * 3;
    str('%PDF-1.4\n');
    put(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));
    beginObj(1);
    str('<< /Type /Catalog /Pages 2 0 R >>\n'); endObj();
    beginObj(2);
    var kids = [];
    for (var i = 0; i < nPages; i++) kids.push((3 + i * 3) + ' 0 R');
    str('<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + nPages + ' >>\n'); endObj();
    for (var k = 0; k < nPages; k++) {
      var pObj = 3 + k * 3, cObj = 4 + k * 3, iObj = 5 + k * 3, im = imgs[k];
      beginObj(pObj);
      str('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + A4W.toFixed(2) + ' ' + A4H.toFixed(2) + '] ' +
          '/Resources << /XObject << /Im0 ' + iObj + ' 0 R >> /ProcSet [/PDF /ImageC] >> ' +
          '/Contents ' + cObj + ' 0 R >>\n');
      endObj();
      var content = 'q ' + A4W.toFixed(2) + ' 0 0 ' + A4H.toFixed(2) + ' 0 0 cm /Im0 Do Q\n';
      beginObj(cObj);
      str('<< /Length ' + content.length + ' >>\nstream\n' + content + 'endstream\n');
      endObj();
      beginObj(iObj);
      str('<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h +
          ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.bytes.length + ' >>\nstream\n');
      put(im.bytes);
      str('\nendstream\n');
      endObj();
    }
    var xref = len;
    str('xref\n0 ' + (total + 1) + '\n');
    str('0000000000 65535 f \n');
    for (var o = 1; o <= total; o++) {
      str(('0000000000' + offsets[o]).slice(-10) + ' 00000 n \n');
    }
    str('trailer\n<< /Size ' + (total + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    var out = new Uint8Array(len), at = 0;
    for (var pi = 0; pi < parts.length; pi++) { out.set(parts[pi], at); at += parts[pi].length; }
    return out;
  }

  function pdfBytes(imgs) { return new Blob([pdfU8(imgs)], {type:'application/pdf'}); }

  function canvasJpeg(cv, q) {
    return new Promise(function (res, rej) {
      cv.toBlob(function (b) {
        if (!b) { rej(new Error('jpeg')); return; }
        b.arrayBuffer().then(function (ab) {
          res({bytes:new Uint8Array(ab), w:cv.width, h:cv.height});
        }, rej);
      }, 'image/jpeg', q || 0.92);
    });
  }

  function buildPDF(canvases) {
    return Promise.all(canvases.map(function (cv) { return canvasJpeg(cv); }))
      .then(function (imgs) { return pdfBytes(imgs); });
  }

  /* ---------- app wiring ---------- */
  var App = {lang:'en', L:T.en, logo:'', logoImg:null, clients:[], products:[], tPrev:0, tSave:0};

  function updateAmounts() {
    var rows = document.querySelectorAll('#items .row');
    for (var i = 0; i < rows.length; i++) {
      var q = num(rows[i].querySelector('.i-qty').value);
      var p = num(rows[i].querySelector('.i-price').value);
      var el = rows[i].querySelector('.amt');
      if (el) el.textContent = money(q * p, $('f-currency').value);
    }
  }

  function refresh(full) {
    var d = readForm();
    d._logo = App.logoImg;
    var pages = renderPages(d, App.L, full ? 200 : 110);
    var host = $('pages');
    if (host) {
      host.innerHTML = '';
      pages.forEach(function (cv, i) {
        var w = document.createElement('div');
        w.appendChild(cv);
        if (pages.length > 1) {
          var p = document.createElement('p');
          p.className = 'pgnum';
          p.textContent = (i + 1) + ' / ' + pages.length;
          w.appendChild(p);
        }
        host.appendChild(w);
      });
    }
    var info = $('pages-info');
    if (info) info.textContent = pages.length === 1 ? App.L.pagesOne : App.L.pagesMany.replace('{n}', pages.length);
    updateAmounts();
    return pages;
  }

  function schedulePreview() {
    clearTimeout(App.tPrev);
    App.tPrev = setTimeout(function () { refresh(false); }, 140);
  }
  function scheduleSave() {
    clearTimeout(App.tSave);
    App.tSave = setTimeout(saveDraft, 700);
  }
  function saveDraft() {
    store(KEY_DRAFT, readForm());
  }

  function setTpl(v) {
    var btns = document.querySelectorAll('.tpl');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-tpl') === v ? 'true' : 'false');
    }
    refresh(false);
  }
  function setAccent(v) {
    var btns = document.querySelectorAll('.sw');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-accent') === v ? 'true' : 'false');
    }
    refresh(false);
  }

  function setLogo(dataUrl, persist) {
    App.logo = dataUrl || '';
    if (persist) { try { dataUrl ? localStorage.setItem(KEY_LOGO, dataUrl) : localStorage.removeItem(KEY_LOGO); } catch (e) {} }
    var img = $('f-logo-img'), clear = $('f-logo-clear');
    if (!dataUrl) {
      App.logoImg = null;
      if (img) { img.hidden = true; img.removeAttribute('src'); }
      if (clear) clear.hidden = true;
      refresh(false);
      return;
    }
    var im = new Image();
    im.onload = function () { App.logoImg = im; refresh(false); };
    im.onerror = function () { App.logoImg = null; refresh(false); };
    im.src = dataUrl;
    if (img) { img.src = dataUrl; img.hidden = false; }
    if (clear) clear.hidden = false;
  }

  function renderClients(selectedName) {
    var sel = $('f-client-pick');
    if (!sel) return;
    var html = '<option value="">' + App.L.newClient + '</option>';
    App.clients.forEach(function (c, i) {
      html += '<option value="' + i + '"' + (c.name === selectedName ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    });
    sel.innerHTML = html;
  }
  function loadClient(i) {
    var c = App.clients[parseInt(i, 10)];
    if (!c) return;
    $('f-client-name').value = c.name || '';
    $('f-client-addr').value = c.addr || '';
    $('f-client-phone').value = c.phone || '';
    $('f-client-email').value = c.email || '';
    $('f-client-tax').value = c.tax || '';
    refresh(false); scheduleSave();
  }
  function saveClient() {
    var c = {
      name: $('f-client-name').value.trim(), addr: $('f-client-addr').value,
      phone: $('f-client-phone').value, email: $('f-client-email').value, tax: $('f-client-tax').value
    };
    if (!c.name) { toast($('msg'), App.L.noName, 'err'); return; }
    var at = -1;
    App.clients.forEach(function (x, i) { if (x.name.toLowerCase() === c.name.toLowerCase()) at = i; });
    if (at >= 0) App.clients[at] = c; else App.clients.push(c);
    store(KEY_CLIENTS, App.clients);
    renderClients(c.name);
    toast($('msg'), App.L.clientSaved, 'ok');
  }
  function deleteClient() {
    var sel = $('f-client-pick');
    if (!sel || sel.value === '') { toast($('msg'), App.L.noClient, 'err'); return; }
    App.clients.splice(parseInt(sel.value, 10), 1);
    store(KEY_CLIENTS, App.clients);
    renderClients();
    toast($('msg'), App.L.clientDeleted, 'ok');
  }
  function renderProducts() {
    var dl = $('prod-names');
    if (!dl) return;
    dl.innerHTML = App.products.map(function (p) {
      return '<option value="' + esc(p.name) + '">' + esc(p.price || '') + '</option>';
    }).join('');
  }
  function addRow(it) {
    var host = $('items');
    var div = document.createElement('div');
    div.innerHTML = rowHTML(App.L, it);
    host.appendChild(div.firstChild);
  }

  function defaults() {
    var today = todayISO();
    return {
      seller:{name:'', addr:'', phone:'', email:'', tax:''},
      client:{name:'', addr:'', phone:'', email:'', tax:''},
      inv:{number:'INV-0001', date:today, due:addDays(today, 14), currency:'USD',
           template:'modern', accent:ACCENTS[0], discount:0, discountType:'pct', tax:0,
           notes:'', terms:''},
      items:[{desc:'', qty:1, price:''}]
    };
  }

  function sampleData() {
    var today = todayISO(), ar = App.lang === 'ar';
    return {
      seller:{
        name: ar ? 'شركة النور للتوريدات' : 'Nour Trading Co.',
        addr: ar ? '24 شارع السوق، الدور الخامس' : '24 Market Street, 5th floor',
        phone: '+1 555 0100', email:'hello@example.com', tax:'TX-104-882'
      },
      client:{
        name: ar ? 'استوديو برايت لاين' : 'Brightline Studio',
        addr: ar ? '8 شارع الجنينة' : '8 Garden Road',
        phone:'+1 555 0142', email:'accounts@example.com', tax:''
      },
      inv:{number:'INV-0042', date:today, due:addDays(today, 14), currency:'USD',
           template:'modern', accent:ACCENTS[0], discount:5, discountType:'pct', tax:10,
           notes: ar ? 'شكرًا لتعاملكم معنا.' : 'Thank you for your business.',
           terms: ar ? 'السداد خلال ١٤ يوم على الحساب المذكور.' : 'Payment within 14 days to the account above.'},
      items:[
        {desc: ar ? 'تصميم موقع — خمس صفحات' : 'Website design — five pages', qty:1, price:1200},
        {desc: ar ? 'صيانة شهرية' : 'Monthly maintenance', qty:3, price:150},
        {desc: ar ? 'تصميم لوجو' : 'Logo design', qty:1, price:400}
      ]
    };
  }

  function fill(d) {
    d = d || defaults();
    d.seller = d.seller || {}; d.client = d.client || {}; d.inv = d.inv || {};
    $('f-seller-name').value = d.seller.name || '';
    $('f-seller-addr').value = d.seller.addr || '';
    $('f-seller-phone').value = d.seller.phone || '';
    $('f-seller-email').value = d.seller.email || '';
    $('f-seller-tax').value = d.seller.tax || '';
    $('f-client-name').value = d.client.name || '';
    $('f-client-addr').value = d.client.addr || '';
    $('f-client-phone').value = d.client.phone || '';
    $('f-client-email').value = d.client.email || '';
    $('f-client-tax').value = d.client.tax || '';
    $('f-number').value = d.inv.number || '';
    $('f-date').value = d.inv.date || '';
    $('f-due').value = d.inv.due || '';
    $('f-currency').value = CUR[d.inv.currency] ? d.inv.currency : 'USD';
    $('f-discount').value = d.inv.discount == null ? 0 : d.inv.discount;
    $('f-discount-type').value = d.inv.discountType || 'pct';
    $('f-tax').value = d.inv.tax == null ? 0 : d.inv.tax;
    $('f-notes').value = d.inv.notes || '';
    $('f-terms').value = d.inv.terms || '';
    var items = d.items && d.items.length ? d.items : [{}];
    $('items').innerHTML = items.map(function (it) { return rowHTML(App.L, it); }).join('');
    var tpl = d.inv.template || 'modern', acc = d.inv.accent || ACCENTS[0];
    Array.prototype.forEach.call(document.querySelectorAll('.tpl'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-tpl') === tpl ? 'true' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('.sw'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-accent') === acc ? 'true' : 'false');
    });
  }

  function readLogo(file) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast($('msg'), App.L.logoBig, 'err'); return; }
    var fr = new FileReader();
    fr.onload = function () { setLogo(String(fr.result), true); scheduleSave(); };
    fr.readAsDataURL(file);
  }

  function newInvoice() {
    var d = readForm();
    var m = /^(.*?)(\d+)(\D*)$/.exec(d.inv.number || '');
    var next = m ? m[1] + String(parseInt(m[2], 10) + 1).padStart(m[2].length, '0') + m[3] : 'INV-0001';
    var fresh = defaults();
    fresh.seller = d.seller;
    fresh.inv.number = next;
    fresh.inv.currency = d.inv.currency;
    fresh.inv.template = d.inv.template;
    fresh.inv.accent = d.inv.accent;
    fresh.inv.tax = d.inv.tax;
    fresh.inv.terms = d.inv.terms;
    fill(fresh);
    renderClients();
    saveDraft();
    refresh(false);
    toast($('msg'), App.L.newDone, 'ok');
  }

  function exportPDF() {
    var btn = $('f-pdf');
    if (btn) btn.disabled = true;
    var pages = refresh(true);
    buildPDF(pages).then(function (blob) {
      var d = readForm();
      var base = String(d.inv.number || 'invoice').replace(/[^A-Za-z0-9._-]+/g, '-');
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = 'invoice-' + base + '.pdf';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
      toast($('msg'), App.L.pdfDone + ' · ' + Math.round(blob.size / 1024) + ' KB', 'ok');
      if (btn) btn.disabled = false;
      refresh(false);
    }).catch(function () {
      toast($('msg'), App.L.pdfErr, 'err');
      if (btn) btn.disabled = false;
      refresh(false);
    });
  }

  function bind() {
    var form = $('form');
    form.addEventListener('input', function (e) {
      var t = e.target;
      if (!t || t.id === 'f-logo') return;
      if (t.classList && t.classList.contains('i-desc')) {
        var hit = App.products.filter(function (x) {
          return x.name.toLowerCase() === String(t.value).trim().toLowerCase();
        })[0];
        if (hit && t.closest) {
          var priceEl = t.closest('.row').querySelector('.i-price');
          if (priceEl && !num(priceEl.value) && num(hit.price)) priceEl.value = hit.price;
        }
      }
      schedulePreview();
      scheduleSave();
    });
    form.addEventListener('change', function (e) {
      var t = e.target;
      if (!t) return;
      if (t.id === 'f-client-pick') { loadClient(t.value); return; }
      if (t.id === 'f-logo') { readLogo(t.files && t.files[0]); return; }
      schedulePreview();
      scheduleSave();
    });
    form.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var el;
      if ((el = t.closest('[data-tpl]'))) { setTpl(el.getAttribute('data-tpl')); scheduleSave(); return; }
      if ((el = t.closest('[data-accent]'))) { setAccent(el.getAttribute('data-accent')); scheduleSave(); return; }
      if ((el = t.closest('#f-add'))) { addRow({qty:1}); refresh(false); scheduleSave(); return; }
      if ((el = t.closest('.i-del'))) {
        var row = t.closest('.row'), all = document.querySelectorAll('#items .row');
        if (all.length > 1) { row.remove(); }
        else {
          row.querySelector('.i-desc').value = '';
          row.querySelector('.i-qty').value = '1';
          row.querySelector('.i-price').value = '';
        }
        refresh(false); scheduleSave(); return;
      }
      if ((el = t.closest('.i-save'))) {
        var r = t.closest('.row'), nm = r.querySelector('.i-desc').value.trim();
        if (!nm) { toast($('msg'), App.L.noName, 'err'); return; }
        var pr = num(r.querySelector('.i-price').value);
        var found = App.products.filter(function (x) { return x.name.toLowerCase() === nm.toLowerCase(); })[0];
        if (found) { found.price = pr; } else { App.products.push({name:nm, price:pr}); }
        store(KEY_PRODUCTS, App.products);
        renderProducts();
        toast($('msg'), App.L.productSaved, 'ok');
        return;
      }
      if ((el = t.closest('#f-client-save'))) { saveClient(); return; }
      if ((el = t.closest('#f-client-del'))) { deleteClient(); return; }
      if ((el = t.closest('#f-logo-clear'))) { setLogo('', true); return; }
      if ((el = t.closest('#f-pdf'))) { exportPDF(); return; }
      if ((el = t.closest('#f-print'))) {
        refresh(true);
        setTimeout(function () {
          window.print();
          setTimeout(function () { refresh(false); }, 400);
        }, 160);
        return;
      }
      if ((el = t.closest('#f-new'))) { newInvoice(); return; }
      if ((el = t.closest('#f-sample'))) {
        fill(sampleData()); renderClients(); refresh(false); scheduleSave();
        toast($('msg'), App.L.sampleDone, 'ok');
        return;
      }
    });
  }

  function init(opts) {
    opts = opts || {};
    App.lang = opts.lang === 'ar' ? 'ar' : 'en';
    App.L = T[App.lang];
    App.clients = load(KEY_CLIENTS, []) || [];
    App.products = load(KEY_PRODUCTS, []) || [];
    var form = $('form');
    if (!form) return;
    form.innerHTML = formHTML(App.L);
    var draft = load(KEY_DRAFT, null);
    if (draft) {
      fill(draft);
      var lg = null;
      try { lg = localStorage.getItem(KEY_LOGO); } catch (e) {}
      if (lg) setLogo(lg);
    } else {
      fill(defaults());
    }
    renderClients(draft && draft.client ? draft.client.name : '');
    renderProducts();
    bind();
    refresh(false);
    if (draft) toast($('msg'), App.L.restored, 'ok');
  }

  window.TLInvoice = {
    init: init,
    _test: {readForm:readForm, renderPages:renderPages, buildPDF:buildPDF, totalsOf:totalsOf,
            fill:fill, sampleData:sampleData, T:T, pdfBytes:pdfBytes, pdfU8:pdfU8, setLogo:setLogo,
            getLogo:function(){return App.logoImg;}, ACCENTS:ACCENTS}
  };
})();
