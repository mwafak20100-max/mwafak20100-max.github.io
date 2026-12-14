/* QR code page logic. Everything runs in the browser; nothing is sent anywhere. */
(function () {
  "use strict";

  var T = {
    en: {
      empty: "Type something first, then the code appears here.",
      tooLong: "That text is too long for one QR code. Shorten it a little.",
      ready: "Encoded: ",
      download: "Download PNG",
      size: "PNG size",
      hidden: "hidden network"
    },
    ar: {
      empty: "اكتب حاجة الأول، والكود هيظهر هنا.",
      tooLong: "النص طويل أكتر من اللازم لكود واحد. قصّره شوية.",
      ready: "اللي اتشفّر: ",
      download: "نزّل الصورة",
      size: "حجم الصورة",
      hidden: "شبكة مخفية"
    }
  };

  var lang = (document.documentElement.getAttribute("lang") || "en") === "ar" ? "ar" : "en";
  var L = T[lang];

  function $(id) { return document.getElementById(id); }

  /* Characters that have a meaning inside a WIFI: string must be escaped. */
  function escWifi(value) {
    return String(value == null ? "" : value).replace(/([\\;,:"])/g, "\\$1");
  }

  function payload() {
    var type = $("qtype") ? $("qtype").value : "text";
    if (type === "wifi") {
      var ssid = $("ssid").value;
      var pass = $("pass").value;
      var enc = $("enc").value;
      var hidden = $("hidden").checked;
      if (!ssid) return "";
      var out = "WIFI:T:" + (enc === "nopass" ? "nopass" : enc) + ";S:" + escWifi(ssid) + ";";
      if (enc !== "nopass") out += "P:" + escWifi(pass) + ";";
      if (hidden) out += "H:true;";
      return out + ";";
    }
    if (type === "email") {
      var addr = $("eaddr").value.trim();
      if (!addr) return "";
      var q = [];
      var subj = $("esubject").value;
      var body = $("ebody").value;
      if (subj) q.push("subject=" + encodeURIComponent(subj));
      if (body) q.push("body=" + encodeURIComponent(body));
      return "mailto:" + addr + (q.length ? "?" + q.join("&") : "");
    }
    return $("text").value;
  }

  function draw(text) {
    var canvas = $("canvas");
    var msg = $("msg");
    var size = parseInt(($("size") ? $("size").value : "512"), 10) || 512;
    var level = $("eclevel") ? $("eclevel").value : "M";
    if (!text) {
      canvas.width = 0; canvas.height = 0;
      msg.textContent = L.empty;
      return null;
    }
    var qr;
    try {
      qr = qrcode(0, level);
      qr.addData(text);
      qr.make();
    } catch (e) {
      canvas.width = 0; canvas.height = 0;
      msg.textContent = L.tooLong;
      return null;
    }
    var count = qr.getModuleCount();
    var quiet = 4;
    var total = count + quiet * 2;
    var cell = Math.max(1, Math.floor(size / total));
    var px = cell * total;
    canvas.width = px;
    canvas.height = px;
    var g = canvas.getContext("2d");
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, px, px);
    g.fillStyle = "#000000";
    for (var r = 0; r < count; r++) {
      for (var c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          g.fillRect((c + quiet) * cell, (r + quiet) * cell, cell, cell);
        }
      }
    }
    /* The payload is latin and has to stay readable inside an arabic sentence. */
    msg.textContent = "";
    msg.appendChild(document.createTextNode(L.ready));
    var code = document.createElement("span");
    code.dir = "ltr";
    code.style.unicodeBidi = "isolate";
    code.style.wordBreak = "break-all";
    code.textContent = text;
    msg.appendChild(code);
    return canvas;
  }

  function update() {
    var type = $("qtype").value;
    $("textrow").style.display = type === "text" ? "block" : "none";
    $("wifirow").style.display = type === "wifi" ? "block" : "none";
    $("emailrow").style.display = type === "email" ? "block" : "none";
    draw(payload());
  }

  function download() {
    var canvas = $("canvas");
    if (!canvas.width) return;
    canvas.toBlob(function (blob) {
      if (!blob) return;
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "qr-code.png";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }, "image/png");
  }

  function wire() {
    if (!$("qtype")) return;
    ["qtype", "text", "ssid", "pass", "enc", "hidden", "eaddr", "esubject", "ebody", "eclevel", "size"]
      .forEach(function (id) {
        var el = $(id);
        if (!el) return;
        el.addEventListener(el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input", update);
      });
    $("dl").addEventListener("click", download);
    update();
  }

  /* ---- self test: build a few codes and expose the PNGs for inspection ---- */
  function selfTest() {
    var box = $("selftest");
    if (!box) return;
    var cases = [
      ["HELLO"],
      ["https://mwafak20100-max.github.io/qr-code-generator/"],
      ["WIFI:T:WPA;S:" + escWifi("Café Net; 5G") + ";P:" + escWifi("p@ss;word") + ";;"],
      ["mailto:test@example.com?subject=" + encodeURIComponent("مرحبا") + "&body=hello"]
    ];
    var out = [];
    var ok = 0;
    cases.forEach(function (item, i) {
      var text = item[0];
      var qr = qrcode(0, "M");
      qr.addData(text);
      qr.make();
      var count = qr.getModuleCount();
      var quiet = 4, total = count + quiet * 2, cell = Math.max(1, Math.floor(512 / total));
      var px = cell * total;
      var c = document.createElement("canvas");
      c.width = px; c.height = px;
      var g = c.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, px, px);
      g.fillStyle = "#000";
      for (var r = 0; r < count; r++) {
        for (var col = 0; col < count; col++) {
          if (qr.isDark(r, col)) g.fillRect((col + quiet) * cell, (r + quiet) * cell, cell, cell);
        }
      }
      var url = c.toDataURL("image/png");
      var good = url.indexOf("data:image/png;base64,") === 0 && px > 0;
      if (good) ok++;
      out.push("QRPNG " + i + " modules=" + count + " px=" + px + " bytes=" + url.length + " " + url);
      out.push("QRPAYLOAD " + i + " " + text);
    });
    out.push("QRCHECK escape=" + escWifi("a;b,c:d\"e\\f"));
    out.push("SELFTEST " + (ok === cases.length ? "OK" : "FAIL") + " " + ok + "/" + cases.length);
    box.textContent = out.join("\n");
  }

  function start() {
    wire();
    if (/[?&]selftest=1/.test(location.search)) selfTest();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
