/** HALAMAN LOGIN ADMIN (admin-login.html): hanya mengarah ke admin.html */
(function () {
  "use strict";

  var Auth = window.Auth;
  var err = document.getElementById("form-error");
  var form = document.getElementById("form-admin");

  // Sudah login sebagai admin: langsung ke dashboard
  if (Auth.isAdmin()) window.location.replace("admin.html");

  // Isi username terakhir
  form.elements.id.value = Auth.lastId("admin");
  if (form.elements.id.value) form.elements.password.focus();

  function done(id, password, remember) {
    Auth.lastId("admin", id);
    var go = function () { window.location.href = "admin.html"; };
    if (remember) Auth.saveCredential(id, password, "Admin").then(go);
    else go();
  }

  // Masuk otomatis dari kredensial yang tersimpan di browser
  Auth.getSavedCredential().then(function (c) {
    if (!c || Auth.isAdmin()) return;
    if (c.id.trim().toLowerCase() !== String(window.SITE.admin.username).toLowerCase()) return; // bukan akun admin: jangan dicoba
    var res = Auth.loginAdmin(c.id, c.password, true);
    if (res.ok) done(c.id, c.password, false);
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    err.hidden = true;
    var id = form.elements.id.value, pw = form.elements.password.value, remember = form.elements.remember.checked;
    var res = Auth.loginAdmin(id, pw, remember);
    if (!res.ok) {
      err.textContent = res.message;
      err.hidden = false;
      form.elements.password.value = "";
      form.elements.password.focus();
      return;
    }
    done(id, pw, remember);
  });
})();
