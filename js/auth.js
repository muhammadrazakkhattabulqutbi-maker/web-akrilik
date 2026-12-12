/**
 * LOGIN & AKUN
 * -----------------------------------------------------------
 * - Admin: username & password ada di js/config.js (SITE.admin), login lewat admin-login.html.
 * - Pelanggan: daftar sendiri di halaman login (nama, No. WhatsApp, password).
 *
 * PENTING: karena situs ini statis, login hanya "pagar" di sisi browser.
 * Untuk keamanan sungguhan, login harus diproses server (lihat README).
 */
(function () {
  "use strict";

  var Store = window.Store;
  var SITE = window.SITE;

  function cleanId(text) {
    return String(text || "").trim().toLowerCase().replace(/[\s-]/g, "");
  }

  var KEEP_MS = 30 * 24 * 60 * 60 * 1000; // "Ingat saya": 30 hari

  function readJson(storage, key) {
    try { return JSON.parse(storage.getItem(key)); } catch (e) { return null; }
  }

  /** Sesi aktif: "Ingat saya" (localStorage, ada masa berlaku) atau sesi biasa (sampai browser ditutup) */
  function current() {
    var key = Store.KEY.session;
    var kept = readJson(localStorage, key);
    if (kept && kept.exp && kept.exp > Date.now()) return kept;
    if (kept) { try { localStorage.removeItem(key); } catch (e) {} }
    return readJson(sessionStorage, key);
  }

  /** Simpan sesi. remember=true -> tetap login 30 hari, false -> hanya selama browser terbuka */
  function saveSession(data, remember) {
    var key = Store.KEY.session;
    try {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
      if (remember) {
        data.exp = Date.now() + KEEP_MS;
        localStorage.setItem(key, JSON.stringify(data));
      } else {
        sessionStorage.setItem(key, JSON.stringify(data));
      }
    } catch (e) {}
  }

  function isAdmin() {
    var s = current();
    return !!(s && s.role === "admin");
  }

  function adminRecord() {
    // Password hasil ganti di Pengaturan hanya berlaku untuk username yang sama dengan config.js
    var saved = Store.read(Store.KEY.admin, null);
    if (saved && saved.hash && cleanId(saved.username) === cleanId(SITE.admin.username)) return saved;
    return { username: SITE.admin.username, hash: Store.hash(SITE.admin.password) };
  }

  /** Login pelanggan (login.html). Akun admin TIDAK bisa masuk lewat sini. */
  function checkLogin(user, password, remember) {
    if (!user) return { ok: false, message: "Akun belum terdaftar. Silakan daftar dulu." };
    if (user.hash !== Store.hash(password)) return { ok: false, message: "Password salah." };
    saveSession({ id: user.id, role: "customer", nama: user.nama, wa: user.wa }, remember !== false);
    return { ok: true, role: "customer" };
  }

  /** Mode online: hasil berupa Promise (akun dicek di database). Mode lokal: objek biasa. */
  function login(id, password, remember) {
    var key = cleanId(id);
    if (!key || !password) return { ok: false, message: "Isi No. WhatsApp dan password." };

    if (window.Cloud && window.Cloud.enabled) {
      return window.Cloud.getUser(key).then(function (user) {
        if (user) {
          var list = Store.users().filter(function (u) { return u.login !== key; });
          list.push(user);
          Store.saveUsers(list);
        }
        return checkLogin(user, password, remember);
      }).catch(function () {
        return { ok: false, message: "Tidak bisa terhubung ke server. Periksa internet lalu coba lagi." };
      });
    }
    return checkLogin(Store.users().filter(function (u) { return u.login === key; })[0], password, remember);
  }

  var LOCK_KEY = "la-admin-lock";
  var MAX_TRIES = 5;
  var LOCK_MS = 60 * 1000;

  /** Login admin (admin-login.html): dibatasi 5x salah, lalu tunggu 1 menit */
  function loginAdmin(id, password, remember) {
    var lock = Store.read(LOCK_KEY, { n: 0, until: 0 });
    if (lock.until > Date.now()) {
      return { ok: false, message: "Terlalu banyak percobaan. Coba lagi dalam " + Math.ceil((lock.until - Date.now()) / 1000) + " detik." };
    }
    var admin = adminRecord();
    if (cleanId(id) === cleanId(admin.username) && Store.hash(String(password || "")) === admin.hash) {
      Store.write(LOCK_KEY, { n: 0, until: 0 });
      saveSession({ id: "admin", role: "admin", nama: admin.username }, remember !== false);
      return { ok: true, role: "admin" };
    }
    lock.n = (lock.n || 0) + 1;
    if (lock.n >= MAX_TRIES) lock = { n: 0, until: Date.now() + LOCK_MS };
    Store.write(LOCK_KEY, lock);
    return { ok: false, message: "Username atau password admin salah." };
  }

  function register(data) {
    var nama = String(data.nama || "").trim();
    var wa = String(data.wa || "").replace(/[^\d+]/g, "");
    var key = cleanId(wa);
    if (!nama) return { ok: false, message: "Nama wajib diisi." };
    if (wa.replace(/\D/g, "").length < 9) return { ok: false, message: "Nomor WhatsApp belum benar." };
    if (String(data.password || "").length < 6) return { ok: false, message: "Password minimal 6 karakter." };
    if (data.password !== data.password2) return { ok: false, message: "Konfirmasi password tidak sama." };
    if (key === cleanId(adminRecord().username)) return { ok: false, message: "Nomor ini tidak bisa dipakai." };

    var user = { id: Store.uid("u"), nama: nama, wa: wa, login: key, hash: Store.hash(data.password), dibuat: new Date().toISOString() };

    if (window.Cloud && window.Cloud.enabled) {
      return window.Cloud.createUser(user).then(function (created) {
        if (!created) return { ok: false, message: "Nomor ini sudah terdaftar. Silakan masuk." };
        saveSession({ id: user.id, role: "customer", nama: user.nama, wa: user.wa }, true);
        return { ok: true, role: "customer" };
      }).catch(function () {
        return { ok: false, message: "Tidak bisa terhubung ke server. Periksa internet lalu coba lagi." };
      });
    }

    var list = Store.users();
    if (list.some(function (u) { return u.login === key; })) {
      return { ok: false, message: "Nomor ini sudah terdaftar. Silakan masuk." };
    }
    list.push(user);
    if (!Store.saveUsers(list)) return { ok: false, message: "Data tidak bisa disimpan di browser ini." };
    saveSession({ id: user.id, role: "customer", nama: user.nama, wa: user.wa }, true);
    return { ok: true, role: "customer" };
  }

  /* ---------- Isi & masuk otomatis (pengelola password browser) ---------- */

  /** Simpan kredensial ke pengelola password browser (bukan ke situs ini). Selalu resolve. */
  function saveCredential(id, password, name) {
    try {
      if (window.PasswordCredential && navigator.credentials && navigator.credentials.store) {
        return navigator.credentials
          .store(new window.PasswordCredential({ id: id, password: password, name: name || id }))
          .catch(function () {});
      }
    } catch (e) {}
    return Promise.resolve();
  }

  /** Ambil kredensial tersimpan dari browser (null bila tidak ada / ditolak) */
  function getSavedCredential() {
    try {
      if (window.PasswordCredential && navigator.credentials && navigator.credentials.get) {
        return navigator.credentials
          .get({ password: true, mediation: "optional" })
          .then(function (c) { return c && c.password ? { id: c.id, password: c.password } : null; })
          .catch(function () { return null; });
      }
    } catch (e) {}
    return Promise.resolve(null);
  }

  /** Username terakhir yang dipakai (hanya username, tanpa password) */
  function lastId(kind, value) {
    var key = "la-last-" + kind;
    try {
      if (value === undefined) return localStorage.getItem(key) || "";
      localStorage.setItem(key, value);
    } catch (e) {}
    return "";
  }

  function logout() {
    try {
      // Setelah keluar, browser tidak masuk otomatis tanpa sentuhan pengguna
      if (navigator.credentials && navigator.credentials.preventSilentAccess) navigator.credentials.preventSilentAccess();
    } catch (e) {}
    try { localStorage.removeItem(Store.KEY.session); sessionStorage.removeItem(Store.KEY.session); } catch (e) {}
  }

  /** Ganti password admin (butuh password lama) */
  function changeAdminPassword(oldPw, newPw) {
    var admin = adminRecord();
    if (Store.hash(oldPw) !== admin.hash) return { ok: false, message: "Password lama salah." };
    if (String(newPw || "").length < 6) return { ok: false, message: "Password baru minimal 6 karakter." };
    Store.write(Store.KEY.admin, { username: admin.username, hash: Store.hash(newPw) });
    return { ok: true };
  }

  /** Dipakai di admin.html: kalau bukan admin, arahkan ke halaman login */
  function requireAdmin() {
    if (!isAdmin()) {
      window.location.replace("admin-login.html");
      return false;
    }
    return true;
  }

  window.Auth = {
    current: current,
    isAdmin: isAdmin,
    login: login,
    loginAdmin: loginAdmin,
    register: register,
    logout: logout,
    changeAdminPassword: changeAdminPassword,
    saveCredential: saveCredential,
    getSavedCredential: getSavedCredential,
    lastId: lastId,
    requireAdmin: requireAdmin,
  };

  // Mulai sinkronisasi online (bila firebase-config.js sudah diisi)
  Store.startSync(current());
})();
