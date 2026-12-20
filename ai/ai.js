/* Shared front end for the AI tool pages (/ai/summarize/ and /ai/translate/).
   No dependencies. The text never leaves the browser until the visitor presses
   the button, and nothing is kept in localStorage or a cookie. */
(function () {
  "use strict";

  var T = {
    en: {
      empty: "Write or paste some text first.",
      too_long: "That is longer than the limit. Shorten it and try again.",
      rate: "You have used today's free runs. Come back tomorrow.",
      quota: "The site's free AI quota for today is used up. Try again tomorrow.",
      busy: "The AI model is busy right now. Try again in a minute.",
      ai: "The AI model did not answer. Try again, or with a shorter text.",
      retry: "The model added something that is not in your text. Try again.",
      server: "Something went wrong on the server. Try again.",
      net: "No connection to the site. Check your internet and try again.",
      working: "Working",
      done: "Done.",
      copied: "Copied.",
      copyfail: "Select the text and copy it yourself."
    },
    ar: {
      empty: "اكتب أو الصق نص الأول.",
      too_long: "النص أطول من الحد. قصّره وجرب تاني.",
      rate: "خلصت محاولاتك المجانية النهارده. ارجع بكرة.",
      quota: "حصة الموقع المجانية من الـAI خلصت النهارده. جرب بكرة.",
      busy: "الموديل مشغول دلوقتي. جرب تاني بعد دقيقة.",
      ai: "الموديل ماردش. جرب تاني، أو بنص أقصر.",
      retry: "الموديل ضاف حاجة مش في نصك. جرب تاني.",
      server: "حصل خطأ في السيرفر. جرب تاني.",
      net: "مفيش اتصال بالموقع. اتأكد من النت وجرب تاني.",
      working: "جاري الشغل",
      done: "تم.",
      copied: "اتنسخ.",
      copyfail: "حدد النص وانسخه بنفسك."
    }
  };

  var lang = (document.documentElement.getAttribute("lang") || "en").indexOf("ar") === 0 ? "ar" : "en";
  var t = T[lang];

  /* The ad box stays hidden until the network actually paints something in
     it, so a page never shows an empty white frame. */
  (function () {
    var box = document.getElementById("aiadbox");
    var slot = document.getElementById("ad-slot");
    if (!box || !slot) return;
    var waited = 0;
    var timer = setInterval(function () {
      if (slot.querySelector("iframe, img, ins, object, embed")) {
        box.hidden = false;
        clearInterval(timer);
        return;
      }
      waited += 500;
      if (waited >= 6000) clearInterval(timer);
    }, 500);
  })();

  var form = document.getElementById("aiform");
  if (!form) return;

  var txt = document.getElementById("txt");
  var count = document.getElementById("count");
  var go = document.getElementById("go");
  var clearBtn = document.getElementById("clear");
  var err = document.getElementById("err");
  var out = document.getElementById("out");
  var res = document.getElementById("res");
  var copyBtn = document.getElementById("copy");
  var dir = document.getElementById("dir");
  var max = parseInt(form.getAttribute("data-max"), 10) || 4000;
  var endpoint = form.getAttribute("data-endpoint") || "";
  var goLabel = go ? go.textContent : "";
  var busy = false;

  function showErr(msg) {
    if (!err) return;
    err.textContent = msg;
    err.hidden = false;
  }
  function hideErr() { if (err) err.hidden = true; }

  function updateCount() {
    if (!count || !txt) return;
    var n = txt.value.length;
    count.textContent = n.toLocaleString(lang === "ar" ? "ar-EG" : "en-US") + " / " +
      max.toLocaleString(lang === "ar" ? "ar-EG" : "en-US");
    count.classList.toggle("over", n > max);
    if (go) go.disabled = busy || n === 0 || n > max;
  }

  function setBusy(on) {
    busy = on;
    if (go) {
      go.disabled = on;
      go.innerHTML = on ? '<span class="spin"></span>' + t.working : goLabel;
    }
    if (clearBtn) clearBtn.disabled = on;
  }

  function fail(code, fallback) {
    var known = ["empty", "too_long", "rate", "quota", "busy", "ai", "retry", "server", "method", "origin"];
    showErr(known.indexOf(code) >= 0 ? t[code] : (fallback || t.server));
  }

  if (txt) {
    txt.addEventListener("input", updateCount);
    txt.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        form.requestSubmit ? form.requestSubmit() : form.submit();
      }
    });
  }
  updateCount();

  if (clearBtn) clearBtn.addEventListener("click", function () {
    if (busy || !txt) return;
    txt.value = "";
    if (out) out.hidden = true;
    if (res) res.textContent = "";
    hideErr();
    updateCount();
    txt.focus();
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (busy || !txt) return;
    var text = txt.value.trim();
    if (!text) { showErr(t.empty); return; }
    if (text.length > max) { showErr(t.too_long); return; }

    hideErr();
    if (out) out.hidden = true;
    setBusy(true);

    var body = { text: text };
    if (dir && dir.value && dir.value !== "auto") body.dir = dir.value;

    fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: "server" }; })
        .then(function (data) { return { status: r.status, data: data }; });
    }).then(function (r) {
      setBusy(false);
      if (r.data && r.data.ok && r.data.text) {
        if (res) res.textContent = r.data.text;
        if (out) out.hidden = false;
        updateCount();
        return;
      }
      fail((r.data && r.data.error) || "server");
    }).catch(function () {
      setBusy(false);
      showErr(t.net);
    });
  });

  if (copyBtn) copyBtn.addEventListener("click", function () {
    var value = res ? res.textContent : "";
    if (!value) return;
    function done(ok) {
      copyBtn.textContent = ok ? t.copied : t.copyfail;
      setTimeout(function () { copyBtn.textContent = (lang === "ar" ? "انسخ" : "Copy"); }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(function () { done(true); }, function () { done(false); });
    } else {
      try {
        var ta = document.createElement("textarea");
        ta.value = value;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        done(true);
      } catch (e) { done(false); }
    }
  });
})();
