(function () {
  var shop = loadShop();
  var cart = {};
  var customer = { name: '', table: '', notes: '' };
  var current = 'hot';

  var el = {
    shopName: document.getElementById('shopName'),
    shopTagline: document.getElementById('shopTagline'),
    tabs: document.getElementById('tabs'),
    list: document.getElementById('list'),
    catTitle: document.getElementById('catTitle'),
    status: document.getElementById('status'),
    cart: document.getElementById('cart'),
    lines: document.getElementById('lines'),
    total: document.getElementById('total'),
    waBtn: document.getElementById('waBtn'),
    copyBtn: document.getElementById('copyBtn'),
    emptyNote: document.getElementById('emptyNote'),
    name: document.getElementById('cName'),
    table: document.getElementById('cTable'),
    notes: document.getElementById('cNotes')
  };

  document.title = shop.name + ' — منيو';
  el.shopName.textContent = shop.name;
  el.shopTagline.textContent = shop.tagline;

  CATS.forEach(function (cat) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tab';
    b.textContent = cat.label;
    b.setAttribute('aria-pressed', String(cat.value === current));
    b.addEventListener('click', function () { current = cat.value; render(); });
    el.tabs.appendChild(b);
  });

  function lines() {
    return shop.items.filter(function (it) { return (cart[it.id] || 0) > 0; })
      .map(function (it) { return { id: it.id, name: it.name, price: it.price, qty: cart[it.id] }; });
  }
  function count() { return lines().reduce(function (s, l) { return s + l.qty; }, 0); }
  function total() { return lines().reduce(function (s, l) { return s + l.price * l.qty; }, 0); }

  function add(id) { cart[id] = (cart[id] || 0) + 1; render(); }
  function remove(id) {
    var v = (cart[id] || 0) - 1;
    if (v > 0) cart[id] = v; else delete cart[id];
    render();
  }

  function render() {
    Array.prototype.forEach.call(el.tabs.children, function (b, i) {
      b.setAttribute('aria-pressed', String(CATS[i].value === current));
    });
    el.catTitle.textContent = catLabel(current);

    el.list.innerHTML = '';
    shop.items.filter(function (it) { return it.cat === current; }).forEach(function (it) {
      var qty = cart[it.id] || 0;
      var art = document.createElement('article');
      art.className = 'item';
      var img = it.photo
        ? '<img class="thumb" src="' + esc(photoUrl(it.photo)) + '" alt="' + esc(it.name) + '" width="84" height="84" loading="lazy" decoding="async">'
        : '<div class="thumb thumb-empty">صورة</div>';
      var action = !it.available
        ? '<span class="out">مش متوفر دلوقتي</span>'
        : qty === 0
          ? '<button class="btn btn-small" type="button" data-add="' + esc(it.id) + '">أضف</button>'
          : '<div class="stepper"><button class="btn btn-ghost" type="button" data-remove="' + esc(it.id) + '" aria-label="قلل ' + esc(it.name) + '">−</button><span class="qty">' + qty + '</span><button class="btn btn-ghost" type="button" data-add="' + esc(it.id) + '" aria-label="زود ' + esc(it.name) + '">+</button></div>';
      art.innerHTML = img +
        '<div class="item-body">' +
          '<div class="item-top"><h3 class="item-name">' + esc(it.name) + '</h3><span class="price' + (it.available ? '' : ' price-off') + '">' + esc(money(it.price, shop.currency)) + '</span></div>' +
          '<p class="item-desc">' + esc(it.desc) + '</p>' +
          '<div class="item-actions">' + action + '</div>' +
        '</div>';
      el.list.appendChild(art);
    });

    var c = count();
    if (c === 0) {
      el.status.innerHTML = 'اختار أصنافك، والطلب كله بيتبعت في رسالة واحدة على واتساب.';
      el.cart.hidden = true;
      el.emptyNote.hidden = false;
    } else {
      el.status.innerHTML = '<a href="#cart">' + c + ' في الطلب · ' + esc(money(total(), shop.currency)) + ' — روح للطلب</a>';
      el.cart.hidden = false;
      el.emptyNote.hidden = true;
      el.lines.innerHTML = lines().map(function (l) {
        return '<div class="line"><span>' + l.qty + ' × ' + esc(l.name) + '</span><span>' + esc(money(l.price * l.qty, shop.currency)) + '</span></div>';
      }).join('');
      el.total.textContent = money(total(), shop.currency);
      updateLink();
    }
  }

  function updateLink() {
    var text = orderText(shop, lines(), customer);
    el.waBtn.setAttribute('href', whatsappLink(shop.whatsapp, text));
  }

  el.list.addEventListener('click', function (e) {
    var t = e.target.closest('[data-add],[data-remove]');
    if (!t) return;
    var id = t.getAttribute('data-add') || t.getAttribute('data-remove');
    if (t.hasAttribute('data-add')) add(id); else remove(id);
  });

  ['name', 'table', 'notes'].forEach(function (key) {
    el[key].addEventListener('input', function () {
      customer[key] = el[key].value;
      if (count() > 0) updateLink();
    });
  });

  el.copyBtn.addEventListener('click', function () {
    var text = orderText(shop, lines(), customer);
    var done = function () { el.copyBtn.textContent = 'اتنسخ'; setTimeout(function () { el.copyBtn.textContent = 'انسخ الطلب'; }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { el.copyBtn.textContent = 'انسخ يدويًا من الرسالة'; });
    } else {
      el.copyBtn.textContent = 'انسخ يدويًا من الرسالة';
    }
  });

  render();
})();
