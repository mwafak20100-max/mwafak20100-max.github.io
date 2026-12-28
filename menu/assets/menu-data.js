/* بيانات المنيو: الأصناف الافتراضية بتتغير من لوحة التحكم */
var DEFAULT_SHOP = {
  name: 'كافيه الواحة',
  tagline: 'قهوة وحاجات تاكلها في أي وقت',
  whatsapp: '201000000000',
  currency: '',
  items: [
    { id: 'i1', cat: 'hot', name: 'كابتشينو', desc: 'إسبريسو مع رغوة حليب ناعمة', price: 55, photo: 'cappuccino.jpg', available: true },
    { id: 'i2', cat: 'hot', name: 'إسبريسو', desc: 'شوت واحد، تحميص غامق', price: 40, photo: 'espresso.jpg', available: true },
    { id: 'i3', cat: 'hot', name: 'لاتيه ساخن', desc: 'حليب مبخّر مع إسبريسو', price: 50, photo: 'hot-latte.jpg', available: true },
    { id: 'i4', cat: 'hot', name: 'شاي بالنعناع', desc: 'شاي أسود طازج مع نعناع', price: 35, photo: 'mint-tea.jpg', available: true },
    { id: 'i5', cat: 'cold', name: 'آيس لاتيه', desc: 'إسبريسو بارد مع حليب وتلج', price: 60, photo: 'iced-latte.jpg', available: true },
    { id: 'i6', cat: 'cold', name: 'موهيتو', desc: 'ليمون ونعناع وصودا، من غير كحول', price: 65, photo: 'mojito.jpg', available: true },
    { id: 'i7', cat: 'cold', name: 'عصير مانجو', desc: 'مانجو طبيعي، من غير سكر زيادة', price: 55, photo: 'mango-juice.jpg', available: true },
    { id: 'i8', cat: 'cold', name: 'فرابيه كراميل', desc: 'قهوة مخفوقة مع كراميل وكريمة', price: 70, photo: 'caramel-frappe.jpg', available: true },
    { id: 'i9', cat: 'food', name: 'ساندويتش دجاج', desc: 'دجاج مشوي مع خس وطماطم', price: 85, photo: 'chicken-sandwich.jpg', available: true },
    { id: 'i10', cat: 'food', name: 'برجر لحم', desc: 'لحم بقري مع جبنة وخس', price: 110, photo: 'beef-burger.jpg', available: true },
    { id: 'i11', cat: 'food', name: 'سلطة سيزر', desc: 'خس روماني مع بارميزان وخبز محمص', price: 75, photo: 'caesar-salad.jpg', available: true },
    { id: 'i12', cat: 'food', name: 'كرواسون جبنة', desc: 'كرواسون بالزبدة مع جبنة سايحة', price: 45, photo: 'cheese-croissant.jpg', available: true }
  ]
};

var CATS = [
  { value: 'hot', label: 'مشروبات ساخنة' },
  { value: 'cold', label: 'مشروبات باردة' },
  { value: 'food', label: 'أكل' }
];

var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
var STORE_KEY = 'menu.shop.v1';

function toLatinDigits(value) {
  return String(value == null ? '' : value).replace(/[٠-٩]/g, function (d) { return String(AR_DIGITS.indexOf(d)); });
}
function digitsOnly(value) { return toLatinDigits(value).replace(/[^0-9]/g, ''); }
function toNumber(value) {
  var clean = toLatinDigits(value).replace(/[^0-9.]/g, '');
  var n = parseFloat(clean);
  return isFinite(n) ? n : 0;
}
function money(value, currency) {
  var n = Math.round(Number(value || 0) * 100) / 100;
  var text = (n % 1 === 0) ? String(n) : n.toFixed(2);
  return currency ? text + ' ' + currency : text;
}
function catLabel(value) {
  for (var i = 0; i < CATS.length; i++) if (CATS[i].value === value) return CATS[i].label;
  return '';
}
function normalizeShop(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.items) || !raw.items.length) return DEFAULT_SHOP;
  return {
    name: typeof raw.name === 'string' ? raw.name : DEFAULT_SHOP.name,
    tagline: typeof raw.tagline === 'string' ? raw.tagline : DEFAULT_SHOP.tagline,
    whatsapp: typeof raw.whatsapp === 'string' ? raw.whatsapp : DEFAULT_SHOP.whatsapp,
    currency: typeof raw.currency === 'string' ? raw.currency : '',
    items: raw.items.map(function (it, i) {
      return {
        id: it && it.id ? String(it.id) : 'i' + (i + 1),
        cat: it && (it.cat === 'cold' || it.cat === 'food') ? it.cat : 'hot',
        name: it && typeof it.name === 'string' ? it.name : '',
        desc: it && typeof it.desc === 'string' ? it.desc : '',
        price: it && typeof it.price === 'number' ? it.price : toNumber(it && it.price),
        photo: it && typeof it.photo === 'string' ? it.photo : '',
        available: !(it && it.available === false)
      };
    })
  };
}
function loadShop() {
  try {
    var raw = localStorage.getItem(STORE_KEY);
    if (!raw) return DEFAULT_SHOP;
    return normalizeShop(JSON.parse(raw));
  } catch (e) { return DEFAULT_SHOP; }
}
function saveShop(shop) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(shop)); return true; } catch (e) { return false; }
}
function basePath() {
  var base = document.body.getAttribute('data-base');
  return base || '';
}
function photoUrl(file) { return file ? basePath() + 'photos/' + file : ''; }
function menuUrl() {
  var p = location.pathname.replace(/admin\/?$/, '').replace(/offer\/?$/, '');
  if (p.charAt(p.length - 1) !== '/') p += '/';
  return location.origin + p;
}
function orderText(shop, lines, customer) {
  var total = 0;
  for (var i = 0; i < lines.length; i++) total += lines[i].price * lines[i].qty;
  var rows = ['طلب جديد من ' + shop.name];
  if (customer.name.trim()) rows.push('الاسم: ' + customer.name.trim());
  if (customer.table.trim()) rows.push('الطاولة: ' + customer.table.trim());
  rows.push('-----');
  lines.forEach(function (l) { rows.push(l.qty + ' × ' + l.name + ' = ' + money(l.price * l.qty, shop.currency)); });
  rows.push('-----');
  rows.push('الإجمالي: ' + money(total, shop.currency));
  if (customer.notes.trim()) rows.push('ملاحظات: ' + customer.notes.trim());
  return rows.join('\n');
}
function whatsappLink(number, text) {
  return 'https://wa.me/' + digitsOnly(number) + '?text=' + encodeURIComponent(text);
}
function esc(text) {
  return String(text == null ? '' : text).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
