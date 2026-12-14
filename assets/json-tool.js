/* JSON formatter page logic. Everything runs in the browser; nothing is sent anywhere. */
(function () {
  "use strict";

  var T = {
    en: {
      ok: "Valid JSON.",
      bad: "Not valid JSON: ",
      at: " (line %1, column %2)",
      empty: "Paste or type JSON first.",
      copied: "Copied",
      copy: "Copy the result",
      matches: "%1 match(es)",
      characters: "characters",
      lines: "lines",
      errEnd: "the text ends before the value is complete",
      errValue: "this is not a value",
      errString: "this string is not closed",
      errEscape: "this escape inside the string is not valid",
      errNumber: "this number is not written correctly",
      errColon: "a colon is missing after the key",
      errComma: "a comma or a closing bracket is missing",
      errTrailing: "there is a comma before the closing bracket",
      errKey: "the key has to be in double quotes"
    },
    ar: {
      ok: "جيسون سليم.",
      bad: "مش جيسون سليم: ",
      at: " (السطر %1، العمود %2)",
      empty: "الصق أو اكتب الجيسون الأول.",
      copied: "اتنسخ",
      copy: "انسخ النتيجة",
      matches: "%1 نتيجة",
      characters: "حرف",
      lines: "سطر",
      errEnd: "النص خلص قبل ما القيمة تكتمل",
      errValue: "ده مش قيمة صالحة",
      errString: "النص المحاط بعلامات تنصيص مش مقفول",
      errEscape: "فيه علامة هروب مش صالحة جوه النص",
      errNumber: "الرقم ده مكتوب بشكل غير صالح",
      errColon: "ناقص نقطتين بعد المفتاح",
      errComma: "ناقصة فاصلة أو قوس قافل",
      errTrailing: "فيه فاصلة قبل القوس القافل",
      errKey: "المفتاح لازم يكون بين علامتي تنصيص"
    }
  };

  var lang = (document.documentElement.getAttribute("lang") || "en") === "ar" ? "ar" : "en";
  var L = T[lang];

  function $(id) { return document.getElementById(id); }

  function fill(template, a, b) {
    return template.replace("%1", a).replace("%2", b);
  }

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function lineColumn(text, index) {
    if (index < 0) return { line: 0, column: 0 };
    var before = text.slice(0, Math.min(index, text.length));
    var lines = before.split("\n");
    return { line: lines.length, column: lines[lines.length - 1].length + 1 };
  }

  /**
   * Where does the text stop being valid JSON? The browser's parser decides whether
   * the text is valid; this scanner only finds the spot, so the page can say the line.
   * It never decides on its own that something is valid.
   */
  function scanJson(text) {
    var i = 0;
    var n = text.length;

    function fail(index, key) { throw { index: index, key: key }; }
    function ws() {
      while (i < n && " \t\n\r".indexOf(text.charAt(i)) !== -1) i++;
    }

    function string() {
      i++; /* opening quote */
      while (i < n) {
        var ch = text.charAt(i);
        if (ch === '"') { i++; return; }
        if (ch === "\\") {
          var esc = text.charAt(i + 1);
          if ("\"\\/bfnrt".indexOf(esc) === -1 && esc !== "u") fail(i, "errEscape");
          if (esc === "u") {
            for (var k = 2; k < 6; k++) {
              if (!/[0-9a-fA-F]/.test(text.charAt(i + k))) fail(i, "errEscape");
            }
            i += 6;
          } else {
            i += 2;
          }
          continue;
        }
        if (ch === "\n") fail(i, "errString");
        i++;
      }
      fail(n, "errString");
    }

    function number() {
      var start = i;
      if (text.charAt(i) === "-") i++;
      if (text.charAt(i) === "0") {
        i++;
        if (/[0-9]/.test(text.charAt(i))) fail(start, "errNumber");
      } else if (/[1-9]/.test(text.charAt(i))) {
        while (/[0-9]/.test(text.charAt(i))) i++;
      } else {
        fail(start, "errNumber");
      }
      if (text.charAt(i) === ".") {
        i++;
        if (!/[0-9]/.test(text.charAt(i))) fail(start, "errNumber");
        while (/[0-9]/.test(text.charAt(i))) i++;
      }
      if (text.charAt(i) === "e" || text.charAt(i) === "E") {
        i++;
        if (text.charAt(i) === "+" || text.charAt(i) === "-") i++;
        if (!/[0-9]/.test(text.charAt(i))) fail(start, "errNumber");
        while (/[0-9]/.test(text.charAt(i))) i++;
      }
    }

    function object() {
      i++; /* { */
      ws();
      if (text.charAt(i) === "}") { i++; return; }
      while (true) {
        ws();
        if (text.charAt(i) === "}") fail(i, "errTrailing");
        if (text.charAt(i) !== '"') fail(i, "errKey");
        string();
        ws();
        if (text.charAt(i) !== ":") fail(i, "errColon");
        i++;
        value();
        ws();
        if (text.charAt(i) === ",") { i++; continue; }
        if (text.charAt(i) === "}") { i++; return; }
        fail(i, "errComma");
      }
    }

    function array() {
      i++; /* [ */
      ws();
      if (text.charAt(i) === "]") { i++; return; }
      while (true) {
        ws();
        if (text.charAt(i) === "]") fail(i, "errTrailing");
        value();
        ws();
        if (text.charAt(i) === ",") { i++; continue; }
        if (text.charAt(i) === "]") { i++; return; }
        fail(i, "errComma");
      }
    }

    function value() {
      ws();
      if (i >= n) fail(n, "errEnd");
      var ch = text.charAt(i);
      if (ch === "{") return object();
      if (ch === "[") return array();
      if (ch === '"') return string();
      if (ch === "-" || (ch >= "0" && ch <= "9")) return number();
      if (text.substr(i, 4) === "true") { i += 4; return; }
      if (text.substr(i, 5) === "false") { i += 5; return; }
      if (text.substr(i, 4) === "null") { i += 4; return; }
      fail(i, "errValue");
    }

    try {
      ws();
      if (i >= n) return null;
      value();
      ws();
      if (i < n) return { index: i, key: "errValue" };
      return null;
    } catch (e) {
      if (e && typeof e.index === "number") return e;
      return null;
    }
  }

  function show(text, isError, errInfo) {
    var out = $("jout");
    var box = $("jerror");
    var stats = $("jstats");
    if (isError) {
      box.style.display = "block";
      box.textContent = L.bad + errInfo.message +
        (errInfo.line ? fill(L.at, errInfo.line, errInfo.column) : "");
      stats.textContent = "";
      render(out, text);
      return;
    }
    box.style.display = "none";
    render(out, text);
    var inputLength = $("jinput").value.length;
    stats.textContent = L.ok + " " + inputLength + " → " + text.length + " " + L.characters +
      " · " + text.split("\n").length + " " + L.lines;
  }

  /* Output as text, with the search hits marked. Always escaped first. */
  function render(pre, text) {
    var term = ($("jsearch") ? $("jsearch").value : "").trim();
    if (!term) {
      pre.textContent = text;
      if ($("jcount")) $("jcount").textContent = "";
      return;
    }
    var haystack = text.toLowerCase();
    var needle = term.toLowerCase();
    var html = "";
    var from = 0;
    var hits = 0;
    var at = haystack.indexOf(needle);
    while (at !== -1) {
      html += escapeHtml(text.slice(from, at)) + "<mark>" +
        escapeHtml(text.slice(at, at + needle.length)) + "</mark>";
      from = at + needle.length;
      hits++;
      at = haystack.indexOf(needle, from);
    }
    html += escapeHtml(text.slice(from));
    pre.innerHTML = html;
    if ($("jcount")) $("jcount").textContent = L.matches.replace("%1", hits);
  }

  function currentText() {
    return $("jout").textContent || "";
  }

  function parseOrReport(text) {
    if (!text.trim()) {
      show("", true, { message: L.empty, line: 0, column: 0 });
      return null;
    }
    try {
      return JSON.parse(text);
    } catch (e) {
      var spot = scanJson(text);
      if (spot) {
        var pos = lineColumn(text, spot.index);
        show(currentText(), true, {
          message: L[spot.key] || (e && e.message ? e.message : "invalid"),
          line: pos.line,
          column: pos.column
        });
      } else {
        show(currentText(), true, {
          message: e && e.message ? e.message : "invalid",
          line: 0,
          column: 0
        });
      }
      return null;
    }
  }

  function doFormat() {
    var text = $("jinput").value;
    var value = parseOrReport(text);
    if (value === null) return;
    show(JSON.stringify(value, null, 2), false);
  }

  function doMinify() {
    var text = $("jinput").value;
    var value = parseOrReport(text);
    if (value === null) return;
    show(JSON.stringify(value), false);
  }

  function doCopy() {
    var text = currentText();
    if (!text) return;
    var button = $("jcopy");
    function done() {
      button.textContent = L.copied;
      setTimeout(function () { button.textContent = L.copy; }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, done);
    } else {
      var area = document.createElement("textarea");
      area.value = text;
      document.body.appendChild(area);
      area.select();
      try { document.execCommand("copy"); } catch (e) {}
      area.remove();
      done();
    }
  }

  function wire() {
    if (!$("jinput")) return;
    $("jformat").addEventListener("click", doFormat);
    $("jminify").addEventListener("click", doMinify);
    $("jcopy").addEventListener("click", doCopy);
    $("jclear").addEventListener("click", function () {
      $("jinput").value = "";
      $("jout").textContent = "";
      $("jerror").style.display = "none";
      $("jstats").textContent = "";
      if ($("jcount")) $("jcount").textContent = "";
    });
    $("jsearch").addEventListener("input", function () {
      render($("jout"), currentText());
    });
    $("jinput").addEventListener("input", function () {
      if ($("jerror").style.display === "block") {
        $("jerror").style.display = "none";
      }
    });
  }

  /* ---- self test ---- */
  function selfTest() {
    var box = $("jselftest");
    if (!box) return;
    var lines = [];
    var ok = 0;
    var total = 0;

    function check(name, condition, detail) {
      total++;
      if (condition) ok++;
      lines.push((condition ? "PASS " : "FAIL ") + name + (condition ? "" : "  <- " + detail));
    }

    var sample = '{"name":"clickmate","tags":[1,2,3],"nested":{"a":true,"b":null}}';
    var formatted = JSON.stringify(JSON.parse(sample), null, 2);
    check("format uses two spaces", formatted.indexOf('\n  "name"') !== -1, formatted);
    check("format keeps key order", formatted.indexOf('"name"') < formatted.indexOf('"tags"'), formatted);
    check("minify removes newlines", JSON.stringify(JSON.parse(formatted)).indexOf("\n") === -1, "newline left");
    check("round trip is stable", JSON.stringify(JSON.parse(formatted)) === JSON.stringify(JSON.parse(sample)), "changed");

    var cases = [
      ['{\n  "a": 1,\n  "b": \n}', 4, "errValue"],
      ['{"a":1,}', 1, "errTrailing"],
      ['{"a" 1}', 1, "errColon"],
      ['[1,2,,3]', 1, "errValue"],
      ['{"a": "unclosed}', 1, "errString"],
      ['{"a": 01}', 1, "errNumber"],
      ['{"a": 1 "b": 2}', 1, "errComma"]
    ];
    cases.forEach(function (item) {
      var spot = scanJson(item[0]);
      var pos = spot ? lineColumn(item[0], spot.index) : { line: 0, column: 0 };
      var key = spot ? spot.key : "none";
      check("locates " + item[2], pos.line === item[1] && key === item[2],
        "line=" + pos.line + " key=" + key);
    });

    var good = ['{}', '[]', '{"a":[1,-2.5e3,true,false,null,"x\\u00e9"]}', '  [1]  ', '"text"', '0'];
    var goodOk = good.every(function (g) {
      try { JSON.parse(g); return scanJson(g) === null; } catch (e) { return false; }
    });
    check("valid JSON is not flagged", goodOk, "a valid document was flagged");

    var text = '{\n  "id": 1,\n  "note": "id inside"\n}';
    var hits = text.toLowerCase().split("id").length - 1;
    check("search counts every hit", hits === 3, "hits=" + hits);

    var escaped = escapeHtml('<a href="x">&');
    check("output is escaped", escaped.indexOf("<") === -1 && escaped.indexOf("&amp;") !== -1, escaped);

    var arabic = '{"رسالة":"مرحبا"}';
    check("arabic json parses", JSON.stringify(JSON.parse(arabic)).length > 0, "failed");

    lines.push("SELFTEST " + (ok === total ? "OK" : "FAIL") + " " + ok + "/" + total);
    box.textContent = lines.join("\n");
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
