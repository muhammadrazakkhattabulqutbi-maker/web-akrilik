/**
 * FOTO & VIDEO REFERENSI PESANAN
 * -----------------------------------------------------------
 * File disimpan di IndexedDB browser (muat jauh lebih besar daripada
 * localStorage). Foto otomatis dikecilkan (maks. 1280 px) agar hemat tempat.
 * Pesanan hanya menyimpan "id" file; Dashboard Admin memuatnya kembali.
 */
(function () {
  "use strict";

  var DB_NAME = "lombok-akrilik-media";
  var STORE = "files";

  var LIMIT = {
    maxFiles: 5, // per item pesanan
    maxVideoMB: 30,
    maxImageMB: 20, // sebelum dikecilkan
  };

  function open() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) return reject(new Error("Browser ini tidak mendukung penyimpanan file."));
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        req.result.createObjectStore(STORE, { keyPath: "id" });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function run(mode, action) {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, mode);
        var req = action(tx.objectStore(STORE));
        tx.oncomplete = function () { resolve(req ? req.result : undefined); };
        tx.onerror = function () { reject(tx.error); };
        tx.onabort = function () { reject(tx.error || new Error("Gagal menyimpan file.")); };
      });
    });
  }

  /** Kecilkan foto ke JPEG maks. 1280 px; bila gagal, pakai file asli */
  function shrinkImage(file) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var max = 1280;
        var scale = Math.min(1, max / Math.max(img.width, img.height));
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        canvas.toBlob(function (blob) { resolve(blob || file); }, "image/jpeg", 0.82);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        resolve(file);
      };
      img.src = url;
    });
  }

  /** Simpan satu file. Hasil: Promise<{ id, name, type: "image"|"video", size }> */
  function add(file) {
    var isImage = /^image\//.test(file.type);
    var isVideo = /^video\//.test(file.type);
    if (!isImage && !isVideo) return Promise.reject(new Error("Hanya foto atau video yang bisa diunggah."));
    if (isVideo && file.size > LIMIT.maxVideoMB * 1048576) {
      return Promise.reject(new Error("Video terlalu besar (maks. " + LIMIT.maxVideoMB + " MB). Kirim lewat WhatsApp untuk file besar."));
    }
    if (isImage && file.size > LIMIT.maxImageMB * 1048576) {
      return Promise.reject(new Error("Foto terlalu besar (maks. " + LIMIT.maxImageMB + " MB)."));
    }

    var prepare = isImage ? shrinkImage(file) : Promise.resolve(file);
    return prepare.then(function (blob) {
      var rec = { id: "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: file.name, mime: blob.type || file.type, blob: blob };
      return run("readwrite", function (s) { return s.put(rec); }).then(function () {
        return { id: rec.id, name: file.name, type: isImage ? "image" : "video", size: blob.size };
      });
    });
  }

  /** Ambil satu file: Promise<{ id, name, mime, blob } | undefined> */
  function get(id) {
    return run("readonly", function (s) { return s.get(id); });
  }

  function remove(id) {
    return run("readwrite", function (s) { return s.delete(id); }).catch(function () {});
  }

  function removeMany(list) {
    (list || []).forEach(function (m) { remove(m.id); });
  }

  /** URL sementara untuk <img>/<video>: Promise<string|null> */
  function url(id) {
    return get(id).then(function (rec) {
      return rec && rec.blob ? URL.createObjectURL(rec.blob) : null;
    }).catch(function () { return null; });
  }

  window.Media = { LIMIT: LIMIT, add: add, get: get, remove: remove, removeMany: removeMany, url: url };
})();
