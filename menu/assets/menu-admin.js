(function () {
  var saved = loadShop();
  var draft = JSON.parse(JSON.stringify(saved));
  var openId = null;
  var dirty = false;

  var el = {
    name: document.getElementById('fName'),
    tagline: document.getElementById('fTagline'),
    whatsapp: document.getElementById('fWhatsapp'),
    currency: document.getElementById('fCurrency'),
    items: document.getElementById('items'),
    countNote: document.getElementById('countNote'),
    addBtn: document.getElementById('addBtn'),
    saveBtn: document.getElementById('saveBtn'),
    saveNote: document.getElementById('saveNote'),
    qr: document.getElementById('qr'),
    menuUrl: document.getElementById('menuUrl'),
    copyUrl: document.getElementById('copyUrl')
  };

  el.name.value = draft.name;
  el.tagline.value = draft.tagline;
  el.whatsapp.value = draft.whatsapp;
  el.currency.value = draft.currency;

  function touch() { dirty = true; renderSave(); }
  ['name', 'tagline', 'whatsapp', 'currency'].forEach(function (k) {
    el[k].addEventListener('input', function () {
      draft[k] = (k === 'whatsapp') ? digitsOnly(el[k].value) : el[k].value;
      if (k === 'whatsapp') el[k].value = draft[k];
      touch();
    });
  });

  function renderSave() {
    el.saveBtn.disabled = !dirty;
    el.saveBtn.textContent = dirty ? 'حفظ التغييرات' : 'كل حاجة محفوظة';
    el.saveNote.textContent = dirty ? 'فيه تغييرات لسه ما اتحفظتش.' : 'التعديلات محفوظة على الجهاز ده.';
  }

  function renderItems() {
    el.countNote.textContent = draft.items.length + ' صنف في المنيو. دوس «تعديل» على أي صنف تغيّر اسمه أو سعره أو وصفه.';
    el.items.innerHTML = '';
    draft.items.forEach(function (it) {
      var box = document.createElement('div');
      box.className = 'admin-item';
      var thumb = it.photo
        ? '<img class="admin-thumb" src="' + esc(photoUrl(it.photo)) + '" alt="" width="44" height="44" loading="lazy">'
        : '<div class="admin-thumb thumb-empty" style="display:flex;align-items:center;justify-content:center;font-size:11px;color:#a9a3a5">صورة</div>';
      var open = openId === it.id;
      var html = '<div class="admin-row">' + thumb +
        '<div class="admin-info"><span class="admin-name">' + esc(it.name || 'صنف جديد') + '</span>' +
        '<span class="admin-meta">' + esc(money(it.price, draft.currency)) + ' · ' + esc(catLabel(it.cat)) + (it.available ? '' : ' · موقوف') + '</span></div>' +
        '<button class="btn btn-ghost btn-small" type="button" data-toggle="' + esc(it.id) + '">' + (open ? 'إغلاق' : 'تعديل') + '</button></div>';
      if (open) {
        html += '<div class="admin-fields">' +
          '<label class="field"><span>اسم الصنف</span><input type="text" data-f="name" data-id="' + esc(it.id) + '" value="' + esc(it.name) + '"></label>' +
          '<label class="field"><span>وصف قصير</span><input type="text" data-f="desc" data-id="' + esc(it.id) + '" value="' + esc(it.desc) + '"></label>' +
          '<label class="field"><span>السعر</span><input type="text" inputmode="numeric" data-f="price" data-id="' + esc(it.id) + '" value="' + esc(it.price) + '"></label>' +
          '<label class="field"><span>القسم</span><select data-f="cat" data-id="' + esc(it.id) + '" style="width:100%;font:inherit;padding:11px 12px;border:1px solid #eceaea;border-radius:10px;background:#fff">' +
            CATS.map(function (c) { return '<option value="' + c.value + '"' + (c.value === it.cat ? ' selected' : '') + '>' + c.label + '</option>'; }).join('') +
          '</select></label>' +
          '<div class="admin-actions">' +
            '<button class="btn btn-small" type="button" data-avail="' + esc(it.id) + '">' + (it.available ? 'إيقاف مؤقت' : 'تفعيل') + '</button>' +
            '<button class="btn btn-ghost btn-small" type="button" data-del="' + esc(it.id) + '">حذف الصنف</button>' +
          '</div>' +
          '<p class="hint">الصور بتتضاف من فريق الخدمة، مش من هنا.</p>' +
        '</div>';
      }
      box.innerHTML = html;
      el.items.appendChild(box);
    });
  }

  el.items.addEventListener('click', function (e) {
    var t = e.target.closest('[data-toggle],[data-avail],[data-del]');
    if (!t) return;
    var id = t.getAttribute('data-toggle') || t.getAttribute('data-avail') || t.getAttribute('data-del');
    var item = draft.items.filter(function (i) { return i.id === id; })[0];
    if (!item) return;
    if (t.hasAttribute('data-toggle')) { openId = (openId === id) ? null : id; }
    if (t.hasAttribute('data-avail')) { item.available = !item.available; touch(); }
    if (t.hasAttribute('data-del')) {
      draft.items = draft.items.filter(function (i) { return i.id !== id; });
      openId = null; touch();
    }
    renderItems();
  });

  el.items.addEventListener('input', function (e) {
    var t = e.target;
    if (!t || !t.getAttribute('data-f')) return;
    var id = t.getAttribute('data-id');
    var field = t.getAttribute('data-f');
    var item = draft.items.filter(function (i) { return i.id === id; })[0];
    if (!item) return;
    item[field] = field === 'price' ? toNumber(t.value) : t.value;
    dirty = true;
    renderSave();
    el.countNote.textContent = draft.items.length + ' صنف في المنيو.';
  });

  el.items.addEventListener('change', function (e) {
    var t = e.target;
    if (!t || t.getAttribute('data-f') !== 'cat') return;
    var id = t.getAttribute('data-id');
    var item = draft.items.filter(function (i) { return i.id === id; })[0];
    if (item) { item.cat = t.value; touch(); renderItems(); }
  });

  el.addBtn.addEventListener('click', function () {
    var id = 'n' + Date.now();
    draft.items.push({ id: id, cat: 'hot', name: 'صنف جديد', desc: '', price: 0, photo: '', available: true });
    openId = id;
    touch();
    renderItems();
  });

  el.saveBtn.addEventListener('click', function () {
    var ok = saveShop(draft);
    saved = JSON.parse(JSON.stringify(draft));
    dirty = false;
    renderSave();
    el.saveNote.textContent = ok ? 'تم الحفظ. المنيو اتحدّث على طول.' : 'المتصفح رافض الحفظ (وضع خاص؟). جرّب من نافذة عادية.';
  });

  var url = menuUrl();
  el.menuUrl.textContent = url;
  try {
    var qr = qrcode(0, 'M');
    qr.addData(url);
    qr.make();
    el.qr.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 4, scalable: true });
  } catch (e) {
    el.qr.textContent = 'الكود بيظهر بعد النشر.';
  }
  el.copyUrl.addEventListener('click', function () {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        el.copyUrl.textContent = 'اتنسخ';
        setTimeout(function () { el.copyUrl.textContent = 'انسخ رابط المنيو'; }, 1600);
      });
    }
  });

  renderItems();
  renderSave();
})();
