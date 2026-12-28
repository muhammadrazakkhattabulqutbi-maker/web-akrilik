/**
 * DASHBOARD ADMIN (admin.html)
 * Tab: Ringkasan, Pesanan, Produk & Stok, Chat, Pengaturan.
 * Hanya bisa dibuka setelah login sebagai admin (lihat js/auth.js).
 */
(function () {
  "use strict";

  var App = window.App;
  var Store = window.Store;
  var Auth = window.Auth;
  var Media = window.Media;
  var esc = App.esc;
  var rp = App.rupiah;

  if (!Auth.requireAdmin()) return;

  var view = App.$("#view");
  var modal = App.$("#modal");
  var modalBox = App.$("#modal-box");
  var tab = "ringkasan";
  var objectUrls = []; // untuk dibersihkan saat modal ditutup

  var LOW_STOCK = 5;
  var STATUS = App.STEPS.map(function (s) { return { key: s.key, label: s.label }; }).concat([{ key: "dibatalkan", label: "Dibatalkan" }]);
  var STATUS_TEXT = {};
  STATUS.forEach(function (s) { STATUS_TEXT[s.key] = s.label; });

  /* ---------------- Bantu ---------------- */

  function today() {
    return new Date().toISOString().slice(0, 10);
  }

  function fmtDate(v) {
    if (!v) return "-";
    var d = new Date(v);
    if (isNaN(d)) return v;
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  }

  function badge(status) {
    var cls = status === "selesai" ? "ok" : status === "dibatalkan" ? "bad" : status === "menunggu_bayar" || status === "diterima" ? "wait" : "go";
    return '<span class="status status--' + cls + '">' + esc(STATUS_TEXT[status] || status) + "</span>";
  }

  var toastTimer;
  function toast(msg, bad) {
    var el = App.$("#toast");
    el.textContent = msg;
    el.className = "toast" + (bad ? " toast--bad" : "");
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2600);
  }

  function openModal(html) {
    modalBox.innerHTML = html;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    modal.hidden = true;
    modalBox.innerHTML = "";
    document.body.style.overflow = "";
    objectUrls.forEach(function (u) { URL.revokeObjectURL(u); });
    objectUrls = [];
    render();
  }

  modal.addEventListener("mousedown", function (e) {
    if (e.target === modal) closeModal();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !modal.hidden) closeModal();
  });

  function download(filename, text, mime) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: mime || "application/json" }));
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  /** Foto produk: kecilkan ke JPEG maks. 700 px jadi data URL (disimpan bersama data produk) */
  function readPhoto(file) {
    return new Promise(function (resolve, reject) {
      if (!/^image\//.test(file.type)) return reject(new Error("File harus berupa gambar."));
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, 700 / Math.max(img.width, img.height));
        var c = document.createElement("canvas");
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        var ctx = c.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("Gambar tidak bisa dibaca."));
      };
      img.src = url;
    });
  }

  /* ---------------- Perubahan pesanan (dipakai tabel & modal) ---------------- */

  /** patch: { status?, bayar?, catatan? }. Mengurus stok saat dibatalkan & sinkron status-bayar. */
  function applyChange(code, patch) {
    var order = Store.findOrder(code);
    if (!order) return false;
    var next = {};
    var status = patch.status !== undefined ? patch.status : order.status;
    var bayar = patch.bayar !== undefined ? patch.bayar : order.bayar;

    if (patch.bayar !== undefined && patch.bayar !== order.bayar) {
      if (bayar === "lunas") {
        next.tglBayar = order.tglBayar || today();
        if (patch.status === undefined && (status === "diterima" || status === "menunggu_bayar")) status = "dibayar";
      } else {
        next.tglBayar = "";
        if (patch.status === undefined && status === "dibayar") status = "menunggu_bayar";
      }
    }

    // Stok: pesanan dibatalkan => stok dikembalikan; dibuka lagi => stok dikurangi lagi
    if (status === "dibatalkan" && !order.stokKembali) {
      (order.items || []).forEach(function (i) { Store.adjustStock(i.slug, i.jumlah); });
      next.stokKembali = true;
    } else if (status !== "dibatalkan" && order.stokKembali) {
      (order.items || []).forEach(function (i) { Store.adjustStock(i.slug, -i.jumlah); });
      next.stokKembali = false;
    }

    next.status = status;
    next.bayar = bayar;
    if (patch.catatan !== undefined) next.catatan = patch.catatan;
    if (patch.tglBayar !== undefined) next.tglBayar = patch.tglBayar;
    next.update = today();
    return Store.updateOrder(code, next);
  }

  /* ================= RINGKASAN ================= */

  function renderSummary() {
    var orders = Store.orders();
    var active = orders.filter(function (o) { return o.status !== "dibatalkan"; });
    var unpaid = active.filter(function (o) { return o.bayar !== "lunas"; });
    var inProgress = active.filter(function (o) {
      var i = App.stepIndex(o.status);
      return i >= App.stepIndex("dibayar") && i < App.stepIndex("selesai");
    });
    var done = orders.filter(function (o) { return o.status === "selesai"; });
    var income = active.filter(function (o) { return o.bayar === "lunas"; }).reduce(function (s, o) { return s + (o.total || 0); }, 0);
    var prods = Store.products();
    var low = prods.filter(function (p) { return p.stok <= LOW_STOCK; }).sort(function (a, b) { return a.stok - b.stok; });

    var recent = orders.slice(0, 6).map(function (o) {
      return (
        "<tr><td><b>" + esc(o.kode) + "</b><small>" + esc(fmtDate(o.tanggal)) + "</small></td>" +
        "<td>" + esc(o.nama) + "<small>" + esc(App.orders.summary(o)) + "</small></td>" +
        '<td class="num">' + rp(o.total) + "</td><td>" + badge(o.status) + "</td></tr>"
      );
    }).join("") || '<tr><td colspan="4" class="empty-row">Belum ada pesanan.</td></tr>';

    var lowRows = low.map(function (p) {
      return "<tr><td>" + esc(p.name) + '</td><td class="num ' + (p.stok === 0 ? "low" : "") + '">' + (p.stok === 0 ? "Habis" : p.stok) + "</td></tr>";
    }).join("") || '<tr><td colspan="2" class="empty-row">Semua stok aman.</td></tr>';

    view.innerHTML =
      '<div class="a-head"><div><h1>Ringkasan</h1><p class="a-sub">Gambaran pesanan dan stok toko.</p></div></div>' +
      '<div class="stats">' +
      '<div class="stat stat--amber"><small>Belum dibayar</small><b>' + unpaid.length + "</b></div>" +
      '<div class="stat"><small>Dalam proses</small><b>' + inProgress.length + "</b></div>" +
      '<div class="stat stat--green"><small>Selesai</small><b>' + done.length + "</b></div>" +
      '<div class="stat stat--dark"><small>Pendapatan (lunas)</small><b>' + rp(income) + "</b></div>" +
      '<div class="stat stat--dark"><small>Jumlah produk</small><b>' + prods.length + "</b></div>" +
      "</div>" +
      '<div class="a-card"><div class="a-head" style="margin-bottom:8px"><h3 style="margin:0">Pesanan terbaru</h3><a class="a-btn" href="#pesanan">Lihat semua</a></div>' +
      '<div class="table-wrap"><table style="min-width:520px"><tbody>' + recent + "</tbody></table></div></div>" +
      '<div class="a-card"><div class="a-head" style="margin-bottom:8px"><h3 style="margin:0">Stok menipis (&le; ' + LOW_STOCK + ')</h3><a class="a-btn" href="#produk">Kelola stok</a></div>' +
      '<div class="table-wrap"><table style="min-width:320px"><tbody>' + lowRows + "</tbody></table></div></div>";
  }

  /* ================= PESANAN ================= */

  var orderFilter = { q: "", status: "", bayar: "" };

  function statusSelect(order) {
    return (
      '<select class="cell-select" data-act="status" data-code="' + esc(order.kode) + '">' +
      STATUS.map(function (s) {
        return '<option value="' + s.key + '"' + (s.key === order.status ? " selected" : "") + ">" + esc(s.label) + "</option>";
      }).join("") +
      "</select>"
    );
  }

  function renderOrders() {
    var list = Store.orders().filter(function (o) {
      if (orderFilter.status && o.status !== orderFilter.status) return false;
      if (orderFilter.bayar && (o.bayar || "belum") !== orderFilter.bayar) return false;
      var q = orderFilter.q.toLowerCase();
      if (q && (o.kode + " " + o.nama + " " + o.wa + " " + App.orders.summary(o)).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    var cancelledCount = Store.orders().filter(function (o) { return o.status === "dibatalkan"; }).length;
    var rows = list.map(function (o) {
      var paid = o.bayar === "lunas";
      var files = (o.items || []).reduce(function (n, i) { return n + ((i.media && i.media.length) || 0); }, 0);
      return (
        "<tr>" +
        "<td><b>" + esc(o.kode) + "</b><small>" + esc(fmtDate(o.tanggal)) + "</small>" + (o.dibatalkanOleh === "pelanggan" ? '<span class="by-customer">Dibatalkan pelanggan</span>' : "") + "</td>" +
        "<td>" + esc(o.nama) + '<small>' + esc(o.wa) + '</small><button type="button" class="a-btn" data-act="chat-customer" data-code="' + esc(o.kode) + '">Chat</button></td>' +
        "<td>" + esc(App.orders.summary(o)) + (files ? "<small>&#128206; " + files + " foto/video referensi</small>" : "") + "</td>" +
        '<td class="num"><b>' + rp(o.total) + "</b></td>" +
        '<td><button type="button" class="pay-toggle ' + (paid ? "pay-toggle--yes" : "pay-toggle--no") + '" data-act="pay" data-code="' + esc(o.kode) + '" title="Klik untuk mengubah">' + (paid ? "&#10003; Sudah dibayar" : "Belum dibayar") + "</button></td>" +
        "<td>" + statusSelect(o) + "</td>" +
        '<td><div class="row-actions"><button type="button" class="a-btn" data-act="detail" data-code="' + esc(o.kode) + '">Detail</button>' +
        (o.status === "dibatalkan" ? '<button type="button" class="a-btn a-btn--danger" data-act="del-order" data-code="' + esc(o.kode) + '">Hapus</button>' : "") + "</div></td>" +
        "</tr>"
      );
    }).join("") || '<tr><td colspan="7" class="empty-row">Tidak ada pesanan yang cocok.</td></tr>';

    view.innerHTML =
      '<div class="a-head"><div><h1>Pesanan</h1><p class="a-sub">Ubah tahap pesanan dan status pembayaran. Pelanggan langsung melihat perubahannya di Pesanan Saya.</p></div></div>' +
      '<div class="toolbar">' +
      (cancelledCount ? '<button type="button" class="a-btn a-btn--danger" data-act="del-cancelled">Hapus semua yang dibatalkan (' + cancelledCount + ")</button>" : "") +
      '<input type="search" id="o-q" placeholder="Cari kode, nama, nomor, produk..." value="' + esc(orderFilter.q) + '">' +
      '<select id="o-status"><option value="">Semua tahap</option>' + STATUS.map(function (s) {
        return '<option value="' + s.key + '"' + (orderFilter.status === s.key ? " selected" : "") + ">" + esc(s.label) + "</option>";
      }).join("") + "</select>" +
      '<select id="o-bayar"><option value="">Semua pembayaran</option>' +
      '<option value="belum"' + (orderFilter.bayar === "belum" ? " selected" : "") + ">Belum dibayar</option>" +
      '<option value="lunas"' + (orderFilter.bayar === "lunas" ? " selected" : "") + ">Sudah dibayar</option></select>" +
      "</div>" +
      '<div class="table-wrap"><table><thead><tr><th>Kode</th><th>Pelanggan</th><th>Pesanan</th><th class="num">Total</th><th>Pembayaran</th><th>Tahap</th><th></th></tr></thead><tbody>' + rows + "</tbody></table></div>";

    var q = App.$("#o-q");
    q.addEventListener("input", function () {
      orderFilter.q = q.value;
      var pos = q.selectionStart;
      renderOrders();
      var again = App.$("#o-q");
      again.focus();
      again.setSelectionRange(pos, pos);
    });
    App.$("#o-status").addEventListener("change", function (e) { orderFilter.status = e.target.value; renderOrders(); });
    App.$("#o-bayar").addEventListener("change", function (e) { orderFilter.bayar = e.target.value; renderOrders(); });
  }

  function orderDetail(code) {
    var o = Store.findOrder(code);
    if (!o) return;

    var itemsHtml = (o.items || []).map(function (i, n) {
      var media = (i.media || []).map(function (m) {
        return '<figure data-media="' + esc(m.id) + '" data-type="' + esc(m.type) + '" data-name="' + esc(m.name) + '"><div class="missing">Memuat...</div></figure>';
      }).join("");
      return (
        '<div class="o-item"><div class="o-item__top"><div><b>' + (n + 1) + ". " + esc(i.nama) + "</b><br><small>" + esc(i.ukuran) + " · " + rp(i.harga) + " × " + i.jumlah + "</small></div><b>" + rp(i.harga * i.jumlah) + "</b></div>" +
        (i.catatan ? '<div class="o-item__note"><small>Catatan pemesanan</small><br><span class="pre">' + esc(i.catatan) + "</span></div>" : '<div class="a-sub" style="margin-top:6px">Tidak ada catatan.</div>') +
        (media ? '<div class="o-media">' + media + "</div>" : "") +
        "</div>"
      );
    }).join("");

    openModal(
      '<div class="modal__head"><div><h2>Pesanan ' + esc(o.kode) + '</h2><p class="a-sub">Dibuat ' + esc(fmtDate(o.tanggal)) + "</p></div>" +
      '<button type="button" class="modal__x" data-act="close" aria-label="Tutup">&times;</button></div>' +
      '<div class="kv">' +
      "<div><small>Nama</small><b>" + esc(o.nama) + "</b></div>" +
      '<div><small>No. HP</small><b>' + esc(o.wa) + ' <button type="button" class="a-btn" data-act="chat-customer" data-code="' + esc(o.kode) + '">Chat</button></b></div>' +
      "<div><small>Pengambilan</small><b>" + esc(o.pengambilan) + "</b></div>" +
      "<div><small>Metode pembayaran</small><b>" + esc(o.metode) + "</b></div>" +
      (o.ongkir ? "<div><small>Ongkir (" + (o.beratGram / 1000).toFixed(1) + " kg)</small><b>" + rp(o.ongkir) + "</b></div>" : "") +
      "<div><small>Total" + (/^COD/.test(o.metode || "") ? " (COD, tagih saat diterima)" : "") + "</small><b>" + rp(o.total) + "</b></div>" +
      "</div>" +
      (o.dibatalkanOleh === "pelanggan"
        ? '<div class="note-box"><b>Dibatalkan oleh pelanggan</b>' + (o.tglBatal ? " pada " + esc(fmtDate(o.tglBatal)) : "") + (o.alasanBatal ? "<br>Alasan: " + esc(o.alasanBatal) : "") + "</div>"
        : "") +
      "<h4>Item pesanan, catatan, dan foto/video referensi</h4>" + itemsHtml +
      "<h4>Tahap &amp; pembayaran</h4>" +
      '<div class="a-grid2">' +
      '<label class="a-field"><span>Tahap pesanan</span><select id="d-status">' + STATUS.map(function (s) {
        return '<option value="' + s.key + '"' + (s.key === o.status ? " selected" : "") + ">" + esc(s.label) + "</option>";
      }).join("") + "</select></label>" +
      '<label class="a-field"><span>Status pembayaran</span><select id="d-bayar">' +
      '<option value="belum"' + (o.bayar !== "lunas" ? " selected" : "") + ">Belum dibayar</option>" +
      '<option value="lunas"' + (o.bayar === "lunas" ? " selected" : "") + ">Sudah dibayar (lunas)</option></select></label>" +
      "</div>" +
      '<label class="a-field"><span>Catatan untuk pelanggan (tampil di Pesanan Saya)</span><textarea id="d-catatan" rows="2" placeholder="mis. Desain sudah dikirim lewat Chat, estimasi selesai 3 hari.">' + esc(o.catatan || "") + "</textarea></label>" +
      '<div class="modal__foot"><button type="button" class="a-btn" data-act="close">Batal</button>' +
      '<button type="button" class="a-btn a-btn--primary" data-act="save-order" data-code="' + esc(o.kode) + '">Simpan Perubahan</button></div>'
    );

    // Muat foto/video dari penyimpanan browser
    App.$all("[data-media]", modalBox).forEach(function (fig) {
      var id = fig.getAttribute("data-media");
      var type = fig.getAttribute("data-type");
      var name = fig.getAttribute("data-name");
      Media.url(id).then(function (url) {
        if (!url) {
          fig.innerHTML = '<div class="missing">File tidak ditemukan di browser ini.<br>Minta pelanggan kirim lewat Chat.</div>';
          return;
        }
        objectUrls.push(url);
        fig.innerHTML =
          (type === "video"
            ? '<video src="' + url + '" controls preload="metadata"></video>'
            : '<img src="' + url + '" alt="' + esc(name) + '" data-act="zoom">') +
          "<figcaption><span>" + esc(name) + '</span><a href="' + url + '" download="' + esc(name) + '">Unduh</a></figcaption>';
      });
    });
  }

  /* ================= PRODUK & STOK ================= */

  var productQuery = "";
  var productFilter = "semua"; // semua | tersedia | menipis | habis
  var selected = {}; // slug produk yang dicentang (tetap ada saat cari / filter)

  function selectedSlugs() {
    return Store.products().map(function (p) { return p.slug; }).filter(function (sl) { return selected[sl]; });
  }

  function priceRange(p) {
    if (!p.sizes.length) return "-";
    var prices = p.sizes.map(function (s) { return Number(s.harga) || 0; });
    var lo = Math.min.apply(null, prices);
    var hi = Math.max.apply(null, prices);
    return lo === hi ? rp(lo) : rp(lo) + " – " + rp(hi);
  }

  function renderProducts() {
    var q = productQuery.toLowerCase();
    var all = Store.products();
    var counts = {
      semua: all.length,
      tersedia: all.filter(function (p) { return p.stok > LOW_STOCK; }).length,
      menipis: all.filter(function (p) { return p.stok > 0 && p.stok <= LOW_STOCK; }).length,
      habis: all.filter(function (p) { return p.stok === 0; }).length,
    };
    var list = all.filter(function (p) {
      if (productFilter === "tersedia" && !(p.stok > LOW_STOCK)) return false;
      if (productFilter === "menipis" && !(p.stok > 0 && p.stok <= LOW_STOCK)) return false;
      if (productFilter === "habis" && p.stok !== 0) return false;
      return !q || (p.name + " " + p.category).toLowerCase().indexOf(q) > -1;
    });
    var chips = [["semua", "Semua"], ["tersedia", "Tersedia"], ["menipis", "Menipis"], ["habis", "Habis"]].map(function (c) {
      return '<button type="button" class="chip' + (productFilter === c[0] ? " is-active" : "") + '" data-act="pfilter" data-f="' + c[0] + '">' + c[1] + "<b>" + counts[c[0]] + "</b></button>";
    }).join("");

    var rows = list.map(function (p) {
      var state = p.stok === 0 ? '<span class="status status--bad">Habis</span>' : p.stok <= LOW_STOCK ? '<span class="status status--wait">Menipis</span>' : '<span class="status status--ok">Tersedia</span>';
      return (
        "<tr>" +
        '<td><input type="checkbox" data-sel="' + esc(p.slug) + '"' + (selected[p.slug] ? " checked" : "") + ' aria-label="Pilih ' + esc(p.name) + '"></td>' +
        '<td><img class="thumb" src="' + esc(App.productImage(p)) + '" alt="" onerror="this.onerror=null;this.src=\'images/logo.png\'"></td>' +
        "<td><b>" + esc(p.name) + "</b><small>" + esc(p.category) + "</small></td>" +
        "<td>" + priceRange(p) + "<small>" + p.sizes.length + " ukuran</small></td>" +
        '<td><input class="cell-num" type="number" min="0" value="' + p.stok + '" data-stock="' + esc(p.slug) + '" aria-label="Stok ' + esc(p.name) + '"></td>' +
        "<td>" + state + "</td>" +
        '<td><div class="row-actions"><a class="a-btn" target="_blank" rel="noopener" href="detail.html?p=' + encodeURIComponent(p.slug) + '">Cek</a><button type="button" class="a-btn" data-act="edit-product" data-slug="' + esc(p.slug) + '">Edit</button>' +
        '<button type="button" class="a-btn a-btn--danger" data-act="del-product" data-slug="' + esc(p.slug) + '">Hapus</button></div></td>' +
        "</tr>"
      );
    }).join("") || '<tr><td colspan="7" class="empty-row">Belum ada produk. Klik "+ Tambah Produk".</td></tr>';

    view.innerHTML =
      '<div class="stats">' +
      '<div class="stat"><small>Total produk</small><b>' + counts.semua + "</b></div>" +
      '<div class="stat stat--green"><small>Tersedia</small><b>' + counts.tersedia + "</b></div>" +
      '<div class="stat stat--amber"><small>Stok menipis</small><b>' + counts.menipis + "</b></div>" +
      '<div class="stat stat--rose"><small>Habis</small><b>' + counts.habis + "</b></div>" +
      "</div>" +
      '<div class="a-head"><div><h1>Produk &amp; Stok</h1><p class="a-sub">Tambah produk, atur stok dan harga per ukuran, atau hapus produk. Perubahan langsung tampil di website.</p></div>' +
      '<button type="button" class="a-btn a-btn--primary" data-act="add-product">+ Tambah Produk</button></div>' +
      '<div class="chips">' + chips + "</div>" +
      '<div class="toolbar"><input type="search" id="p-q" placeholder="Cari produk atau kategori..." value="' + esc(productQuery) + '">' +
      '<button type="button" class="a-btn a-btn--primary" data-act="bulk-edit" id="bulk-edit" hidden>Edit yang dipilih</button>' +
      '<button type="button" class="a-btn a-btn--danger" data-act="del-selected" id="del-selected" hidden>Hapus yang dipilih</button></div>' +
      '<div class="table-wrap"><table><thead><tr><th style="width:36px"><input type="checkbox" id="sel-all" aria-label="Pilih semua"></th><th></th><th>Produk</th><th>Harga</th><th>Stok</th><th>Status</th><th></th></tr></thead><tbody>' + rows + "</tbody></table></div>";

    updateSelectionUi();

    var pq = App.$("#p-q");
    pq.addEventListener("input", function () {
      productQuery = pq.value;
      var pos = pq.selectionStart;
      renderProducts();
      var again = App.$("#p-q");
      again.focus();
      again.setSelectionRange(pos, pos);
    });
  }

  function updateSelectionUi() {
    var count = selectedSlugs().length;
    var del = App.$("#del-selected");
    var edit = App.$("#bulk-edit");
    if (!del) return;
    del.hidden = edit.hidden = count === 0;
    del.textContent = "Hapus yang dipilih (" + count + ")";
    edit.textContent = "Edit yang dipilih (" + count + ")";
    var boxes = App.$all("[data-sel]");
    var on = boxes.filter(function (c) { return c.checked; }).length;
    var all = App.$("#sel-all");
    all.checked = boxes.length > 0 && on === boxes.length;
    all.indeterminate = on > 0 && on < boxes.length;
  }

  /* ---------- Edit beberapa produk sekaligus ---------- */

  function catOptions(current) {
    return Store.allCategories().map(function (c) {
      return '<option value="' + esc(c) + '"' + (c === current ? " selected" : "") + ">" + esc(c) + "</option>";
    }).join("");
  }

  function bulkForm(slugs) {
    var list = slugs.map(Store.getProduct).filter(Boolean);
    if (!list.length) return;
    var items = list.map(function (p) {
      return (
        '<fieldset class="bulk-item" data-slug="' + esc(p.slug) + '"><legend>' + esc(p.name) + "</legend>" +
        '<div class="a-grid2">' +
        '<label class="a-field"><span>Nama produk</span><input type="text" data-f="name" value="' + esc(p.name) + '"></label>' +
        '<label class="a-field"><span>Kategori</span><select data-f="category">' + catOptions(p.category) + "</select></label>" +
        '<label class="a-field"><span>Stok</span><input type="number" min="0" data-f="stok" value="' + p.stok + '"></label>' +
        '<label class="a-field"><span>Berat (gram)</span><input type="number" min="0" data-f="berat" value="' + (p.berat || "") + '"></label>' +
        "</div>" +
        '<div class="bulk-prices">' + p.sizes.map(function (s, i) {
          return '<label class="a-field"><span>Harga ' + esc(s.label) + '</span><input type="number" min="0" step="500" data-price="' + i + '" data-old="' + s.harga + '" value="' + s.harga + '"></label>';
        }).join("") + "</div></fieldset>"
      );
    }).join("");

    openModal(
      '<div class="modal__head"><h2>Edit ' + list.length + " produk</h2>" +
      '<button type="button" class="modal__x" data-act="close" aria-label="Tutup">&times;</button></div>' +
      '<div class="note-box"><b>Ubah semua sekaligus</b> (kosongkan yang tidak ingin diubah)' +
      '<div class="a-grid2">' +
      '<label class="a-field"><span>Stok semua produk</span><input type="number" min="0" id="all-stok"></label>' +
      '<label class="a-field"><span>Berat semua produk (gram)</span><input type="number" min="0" id="all-berat"></label>' +
      '<label class="a-field"><span>Kategori semua produk</span><select id="all-cat"><option value="">(tidak diubah)</option>' + catOptions("") + "</select></label>" +
      '<label class="a-field"><span>Naik/turun harga (%), mis. 10 atau -5</span><input type="number" id="all-pct"></label>' +
      '</div><button type="button" class="a-btn" data-act="bulk-apply">Terapkan ke semua</button></div>' +
      '<form id="bulk-form" novalidate>' + items +
      '<p class="err" id="bulk-err" role="alert" hidden></p>' +
      '<div class="modal__foot"><button type="button" class="a-btn" data-act="close">Batal</button>' +
      '<button type="submit" class="a-btn a-btn--primary">Simpan ' + list.length + " Produk</button></div></form>"
    );
    App.$("#bulk-form").addEventListener("submit", saveBulk);
  }

  /** Isi kolom tiap produk dari "Ubah semua sekaligus" (belum disimpan) */
  function applyBulk() {
    var stok = App.$("#all-stok").value;
    var berat = App.$("#all-berat").value;
    var cat = App.$("#all-cat").value;
    var pct = parseFloat(App.$("#all-pct").value);
    App.$all(".bulk-item").forEach(function (box) {
      if (stok !== "") App.$('[data-f="stok"]', box).value = stok;
      if (berat !== "") App.$('[data-f="berat"]', box).value = berat;
      if (cat) App.$('[data-f="category"]', box).value = cat;
      if (!isNaN(pct)) {
        // dihitung dari harga lama, jadi menekan dua kali tidak menggandakan kenaikan
        App.$all("[data-price]", box).forEach(function (input) {
          input.value = Math.round((Number(input.getAttribute("data-old")) * (1 + pct / 100)) / 500) * 500;
        });
      }
    });
    toast("Sudah diisi. Periksa lalu klik Simpan.");
  }

  function saveBulk(e) {
    e.preventDefault();
    var err = App.$("#bulk-err");
    function fail(msg) { err.textContent = msg; err.hidden = false; }
    err.hidden = true;

    var products = Store.products();
    var boxes = App.$all(".bulk-item");
    for (var i = 0; i < boxes.length; i++) {
      var box = boxes[i];
      var p = products.filter(function (x) { return x.slug === box.getAttribute("data-slug"); })[0];
      if (!p) continue;
      var name = App.$('[data-f="name"]', box).value.trim();
      var stok = parseInt(App.$('[data-f="stok"]', box).value, 10);
      if (!name) return fail("Nama produk tidak boleh kosong.");
      if (!(stok >= 0)) return fail('Stok "' + name + '" harus angka 0 atau lebih.');
      var prices = App.$all("[data-price]", box);
      for (var j = 0; j < prices.length; j++) {
        var harga = parseInt(prices[j].value, 10);
        var index = Number(prices[j].getAttribute("data-price"));
        if (!(harga > 0)) return fail('Harga "' + name + '" belum benar.');
        p.sizes[index].harga = harga;
      }
      p.name = name;
      p.stok = stok;
      p.category = App.$('[data-f="category"]', box).value;
      p.berat = Math.max(0, parseInt(App.$('[data-f="berat"]', box).value, 10) || 0);
    }
    if (!Store.saveProducts(products)) return fail("Tidak bisa menyimpan (penyimpanan browser penuh?).");
    selected = {};
    toast(boxes.length + " produk diperbarui.");
    closeModal();
  }

  function sizeRowHtml(label, harga) {
    return (
      '<div class="size-row"><input type="text" placeholder="mis. Sedang (20 x 20 cm)" value="' + esc(label || "") + '" data-size-label>' +
      '<input type="number" min="0" step="500" placeholder="Harga (Rp)" value="' + (harga === undefined ? "" : harga) + '" data-size-price>' +
      '<button type="button" data-act="del-size" aria-label="Hapus ukuran">&times;</button></div>'
    );
  }

  var editingPhoto = null; // data URL foto baru (bila diganti)

  function productForm(slug) {
    var p = slug ? Store.getProduct(slug) : null;
    editingPhoto = null;
    var cats = Store.allCategories();
    var sizes = p && p.sizes.length ? p.sizes : [{ label: "", harga: undefined }];

    openModal(
      '<div class="modal__head"><h2>' + (p ? "Edit Produk" : "Tambah Produk") + "</h2>" +
      '<button type="button" class="modal__x" data-act="close" aria-label="Tutup">&times;</button></div>' +
      '<form id="product-form" novalidate data-slug="' + esc(slug || "") + '">' +
      '<label class="a-field"><span>Nama produk *</span><input type="text" name="name" value="' + esc(p ? p.name : "") + '" required></label>' +
      '<div class="a-grid2">' +
      '<label class="a-field"><span>Kategori *</span><select name="category" id="pf-cat">' +
      cats.map(function (c) { return '<option value="' + esc(c) + '"' + (p && p.category === c ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") +
      '<option value="__baru">+ Kategori baru...</option></select></label>' +
      '<label class="a-field"><span>Stok *</span><input type="number" name="stok" min="0" value="' + (p ? p.stok : 10) + '" required></label>' +
      "</div>" +
      '<label class="a-field"><span>Berat per pcs (gram) — dipakai menghitung ongkir</span><input type="number" name="berat" min="1" placeholder="contoh: 500" value="' + (p && p.berat ? p.berat : "") + '"></label>' +
      '<label class="a-field" id="pf-newcat-wrap" hidden><span>Nama kategori baru</span><input type="text" name="newcat"></label>' +
      '<label class="a-field"><span>Deskripsi</span><textarea name="description" rows="2">' + esc(p ? p.description : "") + "</textarea></label>" +
      '<label class="a-field"><span>Spesifikasi (satu baris satu poin)</span><textarea name="specs" rows="3" placeholder="Bahan: akrilik 3 mm&#10;Warna: bebas">' + esc(p ? p.specs.join("\n") : "") + "</textarea></label>" +
      '<div class="a-field"><span>Foto produk</span><div class="photo-edit">' +
      '<img id="pf-preview" src="' + (p ? esc(App.productImage(p)) : "images/logo.png") + '" alt="" onerror="this.onerror=null;this.src=\'images/logo.png\'">' +
      '<div><input type="file" id="pf-photo" accept="image/*"><small>JPG/PNG. Otomatis dikecilkan agar hemat tempat.</small></div></div></div>' +
      '<div class="a-field"><span>Ukuran &amp; harga satuan * (total pelanggan = harga × jumlah)</span><div id="size-rows">' +
      sizes.map(function (s) { return sizeRowHtml(s.label, s.harga); }).join("") +
      '</div><button type="button" class="a-btn" data-act="add-size">+ Tambah ukuran</button></div>' +
      '<p class="err" id="pf-err" role="alert" hidden></p>' +
      '<div class="modal__foot"><button type="button" class="a-btn" data-act="close">Batal</button>' +
      '<button type="submit" class="a-btn a-btn--primary">' + (p ? "Simpan Perubahan" : "Tambah Produk") + "</button></div></form>"
    );

    App.$("#pf-cat").addEventListener("change", function (e) {
      App.$("#pf-newcat-wrap").hidden = e.target.value !== "__baru";
    });

    App.$("#pf-photo").addEventListener("change", function (e) {
      var file = e.target.files[0];
      if (!file) return;
      readPhoto(file).then(function (dataUrl) {
        editingPhoto = dataUrl;
        App.$("#pf-preview").src = dataUrl;
      }).catch(function (err) { toast(err.message, true); });
    });

    App.$("#product-form").addEventListener("submit", saveProduct);
  }

  function saveProduct(e) {
    e.preventDefault();
    var form = e.target;
    var slug = form.getAttribute("data-slug");
    var f = form.elements;
    var err = App.$("#pf-err");
    function fail(msg) { err.textContent = msg; err.hidden = false; }
    err.hidden = true;

    var name = f.name.value.trim();
    if (!name) return fail("Nama produk wajib diisi.");
    var category = f.category.value === "__baru" ? f.newcat.value.trim() : f.category.value;
    if (!category) return fail("Nama kategori baru wajib diisi.");

    var sizes = [];
    App.$all(".size-row", form).forEach(function (row) {
      var label = App.$("[data-size-label]", row).value.trim();
      var price = parseInt(App.$("[data-size-price]", row).value, 10);
      if (label || !isNaN(price)) sizes.push({ label: label, harga: price });
    });
    if (!sizes.length) return fail("Isi minimal satu ukuran beserta harganya.");
    for (var i = 0; i < sizes.length; i++) {
      if (!sizes[i].label) return fail("Nama ukuran tidak boleh kosong.");
      if (!(sizes[i].harga > 0)) return fail('Harga untuk ukuran "' + sizes[i].label + '" belum benar.');
      for (var j = 0; j < i; j++) if (sizes[j].label === sizes[i].label) return fail('Nama ukuran "' + sizes[i].label + '" dobel.');
    }

    var stok = parseInt(f.stok.value, 10);
    if (isNaN(stok) || stok < 0) return fail("Stok harus angka 0 atau lebih.");

    var data = {
      name: name,
      category: category,
      description: f.description.value.trim(),
      specs: f.specs.value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean),
      sizes: sizes,
      stok: stok,
      berat: parseInt(f.berat.value, 10) > 0 ? parseInt(f.berat.value, 10) : 0,
    };
    if (editingPhoto) data.foto = editingPhoto;

    var ok = slug ? Store.updateProduct(slug, data) : !!Store.addProduct(data);
    if (!ok) return fail("Tidak bisa menyimpan (penyimpanan browser penuh?). Coba foto yang lebih kecil atau hapus produk lama.");
    toast(slug ? "Produk diperbarui." : "Produk ditambahkan.");
    closeModal();
  }

  function deleteProducts(slugs) {
    if (!slugs.length) return;
    var names = slugs.map(function (sl) { var p = Store.getProduct(sl); return p ? p.name : sl; });
    openModal(
      '<div class="confirm-box"><div class="modal__head"><h2>Hapus ' + (slugs.length === 1 ? "produk" : slugs.length + " produk") + '?</h2>' +
      '<button type="button" class="modal__x" data-act="close" aria-label="Tutup">&times;</button></div>' +
      "<p>Produk berikut akan <b>langsung hilang dari website</b> dan tidak bisa dikembalikan (kecuali lewat Reset produk atau cadangan data).</p>" +
      "<ul>" + names.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>" +
      '<div class="modal__foot"><button type="button" class="a-btn" data-act="close">Batal</button>' +
      '<button type="button" class="a-btn a-btn--danger" data-act="confirm-del" data-slugs="' + esc(slugs.join(",")) + '">Ya, Hapus</button></div></div>'
    );
  }

  function deleteOrders(codes) {
    if (!codes.length) return;
    openModal(
      '<div class="confirm-box"><div class="modal__head"><h2>Hapus ' + (codes.length === 1 ? "pesanan" : codes.length + " pesanan") + ' dibatalkan?</h2>' +
      '<button type="button" class="modal__x" data-act="close" aria-label="Tutup">&times;</button></div>' +
      "<p>Riwayat pesanan berikut akan dihapus permanen, juga dari halaman Pesanan Saya milik pelanggan. Stok tidak berubah.</p>" +
      "<ul>" + codes.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>" +
      '<div class="modal__foot"><button type="button" class="a-btn" data-act="close">Batal</button>' +
      '<button type="button" class="a-btn a-btn--danger" data-act="confirm-del-order" data-codes="' + esc(codes.join(",")) + '">Ya, Hapus</button></div></div>'
    );
  }

  /* ================= CHAT ================= */

  var chatThread = ""; // userId percakapan yang dibuka
  var chatName = "";
  var chatUi = null;

  function threads() {
    var map = {};
    Store.chats().forEach(function (m) {
      var t = map[m.userId] || (map[m.userId] = { id: m.userId, nama: "", unread: 0 });
      if (m.from === "user") {
        t.nama = m.nama;
        if (!m.dibaca) t.unread++;
      }
      t.last = m;
    });
    return Object.keys(map).map(function (k) { return map[k]; })
      .sort(function (a, b) { return String(b.last.waktu).localeCompare(String(a.last.waktu)); });
  }

  function updateChatBadge() {
    var n = threads().reduce(function (sum, t) { return sum + t.unread; }, 0);
    var pill = App.$("#badge-chat");
    pill.textContent = n;
    pill.hidden = !n;
  }

  /** Kerangka dibuat sekali; pembaruan berikutnya tidak menghapus teks yang sedang diketik */
  function renderChat() {
    if (!App.$("#adm-chat")) {
      view.innerHTML =
        '<div class="a-head"><div><h1>Chat Pelanggan</h1><p class="a-sub">Jawab pertanyaan pelanggan langsung dari website.</p></div></div>' +
        '<div class="adm-chat" id="adm-chat"><div class="adm-chat__list" id="thread-list"></div>' +
        '<div class="adm-chat__room"><h3 id="thread-title"></h3><div class="chat" id="thread-room"></div></div></div>';
      chatUi = null;
    }
    var list = threads();
    var active = list.filter(function (t) { return t.id === chatThread; })[0];

    // ganti percakapan = buat ulang kotak balasan supaya draf tidak salah kirim
    var room = App.$("#thread-room");
    if (chatThread && (!chatUi || room.getAttribute("data-user") !== chatThread)) {
      room.setAttribute("data-user", chatThread);
      var id = chatThread;
      chatUi = App.chatUI(room, {
        side: "admin",
        thread: function () { return id; },
        nama: function () { return "Admin"; },
        onSent: renderChat,
      });
    } else if (chatUi) {
      chatUi.refresh();
    } else {
      room.innerHTML = '<p class="chat__empty">Pilih percakapan di daftar.</p>';
    }

    list = threads(); // sesudah ditandai dibaca
    App.$("#thread-title").textContent = chatThread ? (active && active.nama) || chatName || "Pelanggan" : "";
    App.$("#thread-list").innerHTML = list.map(function (t) {
      return (
        '<button type="button" class="thread' + (t.id === chatThread ? " is-active" : "") + '" data-act="open-thread" data-user="' + esc(t.id) + '" data-name="' + esc(t.nama || chatName) + '">' +
        "<b>" + esc(t.nama || "Pelanggan") + (t.id.charAt(0) === "g" ? " <em>(tamu)</em>" : "") + "</b>" +
        (t.unread ? '<span class="thread__n">' + t.unread + "</span>" : "") +
        "<small>" + esc((t.last.from === "admin" ? "Kamu: " : "") + (t.last.text || "Foto")) + "</small></button>"
      );
    }).join("") || '<p class="empty-row">Belum ada chat masuk.</p>';
    updateChatBadge();
  }

  /* ================= PENGATURAN ================= */

  function renderSettings() {
    view.innerHTML =
      '<div class="a-head"><div><h1>Pengaturan</h1><p class="a-sub">Keamanan akun dan cadangan data.</p></div></div>' +
      '<div class="note-box"><b>Penting:</b> data (produk, stok, pesanan, foto/video) tersimpan di browser perangkat ini. ' +
      "Pelanggan dan admin harus memakai browser yang sama agar data tersambung. Untuk dipakai di banyak perangkat, website perlu dihubungkan ke server/database. Lakukan <b>Cadangkan data</b> secara rutin.</div>" +
      '<div class="a-card"><h3>Ganti password admin</h3><form id="pw-form" novalidate style="max-width:420px">' +
      '<label class="a-field"><span>Password lama</span><input type="password" name="old" autocomplete="current-password"></label>' +
      '<label class="a-field"><span>Password baru (min. 6 karakter)</span><input type="password" name="new1" autocomplete="new-password"></label>' +
      '<label class="a-field"><span>Ulangi password baru</span><input type="password" name="new2" autocomplete="new-password"></label>' +
      '<p class="err" id="pw-err" hidden></p><button type="submit" class="a-btn a-btn--primary">Simpan Password</button></form></div>' +
      '<div class="a-card"><h3>Cadangan data</h3><p class="a-sub" style="margin-bottom:12px">Berkas cadangan berisi produk (termasuk foto) dan pesanan. Foto/video referensi pelanggan tidak ikut dicadangkan.</p>' +
      '<div class="row-actions"><button type="button" class="a-btn" data-act="export">Cadangkan data (unduh)</button>' +
      '<label class="a-btn" style="cursor:pointer">Pulihkan dari cadangan<input type="file" id="import-file" accept="application/json" hidden></label></div></div>' +
      '<div class="a-card"><h3>Reset produk</h3><p class="a-sub" style="margin-bottom:12px">Mengembalikan daftar produk, harga, dan stok ke data awal di js/products.js. Pesanan tidak terhapus.</p>' +
      '<button type="button" class="a-btn a-btn--danger" data-act="reset-products">Reset produk ke data awal</button></div>';

    App.$("#pw-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target.elements;
      var err = App.$("#pw-err");
      err.hidden = true;
      if (f.new1.value !== f.new2.value) { err.textContent = "Konfirmasi password baru tidak sama."; err.hidden = false; return; }
      var res = Auth.changeAdminPassword(f.old.value, f.new1.value);
      if (!res.ok) { err.textContent = res.message; err.hidden = false; return; }
      e.target.reset();
      toast("Password admin diganti.");
    });

    App.$("#import-file").addEventListener("change", function (e) {
      var file = e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var data = JSON.parse(reader.result);
          if (!Array.isArray(data.products) || !Array.isArray(data.orders)) throw new Error("format");
          if (!window.confirm("Ganti semua produk dan pesanan di browser ini dengan isi cadangan?")) return;
          Store.saveProducts(data.products);
          Store.saveOrders(data.orders);
          toast("Data dipulihkan.");
          render();
        } catch (err) {
          toast("Berkas cadangan tidak valid.", true);
        }
      };
      reader.readAsText(file);
    });
  }

  /* ================= EVENT UTAMA ================= */

  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]");
    if (!el) return;
    var act = el.getAttribute("data-act");
    var code = el.getAttribute("data-code");
    var slug = el.getAttribute("data-slug");

    if (act === "close") return closeModal();
    if (act === "detail") return orderDetail(code);
    if (act === "pay") {
      var cur = Store.findOrder(code);
      if (!cur) return;
      applyChange(code, { bayar: cur.bayar === "lunas" ? "belum" : "lunas" });
      toast(cur.bayar === "lunas" ? "Ditandai belum dibayar." : "Ditandai sudah dibayar.");
      return render();
    }
    if (act === "save-order") {
      applyChange(code, {
        status: App.$("#d-status").value,
        bayar: App.$("#d-bayar").value,
        catatan: App.$("#d-catatan").value.trim(),
      });
      toast("Pesanan diperbarui.");
      return closeModal();
    }
    if (act === "zoom") {
      return openModal('<div class="modal__head"><span></span><button type="button" class="modal__x" data-act="close">&times;</button></div><div class="lightbox"><img src="' + el.src + '" alt=""></div>');
    }
    if (act === "pfilter") {
      productFilter = el.getAttribute("data-f");
      return renderProducts();
    }
    if (act === "confirm-del") {
      var gone = el.getAttribute("data-slugs").split(",");
      Store.saveProducts(Store.products().filter(function (p) { return gone.indexOf(p.slug) === -1; }));
      modal.hidden = true;
      modalBox.innerHTML = "";
      document.body.style.overflow = "";
      toast(gone.length + " produk dihapus.");
      return render();
    }
    if (act === "del-order") return deleteOrders([code]);
    if (act === "del-cancelled") {
      return deleteOrders(Store.orders().filter(function (o) { return o.status === "dibatalkan"; }).map(function (o) { return o.kode; }));
    }
    if (act === "confirm-del-order") {
      var codes = el.getAttribute("data-codes").split(",");
      var gone2 = Store.orders().filter(function (o) { return codes.indexOf(o.kode) > -1 && o.status === "dibatalkan"; });
      gone2.forEach(function (o) { (o.items || []).forEach(function (i) { Media.removeMany(i.media); }); });
      Store.saveOrders(Store.orders().filter(function (o) { return !(codes.indexOf(o.kode) > -1 && o.status === "dibatalkan"); }));
      modal.hidden = true;
      modalBox.innerHTML = "";
      document.body.style.overflow = "";
      toast(gone2.length + " pesanan dihapus.");
      return render();
    }
    if (act === "bulk-edit") return bulkForm(selectedSlugs());
    if (act === "bulk-apply") return applyBulk();
    if (act === "chat-customer") {
      var o = Store.findOrder(code);
      if (!o) return;
      chatThread = o.userId;
      chatName = o.nama;
      if (!modal.hidden) closeModal();
      if (location.hash === "#chat") render();
      else location.hash = "chat";
      return;
    }
    if (act === "open-thread") {
      chatThread = el.getAttribute("data-user");
      chatName = el.getAttribute("data-name");
      return renderChat();
    }
    if (act === "add-product") return productForm(null);
    if (act === "edit-product") return productForm(slug);
    if (act === "del-product") return deleteProducts([slug]);
    if (act === "del-selected") {
      return deleteProducts(selectedSlugs());
    }
    if (act === "add-size") {
      return App.$("#size-rows").insertAdjacentHTML("beforeend", sizeRowHtml("", undefined));
    }
    if (act === "del-size") {
      var rows = App.$all(".size-row");
      if (rows.length > 1) el.closest(".size-row").remove();
      return;
    }
    if (act === "export") {
      return download("lombok-akrilik-cadangan-" + today() + ".json", JSON.stringify({ dibuat: new Date().toISOString(), products: Store.products(), orders: Store.orders() }, null, 2));
    }
    if (act === "reset-products") {
      if (window.confirm("Kembalikan semua produk, harga, dan stok ke data awal? Perubahan produk yang kamu buat akan hilang.")) {
        Store.resetProducts();
        toast("Produk dikembalikan ke data awal.");
        render();
      }
    }
  });

  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t.matches("[data-act='status']")) {
      applyChange(t.getAttribute("data-code"), { status: t.value });
      toast("Tahap pesanan: " + (STATUS_TEXT[t.value] || t.value));
      return render();
    }
    if (t.matches("[data-stock]")) {
      var n = Math.max(0, parseInt(t.value, 10) || 0);
      Store.updateProduct(t.getAttribute("data-stock"), { stok: n });
      toast("Stok disimpan: " + n);
      return renderProducts();
    }
    if (t.id === "sel-all") {
      App.$all("[data-sel]").forEach(function (c) {
        c.checked = t.checked;
        selected[c.getAttribute("data-sel")] = t.checked;
      });
      return updateSelectionUi();
    }
    if (t.matches("[data-sel]")) {
      selected[t.getAttribute("data-sel")] = t.checked;
      updateSelectionUi();
    }
  });

  App.$("#burger").addEventListener("click", function () {
    App.$("#adm").classList.toggle("is-open");
  });
  App.$("#admin-nav").addEventListener("click", function () {
    App.$("#adm").classList.remove("is-open");
  });

  App.$("#back").addEventListener("click", function () {
    if (history.length > 1) history.back();
    else window.location.hash = "#ringkasan";
  });

  App.$("#logout").addEventListener("click", function () {
    Auth.logout();
    window.location.href = "admin-login.html";
  });

  /* ================= NAVIGASI ================= */

  function render() {
    if (!Auth.isAdmin()) return Auth.requireAdmin();
    var hash = (window.location.hash || "#ringkasan").slice(1);
    tab = ["ringkasan", "pesanan", "produk", "chat", "pengaturan"].indexOf(hash) > -1 ? hash : "ringkasan";
    App.$all("#admin-nav a").forEach(function (a) {
      a.classList.toggle("is-active", a.getAttribute("data-tab") === tab);
    });
    var open = Store.orders().filter(function (o) { return o.status !== "dibatalkan" && o.bayar !== "lunas"; }).length;
    var pill = App.$("#badge-orders");
    pill.textContent = open;
    pill.hidden = !open;
    updateChatBadge();

    if (tab === "ringkasan") renderSummary();
    else if (tab === "pesanan") renderOrders();
    else if (tab === "produk") renderProducts();
    else if (tab === "chat") renderChat();
    else renderSettings();
  }

  window.addEventListener("hashchange", function () {
    if (!modal.hidden) closeModal();
    else render();
  });

  // Pesanan baru dari tab pelanggan langsung muncul (kecuali sedang mengisi form)
  window.addEventListener("storage", function () {
    updateChatBadge();
    if (tab === "chat") { if (modal.hidden) renderChat(); return; }
    if (modal.hidden && document.activeElement && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) render();
    else if (modal.hidden && tab === "ringkasan") render();
  });

  render();
})();
