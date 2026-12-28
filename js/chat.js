/** HALAMAN CHAT ADMIN (chat.html): konsultasi langsung di website */
(function () {
  "use strict";

  var App = window.App;
  var Store = window.Store;
  var Auth = window.Auth;

  var session = Auth.current();
  var room = App.$("#chat-room");

  if (session && session.role === "admin") {
    room.innerHTML = '<p class="chat__empty">Kamu masuk sebagai admin. Balas chat pelanggan di <a class="link-accent" href="admin.html#chat">Dashboard Admin</a>.</p>';
    App.$("#chat-quick").hidden = true;
    return;
  }

  // Tamu (belum punya akun) tetap bisa bertanya: cukup isi nama
  var guest = session ? null : Store.read(Store.KEY.guest, null);
  var guestId = guest ? guest.id : Store.uid("g");
  var nameBox = App.$("#guest-box");
  var nameInput = App.$("#guest-name");
  if (!session) {
    nameBox.hidden = false;
    nameInput.value = guest ? guest.nama : "";
  }

  function nama() {
    if (session) return session.nama;
    var n = nameInput.value.trim();
    if (n) Store.write(Store.KEY.guest, { id: guestId, nama: n });
    else nameInput.focus();
    return n;
  }

  var chat = App.chatUI(room, {
    side: "user",
    thread: function () { return session ? session.id : guestId; },
    nama: nama,
    onEmpty: "Halo! Tanyakan apa saja soal produk, ukuran custom, atau pesananmu. Admin akan membalas di sini.",
  });

  var preset = App.params.get("pesan");
  if (preset) {
    chat.input.value = preset.slice(0, 2000);
    chat.grow();
    history.replaceState(null, "", "chat.html"); // agar muat ulang tidak mengisi teks lagi
  }

  App.$("#chat-quick").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    chat.input.value = b.textContent;
    chat.grow();
    chat.input.focus();
  });

  window.addEventListener("storage", chat.refresh);
})();
