/* pdf.js and pdf-lib are ~870 KB together, and every PDF tool page used to
   download both before the visitor picked a file. This loader fetches them on
   the first file selection instead, and holds the tool's own change/drop
   handler until they are ready, so the tool code itself does not change.

   <script src="/assets/pdf-libs.js" data-need="lib"> loads pdf-lib only
   (merge, split, images-to-pdf, page numbers). Without data-need, or with
   data-need="both", it loads pdf.js as well (compress, pages, sign, redact). */
(function () {
  /* Tools like pdf-pages.js and pdf-sign.2.js capture window.PDFLib at load
     time (`var PDFLib = window.PDFLib || {}`). Give them one stable object now
     and copy the real library into it once it arrives, so their reference stays
     valid without touching the tool code. */
  var placeholder = window.PDFLib = window.PDFLib || {};
  var me = document.currentScript;
  var need = (me && me.getAttribute('data-need')) || 'both';
  var loading = null;
  var wired = false;

  function inject(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('load failed: ' + src)); };
      document.head.appendChild(s);
    });
  }

  function ready() {
    if (!placeholder || !placeholder.PDFDocument) return false;
    if (need === 'lib') return true;
    return !!window.pdfjsLib;
  }

  window.loadPdfLibs = function () {
    if (ready()) return Promise.resolve();
    if (loading) return loading;
    var chain = inject('/assets/vendor/pdf-lib.min.js').then(function () {
      if (window.PDFLib && window.PDFLib !== placeholder) {
        Object.assign(placeholder, window.PDFLib);
        window.PDFLib = placeholder;
      }
    });
    if (need !== 'lib') {
      chain = chain.then(function () { return window.pdfjsLib ? null : inject('/assets/vendor/pdfjs/pdf.min.js'); })
        .then(function () {
          if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = '/assets/vendor/pdfjs/pdf.worker.min.js';
          }
        });
    }
    loading = chain.catch(function (e) { loading = null; throw e; });
    return loading;
  };

  function replay(node, event) {
    if (!node) return;
    node.dispatchEvent(event);
  }

  function wire() {
    if (wired) return;
    wired = true;
    /* A file chosen before the libraries are in: stop the tool's handler,
       fetch the libraries, then replay the same event. */
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || t.type !== 'file' || ready()) return;
      if (!t.files || !t.files.length) return;
      e.stopImmediatePropagation();
      window.loadPdfLibs().then(function () {
        replay(t, new Event('change', { bubbles: true }));
      }, function () {
        replay(t, new Event('change', { bubbles: true }));
      });
    }, true);
    document.addEventListener('drop', function (e) {
      if (ready()) return;
      var dt = e.dataTransfer;
      if (!dt || !dt.files || !dt.files.length) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      window.loadPdfLibs().then(function () {
        var copy = new DataTransfer();
        [].forEach.call(dt.files, function (f) { copy.items.add(f); });
        replay(e.target, new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: copy }));
      }, function () {});
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wire);
  } else {
    wire();
  }
})();
