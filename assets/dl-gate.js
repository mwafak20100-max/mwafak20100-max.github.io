/* The download gate.
 *
 * A tool that builds a file on the visitor's device keeps that file on the
 * device: it is saved in this browser's own storage, the visitor passes
 * through the site's download page (the same one the books and the programs
 * use, with the one ad), and the file downloads when they come back.
 *
 * Nothing about the file is ever sent anywhere. The download page only knows
 * that somebody came from a tool.
 *
 * A page turns the gate on by naming its code:
 *   <meta name="dl-gate" content="t-merge-pdf-ar">
 * and by loading this script before the tool's own script. A page without the
 * meta keeps the plain download, so the English pages that share a tool's
 * script are unaffected.
 */
(function () {
  var meta = document.querySelector('meta[name="dl-gate"]');
  var GATE = meta ? (meta.getAttribute('content') || '').trim() : '';
  var AR = (document.documentElement.getAttribute('lang') || '').indexOf('ar') === 0;
  var DB = 'pt-dl', STORE = 'files', KEY = 'pending', TTL = 60 * 60 * 1000;

  function t(en, ar) { return AR ? ar : en; }

  function openDb() {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB, 1);
      req.onupgradeneeded = function () {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function save(record) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(record, KEY);
        tx.oncomplete = function () { db.close(); resolve(); };
        tx.onerror = function () { db.close(); reject(tx.error); };
      });
    });
  }

  function load() {
    return openDb().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(STORE, 'readonly');
        var req = tx.objectStore(STORE).get(KEY);
        req.onsuccess = function () { db.close(); resolve(req.result || null); };
        req.onerror = function () { db.close(); resolve(null); };
      });
    }).catch(function () { return null; });
  }

  function clear() {
    return openDb().then(function (db) {
      var tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(KEY);
      db.close();
    }).catch(function () {});
  }

  /* The plain download, used when a page has no gate and as the fallback
     when the browser refuses the storage. */
  function deliver(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      if (a.parentNode) a.parentNode.removeChild(a);
      URL.revokeObjectURL(url);
    }, 60000);
  }

  /* Point a download link at the gate. files: [{blob, name}] - the whole
     batch that this generation produced, so a split file does not make the
     visitor go through the page once per part. */
  function wire(anchor, files) {
    if (!GATE) return;                 /* no gate on this page: leave the link alone */
    anchor.setAttribute('href', '#');
    anchor.removeAttribute('download');
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      start(files);
    });
  }

  function start(files) {
    if (!GATE) { files.forEach(function (f) { deliver(f.blob, f.name); }); return; }
    save({ files: files, ts: Date.now() }).then(function () {
      location.href = '/s/' + GATE;
    }).catch(function () {
      /* Storage refused (private mode, full disk): never leave the visitor
         without the file they just made. */
      files.forEach(function (f) { deliver(f.blob, f.name); });
    });
  }

  function stripParam() {
    try {
      var u = new URL(location.href);
      if (!u.searchParams.has('dl')) return;
      u.searchParams.delete('dl');
      history.replaceState(null, '', u.pathname + (u.search ? u.search : '') + u.hash);
    } catch (e) {}
  }

  /* Coming back from the download page: show the files that are already made
     and start the first one. A visitor who lands here without ?dl (the Back
     button, for instance) still gets them. */
  function resume() {
    var wasDl = /[?&]dl=1/.test(location.search || '');
    load().then(function (record) {
      stripParam();
      if (!record || !record.files || !record.files.length) return;
      if (Date.now() - (record.ts || 0) > TTL) { clear(); return; }

      var host = document.getElementById('result');
      if (!host) return;
      var box = document.createElement('div');
      box.className = 'row';
      box.style.flexWrap = 'wrap';
      var label = document.createElement('span');
      label.className = 'name';
      label.textContent = t('Your file is ready. The download page is behind you.',
                            'ملفك جاهز. صفحة التحميل خلصت.');
      box.appendChild(label);
      host.appendChild(box);

      var links = [];
      record.files.forEach(function (f) {
        var a = document.createElement('a');
        a.className = 'btn';
        a.href = '#';
        a.textContent = t('Download ' + f.name, 'نزّل ' + f.name);
        a.addEventListener('click', function (e) {
          e.preventDefault();
          deliver(f.blob, f.name);
          clear();
        });
        var row = document.createElement('div');
        row.className = 'row';
        row.appendChild(a);
        host.appendChild(row);
        links.push(a);
      });
      clear();
      if (links.length && wasDl) {
        try { links[0].click(); } catch (e) {}
      }
    });
  }

  window.PTGate = { wire: wire, start: start, resume: resume, enabled: !!GATE };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', resume);
  } else {
    resume();
  }
})();
