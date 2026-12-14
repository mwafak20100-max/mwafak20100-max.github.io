/* ---- ad settings --------------------------------------------------- *
 * One banner zone, one switch, and the host and pages it may appear on.
 *
 *   AD_ENABLED     the single ad box above the footer. When this is false
 *                  the box is not put in the page at all, so there is no
 *                  empty space where it would have been.
 *   AD_PRO_BUTTON  the paid-version button inside that box. Kept in the
 *                  code, off until checkout exists: a button that offers
 *                  something the site cannot sell costs trust.
 *
 * The zone loads only on the Cloudflare Pages host and only on tool pages.
 * GitHub Pages keeps serving the same files with no ads at all.
 */
var AD_ENABLED = false;
var AD_PRO_BUTTON = false;

var AD_PATHS = ["/heic-to-jpg/", "/compress/", "/webp/", "/qr-code-generator/", "/json-formatter/"];

var AD_ZONE = {
  key: "fb7d16e1cf41b5620476c60b5db81935",
  width: 728,
  height: 90
};

(function () {
  if (!/(^|\.)pages\.dev$/.test(location.hostname)) return;
  var path = location.pathname.replace(/index\.html$/, "");
  if (AD_PATHS.indexOf(path) === -1) return;
  AD_ENABLED = true;

  function fill() {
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

  var tries = 0;
  var timer = setInterval(function () {
    if (fill() || ++tries > 40) clearInterval(timer);
  }, 100);
})();
