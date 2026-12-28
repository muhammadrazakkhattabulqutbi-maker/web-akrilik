/** HALAMAN KERANJANG & CHECKOUT (keranjang.html) */
(function () {
  "use strict";

  var App = window.App;
  var Store = window.Store;
  // ?langsung=1 -> checkout langsung dari halaman Buat Pesanan (keranjang tidak disentuh)
  var direct = App.params.get("langsung") === "1";
  var Cart = direct ? window.Cart.direct : window.Cart;
  var Auth = window.Auth;
  var esc = App.esc;

  var wrap = App.$("#cart-wrap");
  var emptyBox = App.$("#cart-empty");
  var listEl = App.$("#cart-items");
  var form = App.$("#checkout-form");
  var loginNeed = App.$("#login-need");
  var err = App.$("#form-error");

  if (App.params.get("baru") === "1") {
    App.$("#notice").innerHTML = '<div class="alert alert--ok"><b>Ditambahkan ke keranjang.</b> Kamu bisa menambah produk lain atau langsung checkout.</div>';
  }

  if (direct) {
    App.$("#page-title").textContent = "Checkout Langsung";
    App.$("#page-sub").textContent = "Periksa pesananmu, lengkapi data, lalu bayar. Isi keranjangmu tidak berubah.";
    App.$("#add-more").hidden = true;
    App.$("#login-link").href = "login.html?next=" + encodeURIComponent("keranjang.html?langsung=1");
    document.title = "Checkout | Lombok Akrilik";
  }

  // ---------- Daftar item ----------
  function maxQty(item) {
    var p = Store.getProduct(item.slug);
    return p ? p.stok : 0;
  }

  function render() {
    var items = Cart.items();
    emptyBox.hidden = items.length > 0;
    wrap.hidden = items.length === 0;
    if (!items.length) return;

    listEl.innerHTML = items.map(function (i) {
      var p = Store.getProduct(i.slug);
      var img = p ? App.productImage(p) : "images/logo.png";
      var gone = !p ? '<p class="cart-warn">Produk ini sudah tidak tersedia. Hapus dari keranjang.</p>' : "";
      var low = p && i.jumlah > p.stok ? '<p class="cart-warn">Stok tersisa ' + p.stok + ". Kurangi jumlahnya.</p>" : "";
      return (
        '<article class="cart-item" data-id="' + esc(i.id) + '">' +
        '<img src="' + esc(img) + '" alt="">' +
        '<div class="cart-item__body">' +
        "<h4>" + esc(i.nama) + "</h4>" +
        "<small>" + esc(i.ukuran) + " · " + App.rupiah(i.harga) + " / pcs</small>" +
        (i.catatan ? '<p class="cart-note">Catatan: ' + esc(i.catatan) + "</p>" : "") +
        (i.media && i.media.length ? '<p class="cart-note">&#128206; ' + i.media.length + " foto/video referensi terlampir</p>" : "") +
        gone + low +
        '<div class="cart-item__row">' +
        '<div class="qty qty--small"><button type="button" data-act="minus" aria-label="Kurangi">&minus;</button>' +
        '<input type="number" min="1" value="' + i.jumlah + '" data-act="qty" aria-label="Jumlah">' +
        '<button type="button" data-act="plus" aria-label="Tambah">+</button></div>' +
        "<b>" + App.rupiah(i.harga * i.jumlah) + "</b>" +
        '<button type="button" class="link-btn" data-act="remove">Hapus</button>' +
        "</div></div></article>"
      );
    }).join("");

    App.$("#s-count").textContent = Cart.count();
    renderTotals();
  }

  function isKirim() {
    return form.elements.pengambilan.value === "Kirim ke alamat";
  }

  var courierBox = App.$("#courier-picker");
  courierBox.innerHTML = (window.SITE.ongkir.kurir || []).map(function (k, i) {
    return (
      '<label class="method"><input type="radio" name="kurir" value="' + esc(k.nama) + '"' + (i === 0 ? " checked" : "") + ">" +
      '<span class="method__box">' + esc(k.nama) + "<small>" + App.rupiah(k.tarifPerKg) + "/kg</small></span></label>"
    );
  }).join("");

  function courier() {
    var el = form.querySelector('input[name="kurir"]:checked');
    return el ? el.value : "";
  }

  /** Subtotal, ongkir (sesuai berat & kurir) dan total bayar */
  function renderTotals() {
    var ship = App.orders.shipping(Cart.items(), isKirim(), courier());
    var row = App.$("#s-ship-row");
    row.hidden = !isKirim();
    App.$("#s-ship-label").textContent = "Ongkir " + courier() + " (" + ship.kg + " kg)";
    App.$("#s-sub").textContent = App.rupiah(Cart.total());
    App.$("#s-ship").textContent = App.rupiah(ship.ongkir);
    App.$("#s-total").textContent = App.rupiah(Cart.total() + ship.ongkir);
  }

  listEl.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-act]");
    if (!btn) return;
    var row = btn.closest(".cart-item");
    var id = row.getAttribute("data-id");
    var item = Cart.items().filter(function (i) { return i.id === id; })[0];
    if (!item) return;
    var act = btn.getAttribute("data-act");
    if (act === "plus") Cart.setQty(id, Math.min(item.jumlah + 1, Math.max(1, maxQty(item))));
    if (act === "minus") Cart.setQty(id, item.jumlah - 1);
    if (act === "remove") {
      if (!window.confirm("Hapus " + item.nama + " (" + item.ukuran + ") dari daftar?")) return;
      Cart.remove(id);
    }
    render();
  });

  listEl.addEventListener("change", function (e) {
    if (e.target.getAttribute("data-act") !== "qty") return;
    var id = e.target.closest(".cart-item").getAttribute("data-id");
    var item = Cart.items().filter(function (i) { return i.id === id; })[0];
    if (!item) return;
    var n = Math.max(1, parseInt(e.target.value, 10) || 1);
    Cart.setQty(id, Math.min(n, Math.max(1, maxQty(item))));
    render();
  });

  // ---------- Akun & form checkout ----------
  var session = Auth.current();
  if (session && session.role === "admin") {
    loginNeed.hidden = false;
    loginNeed.innerHTML = "Kamu masuk sebagai admin. Checkout hanya untuk akun pelanggan. Keluar dulu lalu daftar/masuk sebagai pelanggan.";
  } else if (!session) {
    loginNeed.hidden = false;
  } else {
    form.hidden = false;
    form.elements.nama.value = session.nama || "";
    form.elements.wa.value = session.wa || "";
  }

  App.renderMethodPicker(App.$("#pay-picker"), App.$("#pay-detail"), false);

  App.$all('input[name="pengambilan"]', form).forEach(function (radio) {
    radio.addEventListener("change", function () {
      App.$("#ship-wrap").hidden = !isKirim();
      // COD hanya tersedia untuk pengiriman ke alamat
      App.renderMethodPicker(App.$("#pay-picker"), App.$("#pay-detail"), isKirim());
      renderTotals();
    });
  });
  courierBox.addEventListener("change", renderTotals);

  function showError(msg) {
    err.textContent = msg;
    err.hidden = false;
    err.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    err.hidden = true;
    var f = form.elements;
    var user = Auth.current();
    var items = Cart.items();
    var phone = f.wa.value.replace(/[^\d+]/g, "");

    if (!user || user.role !== "customer") return showError("Silakan masuk dulu.");
    if (!items.length) return showError("Keranjang masih kosong.");
    if (!f.nama.value.trim()) return showError("Nama wajib diisi.");
    if (phone.replace(/\D/g, "").length < 9) return showError("Nomor WhatsApp belum benar.");
    if (isKirim() && !courier()) return showError("Pilih jasa pengiriman.");
    if (isKirim() && !f.alamat.value.trim()) return showError("Alamat pengiriman wajib diisi.");

    // Cek stok & harga terbaru dari data produk (harga bisa berubah oleh admin)
    var need = {};
    var finalItems = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var p = Store.getProduct(it.slug);
      if (!p) return showError(it.nama + " sudah tidak tersedia. Hapus dari keranjang.");
      var unit = Store.unitPrice(p, it.ukuran);
      if (!unit) return showError("Ukuran " + it.ukuran + " untuk " + it.nama + " sudah tidak tersedia. Hapus lalu pesan ulang.");
      need[p.slug] = (need[p.slug] || 0) + it.jumlah;
      if (need[p.slug] > p.stok) return showError("Stok " + p.name + " tersisa " + p.stok + ". Kurangi jumlahnya.");
      finalItems.push({ slug: p.slug, nama: p.name, ukuran: it.ukuran, harga: unit, jumlah: it.jumlah, catatan: it.catatan || "", media: it.media || [] });
    }

    var subtotal = finalItems.reduce(function (sum, x) { return sum + x.harga * x.jumlah; }, 0);
    var ship = App.orders.shipping(finalItems, isKirim(), courier());
    var total = subtotal + ship.ongkir;
    var order = {
      kode: App.orders.newCode(),
      userId: user.id,
      tanggal: new Date().toISOString(),
      items: finalItems,
      subtotal: subtotal,
      ongkir: ship.ongkir,
      beratGram: ship.gram,
      total: total,
      nama: f.nama.value.trim(),
      wa: phone,
      kurir: isKirim() ? courier() : "",
      pengambilan: isKirim() ? "Kirim via " + courier() + ": " + f.alamat.value.trim() : "Ambil di toko",
      metode: App.selectedMethod(form),
      bayar: "belum",
      status: App.orders.isCod(App.selectedMethod(form)) ? "diterima" : "menunggu_bayar",
      catatan: "",
      update: new Date().toISOString().slice(0, 10),
      tglBayar: "",
    };

    if (!App.orders.add(order)) return showError("Pesanan tidak bisa disimpan di browser ini. Hubungi kami lewat Chat Admin.");

    Object.keys(need).forEach(function (slug) { Store.adjustStock(slug, -need[slug]); });
    Cart.clear(true); // file referensi ikut pindah ke pesanan
    window.location.href = "pesanan.html?kode=" + encodeURIComponent(order.kode) + "&baru=1";
  });

  window.addEventListener("storage", render);
  render();
})();
