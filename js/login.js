/** HALAMAN LOGIN (login.html): masuk & daftar, admin diarahkan ke dashboard */
(function () {
  "use strict";

  var App = window.App;
  var Auth = window.Auth;

  var err = App.$("#form-error");
  var formMasuk = App.$("#form-masuk");
  var formDaftar = App.$("#form-daftar");

  /** Tujuan setelah login: hanya halaman di situs ini (cegah redirect ke situs lain) */
  function nextUrl(role) {
    if (role === "admin") return "admin.html";
    var next = App.params.get("next") || "";
    return /^[a-z0-9-]+\.html(\?[^#]*)?$/i.test(next) && next !== "admin.html" ? next : "pesanan.html";
  }

  // Sudah login: langsung arahkan
  var now = Auth.current();
  if (now) window.location.replace(nextUrl(now.role));

  function showError(msg) {
    err.textContent = msg;
    err.hidden = false;
  }

  App.$all(".tabs button").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var daftar = btn.getAttribute("data-tab") === "daftar";
      App.$all(".tabs button").forEach(function (b) { b.classList.toggle("is-active", b === btn); });
      formMasuk.hidden = daftar;
      formDaftar.hidden = !daftar;
      err.hidden = true;
    });
  });

  function finish(id, password, remember, role) {
    Auth.lastId("customer", id);
    var go = function () { window.location.href = nextUrl(role); };
    if (remember) Auth.saveCredential(id, password, id).then(go);
    else go();
  }

  // Isi nomor terakhir, dan masuk otomatis dari kredensial tersimpan di browser
  formMasuk.elements.id.value = Auth.lastId("customer");
  if (!now) {
    Auth.getSavedCredential().then(function (c) {
      if (!c || Auth.current()) return;
      Promise.resolve(Auth.login(c.id, c.password, true)).then(function (res) {
        if (res.ok) finish(c.id, c.password, false, res.role);
      });
    });
  }

  formMasuk.addEventListener("submit", function (e) {
    e.preventDefault();
    err.hidden = true;
    var id = formMasuk.elements.id.value, pw = formMasuk.elements.password.value, remember = formMasuk.elements.remember.checked;
    Promise.resolve(Auth.login(id, pw, remember)).then(function (res) {
      if (!res.ok) return showError(res.message);
      finish(id, pw, remember, res.role);
    });
  });

  formDaftar.addEventListener("submit", function (e) {
    e.preventDefault();
    err.hidden = true;
    var f = formDaftar.elements;
    Promise.resolve(Auth.register({ nama: f.nama.value, wa: f.wa.value, password: f.password.value, password2: f.password2.value })).then(function (res) {
      if (!res.ok) return showError(res.message);
      finish(f.wa.value, f.password.value, true, res.role);
    });
  });
})();
