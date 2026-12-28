/** HALAMAN PESANAN SAYA (pesanan.html): lacak pesanan & riwayat akun */
(function () {
  "use strict";

  var App = window.App;
  var Auth = window.Auth;
  var esc = App.esc;

  var resultEl = App.$("#result");
  var historyEl = App.$("#history");
  var noticeEl = App.$("#notice");
  var codeInput = App.$("#track-code");
  var currentCode = "";

  var STATUS_TEXT = {};
  App.STEPS.forEach(function (s) { STATUS_TEXT[s.key] = s.label; });
  STATUS_TEXT.dibatalkan = "Dibatalkan";

  function fmtDate(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d)) return iso;
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  }

  function badge(status) {
    var cls = status === "selesai" ? "ok" : status === "dibatalkan" ? "bad" : status === "menunggu_bayar" ? "wait" : "go";
    return '<span class="status status--' + cls + '">' + esc(STATUS_TEXT[status] || status) + "</span>";
  }

  function payBadge(order) {
    return order.bayar === "lunas"
      ? '<span class="status status--ok">Sudah dibayar</span>'
      : '<span class="status status--wait">Belum dibayar</span>';
  }

  function timeline(status) {
    if (status === "dibatalkan") {
      return '<p class="cancelled">Pesanan ini dibatalkan. Hubungi kami lewat Chat Admin bila ada pertanyaan.</p>';
    }
    var cur = App.stepIndex(status);
    return (
      '<ol class="timeline">' +
      App.STEPS.map(function (s, i) {
        var state = i < cur ? "is-done" : i === cur ? "is-current" : "";
        return (
          '<li class="' + state + '"><i>' + (i < cur ? "&#10003;" : i + 1) + "</i>" +
          "<div><b>" + esc(s.label) + "</b>" + (i === cur ? "<span>" + esc(s.desc) + "</span>" : "") + "</div></li>"
        );
      }).join("") +
      "</ol>"
    );
  }

  function row(label, value) {
    return value ? "<div><small>" + label + "</small><b>" + esc(value) + "</b></div>" : "";
  }

  function itemsTable(order) {
    return (
      '<div class="items"><table><thead><tr><th>Produk</th><th>Ukuran</th><th>Jml</th><th>Subtotal</th></tr></thead><tbody>' +
      (order.items || []).map(function (i) {
        return (
          "<tr><td><b>" + esc(i.nama) + "</b>" +
          (i.catatan ? "<small>Catatan: " + esc(i.catatan) + "</small>" : "") +
          (i.media && i.media.length ? "<small>&#128206; " + i.media.length + " foto/video referensi</small>" : "") +
          "</td><td>" + esc(i.ukuran) + "</td><td>" + i.jumlah + "</td><td>" + App.rupiah(i.harga * i.jumlah) + "</td></tr>"
        );
      }).join("") +
      '</tbody><tfoot>' +
      (order.ongkir ? '<tr><td colspan="3">Ongkir (' + (order.beratGram / 1000).toFixed(1) + " kg)</td><td>" + App.rupiah(order.ongkir) + "</td></tr>" : "") +
      '<tr><td colspan="3">Total</td><td>' + App.rupiah(order.total) + "</td></tr></tfoot></table></div>"
    );
  }

  /** Pelanggan boleh membatalkan sendiri bila: pemilik pesanan, belum dibayar, belum masuk desain/produksi */
  function canCancel(order) {
    var s = Auth.current();
    return !!(s && s.role === "customer" && order.userId === s.id &&
      order.bayar !== "lunas" && (order.status === "diterima" || order.status === "menunggu_bayar"));
  }

  function cancelBox(order) {
    return (
      '<div class="cancel-box" id="cancel-box" hidden>' +
      "<h4>Batalkan pesanan " + esc(order.kode) + "?</h4>" +
      "<p>Pesanan akan dibatalkan dan stok dikembalikan. Tindakan ini tidak bisa diurungkan dari sini.</p>" +
      '<label class="field"><span>Alasan pembatalan</span><select id="cancel-reason">' +
      "<option>Salah memilih produk / ukuran</option><option>Berubah pikiran</option><option>Harga tidak sesuai</option>" +
      "<option>Ingin membuat pesanan baru</option><option>Lainnya</option></select></label>" +
      '<div class="actions"><button type="button" class="btn btn--danger" id="cancel-yes">Ya, Batalkan Pesanan</button>' +
      '<button type="button" class="btn btn--outline" id="cancel-no">Tidak</button></div></div>'
    );
  }

  function doCancel(order, reason) {
    var fresh = App.orders.resolve(order.kode);
    if (!fresh || !canCancel(fresh)) return false;
    if (!fresh.stokKembali) {
      (fresh.items || []).forEach(function (i) { window.Store.adjustStock(i.slug, i.jumlah); });
    }
    return window.Store.updateOrder(fresh.kode, {
      status: "dibatalkan",
      stokKembali: true,
      dibatalkanOleh: "pelanggan",
      alasanBatal: reason,
      tglBatal: new Date().toISOString().slice(0, 10),
      update: new Date().toISOString().slice(0, 10),
    });
  }

  function renderResult(order, isNew) {
    currentCode = order.kode;
    var chatStatus = App.chatLink("Halo admin, saya ingin menanyakan status pesanan " + order.kode + ".");
    var chatPay = App.chatLink("Halo admin, saya sudah membayar " + App.rupiah(order.total) + " untuk pesanan " + order.kode + (order.metode ? " via " + order.metode : "") + ". Berikut bukti pembayarannya.");
    var unpaid = order.bayar !== "lunas" && order.status !== "dibatalkan";
    var canReceipt = App.receipt.available(order);

    var html =
      '<section class="panel order" id="order-detail">' +
      '<div class="order__head"><div><small>Kode pesanan</small><h2>' + esc(order.kode) + "</h2></div>" +
      '<div class="order__badges">' + badge(order.status) + payBadge(order) + "</div></div>" +
      itemsTable(order) +
      '<div class="order__info">' +
      row("Tanggal pesan", fmtDate(order.tanggal)) +
      row("Pengambilan", order.pengambilan) +
      row("Metode pembayaran", order.metode) +
      row("Tanggal bayar", order.bayar === "lunas" ? fmtDate(order.tglBayar) : "") +
      "</div>" +
      (order.catatan
        ? '<div class="order__note"><small>Info dari admin' + (order.update ? " · " + esc(fmtDate(order.update)) : "") + "</small><p>" + esc(order.catatan) + "</p></div>"
        : "") +
      timeline(order.status) +
      '<div class="actions">' +
      (unpaid && !App.orders.isCod(order.metode) ? '<a class="btn" href="' + chatPay + '">Kirim Bukti Pembayaran</a>' : "") +
      (canReceipt ? '<button type="button" class="btn btn--dark" id="dl-receipt">&#8681; Unduh Struk</button>' : "") +
      '<a class="btn btn--outline" href="' + chatStatus + '">Tanya Admin</a>' +
      (canCancel(order) ? '<button type="button" class="btn btn--danger" id="cancel-open">Batalkan Pesanan</button>' : "") +
      "</div>" +
      (canCancel(order) ? cancelBox(order) : "") +
      (!canCancel(order) && order.status !== "dibatalkan" && order.status !== "selesai" && Auth.current() && order.userId === Auth.current().id
        ? '<p class="note">Pesanan yang sudah dibayar atau sedang dikerjakan tidak bisa dibatalkan otomatis. Hubungi kami lewat <a class="link-accent" href="' + App.chatLink("Halo admin, saya ingin membatalkan pesanan " + order.kode + ".") + '">Chat Admin</a>.</p>'
        : "") +
      (!canReceipt && order.status !== "dibatalkan" ? '<p class="note">Struk pembayaran bisa diunduh setelah admin menandai pembayaran sudah diterima.</p>' : "") +
      "</section>";

    if (unpaid && App.orders.isCod(order.metode)) {
      html +=
        '<section class="panel"><h3>Bayar di tempat (COD)</h3><p>Siapkan uang tunai <b>' + App.rupiah(order.total) + "</b> untuk kurir saat barang diterima. Admin akan mengonfirmasi alamat lewat Chat Admin.</p></section>";
    } else if (unpaid && order.metode) {
      html +=
        '<section class="panel"><h3>Transfer ' + App.rupiah(order.total) + " ke " + esc(order.metode) + "</h3>" + App.methodDetail(order.metode) +
        '<p class="note">Setelah transfer, kirim bukti pembayaran lewat tombol Kirim Bukti Pembayaran di atas.</p></section>';
    }
    resultEl.innerHTML = html;
    var dl = App.$("#dl-receipt");
    if (dl) dl.addEventListener("click", function () { App.receipt.download(order); });

    var openBtn = App.$("#cancel-open");
    if (openBtn) {
      var box = App.$("#cancel-box");
      openBtn.addEventListener("click", function () { box.hidden = false; openBtn.hidden = true; });
      App.$("#cancel-no").addEventListener("click", function () { box.hidden = true; openBtn.hidden = false; });
      App.$("#cancel-yes").addEventListener("click", function () {
        if (doCancel(order, App.$("#cancel-reason").value)) {
          noticeEl.innerHTML = '<div class="alert alert--ok"><b>Pesanan ' + esc(order.kode) + " berhasil dibatalkan.</b></div>";
          track(order.kode, false);
          renderHistory();
        } else {
          noticeEl.innerHTML = '<div class="alert"><b>Pesanan tidak bisa dibatalkan.</b> Statusnya sudah berubah, hubungi kami lewat Chat Admin.</div>';
          track(order.kode, false);
        }
      });
    }
  }

  function renderNotFound(code) {
    currentCode = "";
    var chat = App.chatLink("Halo admin, saya ingin menanyakan pesanan dengan kode " + code + ".");
    resultEl.innerHTML =
      '<section class="panel order"><h3>Kode "' + esc(code) + '" belum ditemukan</h3>' +
      "<p>Periksa kembali penulisan kode. Pesanan hanya bisa dilacak di browser tempat pesanan dibuat. Hubungi kami untuk memastikan.</p>" +
      '<div class="actions"><a class="btn btn--chat" href="' + chat + '">' + App.icon("chat") + " Tanya Admin</a></div></section>";
  }

  function track(code, isNew) {
    code = App.orders.normalize(code);
    if (!code) return;
    codeInput.value = code;
    var order = App.orders.resolve(code);
    if (order) renderResult(order, isNew);
    else renderNotFound(code);
  }

  // ---------- Riwayat (pesanan akun yang sedang masuk) ----------
  function renderHistory() {
    var session = Auth.current();
    if (!session || session.role !== "customer") {
      historyEl.innerHTML =
        '<div class="panel empty-box"><p>Masuk untuk melihat riwayat pesananmu.</p><a class="btn btn--small" href="login.html?next=pesanan.html">Masuk / Daftar</a></div>';
      return;
    }
    var list = App.orders.mine();
    if (!list.length) {
      historyEl.innerHTML =
        '<div class="panel empty-box"><p>Belum ada pesanan di akun ini.</p><a class="btn btn--small" href="pesan.html">Buat Pesanan</a></div>';
      return;
    }
    historyEl.innerHTML =
      '<div class="history">' +
      list.map(function (o) {
        return (
          '<button type="button" class="history__item" data-code="' + esc(o.kode) + '">' +
          "<div><b>" + esc(o.kode) + "</b><span>" + esc(App.orders.summary(o)) + "</span><small>" + esc(fmtDate(o.tanggal)) + " · " + App.rupiah(o.total) + "</small></div>" +
          '<div class="order__badges">' + badge(o.status) + payBadge(o) + "</div></button>"
        );
      }).join("") +
      "</div>";
  }

  historyEl.addEventListener("click", function (e) {
    var item = e.target.closest(".history__item");
    if (!item) return;
    track(item.getAttribute("data-code"), false);
    App.$("#order-detail").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  // ---------- Lacak otomatis saat kode diketik (tanpa tombol) ----------
  var CODE_PATTERN = /^LA-\d{6}-[A-Z0-9]{4}$/;
  var timer;

  function show() {
    resultEl.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  codeInput.addEventListener("input", function () {
    clearTimeout(timer);
    noticeEl.innerHTML = "";
    var code = App.orders.normalize(codeInput.value);
    if (App.orders.resolve(code)) {
      if (code !== currentCode) { track(code, false); show(); }
      return;
    }
    currentCode = "";
    resultEl.innerHTML = "";
    // Kode sudah lengkap tapi tidak ada: beri tahu setelah jeda singkat
    if (CODE_PATTERN.test(code)) timer = setTimeout(function () { track(code, false); show(); }, 500);
  });

  App.$("#track-form").addEventListener("submit", function (e) {
    e.preventDefault(); // Enter tidak memuat ulang halaman
    track(codeInput.value, false);
  });

  // Perubahan dari admin (tab lain) langsung tampil
  window.addEventListener("storage", function () {
    renderHistory();
    if (currentCode) track(currentCode, false);
  });

  // ---------- Awal halaman ----------
  var kode = App.params.get("kode");
  if (kode) {
    var isNew = App.params.get("baru") === "1";
    if (isNew) {
      noticeEl.innerHTML =
        '<div class="alert alert--ok"><b>Pesanan berhasil dibuat.</b> Simpan kode pesanan kamu, lalu lakukan pembayaran dan kirim buktinya lewat Chat Admin.</div>';
    }
    track(kode, isNew);
  }
  renderHistory();
})();
