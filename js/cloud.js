/**
 * LAPISAN DATABASE ONLINE (Firebase Firestore)
 * -----------------------------------------------------------
 * Dipakai oleh js/store.js dan js/media.js. Bila firebase-config.js belum
 * diisi, Cloud.enabled = false dan semua halaman memakai mode lokal.
 */
(function () {
  "use strict";

  var cfg = window.FIREBASE_CONFIG || {};
  var ok = !!(window.firebase && cfg.apiKey && cfg.projectId && cfg.apiKey.indexOf("ISI_") !== 0 && cfg.projectId.indexOf("ISI_") !== 0);
  var Cloud = { enabled: ok };
  window.Cloud = Cloud;
  if (!ok) return;

  firebase.initializeApp(cfg);
  var db = firebase.firestore();
  try { db.settings({ ignoreUndefinedProperties: true }); } catch (e) {}

  function plain(obj) { return JSON.parse(JSON.stringify(obj)); }

  /** Simpan / ubah satu dokumen */
  Cloud.set = function (col, id, data) {
    return db.collection(col).doc(String(id)).set(plain(data)).catch(function (e) { console.warn("Cloud.set", col, e); });
  };

  Cloud.del = function (col, id) {
    return db.collection(col).doc(String(id)).delete().catch(function (e) { console.warn("Cloud.del", col, e); });
  };

  /** Ubah stok secara atomik (aman bila banyak pelanggan checkout bersamaan) */
  Cloud.incStock = function (slug, delta) {
    return db.collection("products").doc(String(slug)).update({ stok: firebase.firestore.FieldValue.increment(delta) }).catch(function () {});
  };

  /** Pantau koleksi secara langsung. cb(listDokumen) dipanggil tiap ada perubahan. */
  Cloud.watch = function (col, field, value, cb) {
    var ref = db.collection(col);
    if (field) ref = ref.where(field, "==", value);
    return ref.onSnapshot(function (snap) {
      cb(snap.docs.map(function (d) { return d.data(); }), snap.metadata.fromCache);
    }, function (e) { console.warn("Cloud.watch", col, e); });
  };

  Cloud.getUser = function (login) {
    return db.collection("users").doc(String(login)).get().then(function (d) { return d.exists ? d.data() : null; });
  };

  /** Buat akun baru; gagal (false) bila nomor itu sudah terdaftar */
  Cloud.createUser = function (user) {
    var ref = db.collection("users").doc(String(user.login));
    return db.runTransaction(function (tx) {
      return tx.get(ref).then(function (d) {
        if (d.exists) return false;
        tx.set(ref, plain(user));
        return true;
      });
    });
  };

  Cloud.putMedia = function (id, dataUrl) {
    return db.collection("media").doc(id).set({ id: id, data: dataUrl });
  };

  Cloud.getMedia = function (id) {
    return db.collection("media").doc(id).get().then(function (d) { return d.exists ? d.data().data : null; }).catch(function () { return null; });
  };

  Cloud.delMedia = function (id) {
    return db.collection("media").doc(id).delete().catch(function () {});
  };
})();
