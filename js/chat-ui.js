/**
 * KOMPONEN CHAT (dipakai chat.html dan tab Chat di Dashboard Admin)
 * App.chatUI(wadah, { side, thread, nama, onEmpty }) -> { refresh, input }
 *   side   : "user" atau "admin"
 *   thread : fungsi yang mengembalikan userId percakapan
 *   nama   : fungsi yang mengembalikan nama pelanggan
 */
(function () {
  "use strict";

  var App = window.App;
  var Store = window.Store;
  var Media = window.Media;
  var urls = {}; // id foto -> URL

  function waktu(iso) {
    var d = new Date(iso);
    var jam = d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    return d.toDateString() === new Date().toDateString() ? jam : d.toLocaleDateString("id-ID", { day: "numeric", month: "short" }) + ", " + jam;
  }

  App.chatUI = function (root, opts) {
    var photo = null; // foto yang siap dikirim
    root.innerHTML =
      '<div class="chat__log" aria-live="polite"></div>' +
      '<div class="chat__preview" hidden></div>' +
      '<p class="chat__error" role="alert" hidden></p>' +
      '<form class="chat__form">' +
      '<label class="chat__attach" title="Kirim foto">&#128247;<input type="file" accept="image/*" hidden></label>' +
      '<textarea rows="1" maxlength="2000" placeholder="Tulis pesan..." aria-label="Tulis pesan"></textarea>' +
      '<button type="submit">Kirim</button></form>';

    var log = App.$(".chat__log", root);
    var form = App.$("form", root);
    var input = App.$("textarea", root);
    var file = App.$("input[type=file]", root);
    var preview = App.$(".chat__preview", root);
    var errorEl = App.$(".chat__error", root);
    var shown = "";

    function error(msg) {
      errorEl.textContent = msg || "";
      errorEl.hidden = !msg;
    }

    function grow() {
      input.style.height = "auto";
      input.style.height = Math.min(input.scrollHeight + 2, 140) + "px";
    }

    function fillImages() {
      App.$all("img[data-img]", log).forEach(function (img) {
        var id = img.getAttribute("data-img");
        var done = function (url) {
          if (!url) { img.alt = "Foto tidak tersedia di perangkat ini"; return; }
          urls[id] = url;
          img.onload = function () { log.scrollTop = log.scrollHeight; };
          img.src = url;
          img.parentNode.href = url;
        };
        if (urls[id]) done(urls[id]);
        else Media.url(id).then(done);
      });
    }

    function refresh() {
      var id = opts.thread();
      var list = Store.chats().filter(function (m) { return m.userId === id; });
      var unread = list.some(function (m) { return m.from !== opts.side && !m.dibaca; });
      if (unread && !document.hidden) {
        Store.readChat(id, opts.side);
        window.dispatchEvent(new Event("chat:change"));
      }
      var sign = id + "|" + list.map(function (m) { return m.id; }).join();
      if (sign === shown) return;
      shown = sign;
      log.innerHTML = list.map(function (m) {
        var mine = m.from === opts.side;
        return (
          '<div class="bubble' + (mine ? " bubble--mine" : "") + '">' +
          (mine ? "" : '<b>' + App.esc(m.from === "admin" ? "Admin Lombok Akrilik" : m.nama) + "</b>") +
          (m.img ? '<a target="_blank" rel="noopener"><img data-img="' + App.esc(m.img) + '" alt="Foto"></a>' : "") +
          (m.text ? "<p>" + App.esc(m.text) + "</p>" : "") +
          "<time>" + waktu(m.waktu) + "</time></div>"
        );
      }).join("") || '<p class="chat__empty">' + App.esc(opts.onEmpty || "Belum ada pesan.") + "</p>";
      fillImages();
      log.scrollTop = log.scrollHeight;
    }

    function clearPhoto(removeFile) {
      if (photo && removeFile) Media.remove(photo.id);
      photo = null;
      preview.hidden = true;
      preview.innerHTML = "";
    }

    file.addEventListener("change", function () {
      var f = file.files[0];
      file.value = "";
      if (!f) return;
      error("");
      if (!/^image\//.test(f.type)) return error("Hanya foto yang bisa dikirim.");
      Media.add(f).then(function (rec) {
        clearPhoto(true);
        photo = rec;
        return Media.url(rec.id).then(function (url) {
          preview.innerHTML = '<img src="' + url + '" alt=""><span>' + App.esc(rec.name) + '</span><button type="button" aria-label="Batalkan foto">&times;</button>';
          preview.hidden = false;
        });
      }).catch(function (e) { error(e && e.message ? e.message : "Foto tidak bisa diunggah."); });
    });

    preview.addEventListener("click", function (e) {
      if (e.target.closest("button")) clearPhoto(true);
    });

    input.addEventListener("input", grow);
    input.addEventListener("keydown", function (e) {
      // Komputer: Enter = kirim, Shift+Enter = baris baru. HP: Enter = baris baru.
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing && !window.matchMedia("(pointer: coarse)").matches) {
        e.preventDefault();
        form.requestSubmit();
      }
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      error("");
      var text = input.value.trim();
      if (!text && !photo) return;
      var nama = opts.nama();
      if (!nama) return error("Isi nama kamu dulu.");
      var ok = Store.sendChat({
        id: Store.uid("p"),
        userId: opts.thread(),
        nama: nama,
        from: opts.side,
        text: text,
        img: photo ? photo.id : "",
        waktu: new Date().toISOString(),
        dibaca: false,
      });
      if (!ok) return error("Pesan tidak bisa disimpan (penyimpanan browser penuh).");
      input.value = "";
      clearPhoto(false);
      grow();
      refresh();
      if (opts.onSent) opts.onSent();
    });

    document.addEventListener("visibilitychange", function () { if (!document.hidden && root.isConnected) refresh(); });
    refresh();
    grow();
    return { refresh: refresh, input: input, grow: grow };
  };
})();
