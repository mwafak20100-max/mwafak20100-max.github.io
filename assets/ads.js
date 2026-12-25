/* ---- ad settings --------------------------------------------------- *
 * One banner zone, one switch, and the host and pages it may appear on.
 *
 *   AD_ENABLED     the single ad box. When this is false the box is not
 *                  put in the page at all, so there is no empty space.
 *   AD_PRO_BUTTON  the paid-version button inside that box. Kept in the
 *                  code, off until checkout exists: a button that offers
 *                  something the site cannot sell costs trust.
 *
 * WHERE IT MAY APPEAR
 * Content pages only: the home page, the guide pages and the program
 * pages. The tool pages (HEIC to JPG, compress, WebP, QR codes, JSON)
 * are deliberately NOT in the list below. Those pages promise that a
 * file you pick never leaves your device, so they must load nothing from
 * another domain, and the ad frame does come from another domain.
 *
 * The zone also loads only on the Cloudflare Pages host. GitHub Pages
 * keeps serving the same files with no ads at all.
 */
var AD_ENABLED = false;
var AD_PRO_BUTTON = false;

var AD_PATHS = [
  "/", "/ar",
  "/qr-wifi/", "/json-errors/", "/compress-photo/", "/webp-vs-jpg/",
  "/auto-clicker/", "/duplicate-files/", "/photos-to-pdf/", "/heic-windows/",
  "/clickmate/", "/dupfinder/", "/jpg2pdf/"
];

var AD_PREFIXES = [
  "/research/", "/books/", "/learn/", "/ar/codes/"
];

var AD_ZONE = {
  key: "fb7d16e1cf41b5620476c60b5db81935",
  width: 728,
  height: 90
};

/* THIRD-PARTY ADS OFF (temporary)
   Adsterra and HilltopAds are switched off while the site is prepared for
   AdSense. Their creatives are not filtered by Google's policies, and one
   gambling or adult ad on the same page as AdSense is a rejection or a ban.
   The owner's income from both networks is zero, so nothing is lost. Set
   this to false to bring the banner back. */
var THIRD_PARTY_ADS_OFF = true;

(function () {
  if (THIRD_PARTY_ADS_OFF) return;
  if (!/(^|\.)pages\.dev$/.test(location.hostname)) return;

  function norm(p) { return p.length > 1 ? p.replace(/\/+$/, "") : p; }
  var here = norm(location.pathname.replace(/index\.html$/, ""));
  var allowed = false;
  for (var i = 0; i < AD_PATHS.length; i++) {
    if (norm(AD_PATHS[i]) === here) { allowed = true; break; }
  }
  if (!allowed) {
    for (var j = 0; j < AD_PREFIXES.length; j++) {
      if ((here + "/").indexOf(AD_PREFIXES[j]) === 0) { allowed = true; break; }
    }
  }
  /* The Arabic research section (/research/...) is a content section too,
     so every page under it may carry the one banner. Tool pages stay out. */
  if (!allowed && here.indexOf("/research/") === 0) allowed = true;
  /* The templates section (/templates/...) is content too: same one banner. */
  if (!allowed && here.indexOf("/templates/") === 0) allowed = true;
  if (!allowed) return;
  AD_ENABLED = true;

  var ar = (document.documentElement.lang || "en").indexOf("ar") === 0;

  /* Pages that load common.js get their box from PT.mountAd. Pages that do
     not (the guide and program pages) get one built here, in the same shape
     and in the same place: above the footer. */
  function mount() {
    if (document.getElementById("ad-slot")) return true;
    var box = document.createElement("div");
    box.className = "adbox";
    box.setAttribute("role", "complementary");
    box.setAttribute("aria-label", ar ? "إعلان" : "Advertisement");
    box.style.cssText = "max-width:760px;margin:30px auto 0;padding:0 4px;text-align:center";

    var tag = document.createElement("div");
    tag.className = "adtag";
    tag.style.cssText = "font-size:10px;letter-spacing:.12em;color:#9aa3af;margin-bottom:6px;text-transform:uppercase";
    tag.textContent = ar ? "إعلان" : "AD";

    var slot = document.createElement("div");
    slot.id = "ad-slot";
    slot.className = "adslot";
    slot.style.cssText = "min-height:90px;display:flex;justify-content:center;overflow:hidden";

    box.appendChild(tag);
    box.appendChild(slot);

    var foot = document.querySelector("footer");
    if (foot && foot.parentNode) foot.parentNode.insertBefore(box, foot);
    else (document.querySelector(".wrap") || document.body).appendChild(box);
    return true;
  }

  function fill() {
    if (!mount()) return false;
    var slot = document.getElementById("ad-slot");
    if (!slot) return false;
    if (slot.getAttribute("data-ad") === "on") return true;
    slot.setAttribute("data-ad", "on");
    var frame = document.createElement("iframe");
    frame.title = "Advertisement";
    frame.width = AD_ZONE.width;
    frame.height = AD_ZONE.height;
    frame.setAttribute("scrolling", "no");
    frame.style.border = "0";
    frame.style.display = "block";
    frame.style.background = "transparent";
    frame.style.maxWidth = "100%";
    frame.srcdoc =
      "<!doctype html><html><head><meta charset=\"utf-8\">" +
      "<style>html,body{margin:0;padding:0;overflow:hidden;background:transparent}</style>" +
      "</head><body>" +
      "<scr" + "ipt>atOptions={'key':'" + AD_ZONE.key + "','format':'iframe','height':" + AD_ZONE.height + ",'width':" + AD_ZONE.width + ",'params':{}};</scr" + "ipt>" +
      "<scr" + "ipt src=\"https://bauval.org/22/" + AD_ZONE.key + "\"></scr" + "ipt>" +
      "</body></html>";
    slot.appendChild(frame);

    /* an empty ad box looks broken, so take it away when nothing arrives */
    setTimeout(function () {
      var filled = false;
      try {
        var inner = frame.contentDocument;
        filled = !!(inner && inner.querySelector("iframe, img, ins, object, embed"));
      } catch (e) { filled = true; }
      if (!filled) {
        var box = slot.closest(".adbox");
        if (box) box.style.display = "none";
      }
    }, 4000);

    return true;
  }

  function start() {
    var tries = 0;
    var timer = setInterval(function () {
      if (fill() || ++tries > 40) clearInterval(timer);
    }, 100);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
