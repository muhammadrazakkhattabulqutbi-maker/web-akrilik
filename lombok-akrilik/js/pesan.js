/** HALAMAN BUAT PESANAN (pesan.html): pilih produk, ukuran, jumlah, harga otomatis, upload referensi */
(function () {
  "use strict";

  var App = window.App;
  var Store = window.Store;
  var Media = window.Media;
  var Cart = window.Cart;
  var CATEGORIES = window.CATEGORIES;
  var PRODUCTS = window.PRODUCTS;

  var form = App.$("#order-form");
  var selProduk = App.$("#f-produk");
  var selUkuran = App.$("#f-ukuran");
  var inQty = App.$("#f-jumlah");
  var err = App.$("#form-error");
  var mediaList = App.$("#media-list");
  var fileInput = App.$("#f-media");

  var files = []; // { id, name, type, size, url }
  var committed = false; // true bila file sudah dipindah ke keranjang

  // ---------- Pilihan produk (dikelompokkan per kategori) ----------
  var preset = App.params.get("p");
  var html = '<option value="">-- Pilih produk --</option>';
  CATEGORIES.forEach(function (c) {
    html += '<optgroup label="' + App.esc(c) + '">';
    PRODUCTS.filter(function (p) { return p.category === c; }).forEach(function (p) {
      var out = p.stok > 0 ? "" : " (stok habis)";
      html += '<option value="' + App.esc(p.slug) + '"' + (p.slug === preset ? " selected" : "") + (p.stok > 0 ? "" : " disabled") + ">" + App.esc(p.name) + out + "</option>";
    });
    html += "</optgroup>";
  });
  selProduk.innerHTML = html;

  function product() {
    return Store.getProduct(selProduk.value);
  }

  function qty() {
    return Math.max(1, parseInt(inQty.value, 10) || 1);
  }

  // ---------- Ukuran, stok, dan harga otomatis ----------
  function fillSizes() {
    var p = product();
    if (!p) {
      selUkuran.innerHTML = '<option value="">Pilih produk dulu</option>';
      selUkuran.disabled = true;
      return updatePrice();
    }
    if (!p.sizes.length) {
      selUkuran.innerHTML = '<option value="">Ukuran belum tersedia, hubungi kami</option>';
      selUkuran.disabled = true;
      return updatePrice();
    }
    selUkuran.disabled = false;
    selUkuran.innerHTML =
      '<option value="">-- Pilih ukuran --</option>' +
      p.sizes.map(function (s) {
        return '<option value="' + App.esc(s.label) + '">' + App.esc(s.label) + " — " + App.rupiah(s.harga) + "</option>";
      }).join("");
    if (p.sizes.length === 1) selUkuran.selectedIndex = 1;
    updatePrice();
  }

  function updatePrice() {
    var p = product();
    var unit = p ? Store.unitPrice(p, selUkuran.value) : 0;
    var n = qty();

    if (p && n > p.stok) {
      n = p.stok;
      inQty.value = n;
    }
    App.$("#stock-hint").textContent = p ? "Stok tersedia: " + p.stok : "";
    App.$("#p-unit").textContent = unit ? App.rupiah(unit) : "-";
    App.$("#p-qty").textContent = unit ? n + " pcs" : "-";
    App.$("#p-total").textContent = App.rupiah(unit * n);
  }

  selProduk.addEventListener("change", fillSizes);
  selUkuran.addEventListener("change", updatePrice);
  inQty.addEventListener("input", updatePrice);
  App.$("#qty-minus").addEventListener("click", function () {
    inQty.value = Math.max(1, qty() - 1);
    updatePrice();
  });
  App.$("#qty-plus").addEventListener("click", function () {
    inQty.value = qty() + 1;
    updatePrice();
  });
  fillSizes();

  function showError(msg) {
    err.textContent = msg;
    err.hidden = false;
    err.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  // ---------- Upload foto / video ----------
  function renderMedia() {
    mediaList.innerHTML = files.map(function (m, i) {
      var preview = m.type === "image"
        ? '<img src="' + m.url + '" alt="">'
        : '<video src="' + m.url + '" muted playsinline preload="metadata"></video><span class="media__play">&#9654;</span>';
      return (
        '<div class="media">' + preview +
        '<button type="button" class="media__del" data-i="' + i + '" aria-label="Hapus ' + App.esc(m.name) + '">&times;</button>' +
        "<small>" + App.esc(m.name) + "</small></div>"
      );
    }).join("");
  }

  fileInput.addEventListener("change", function () {
    err.hidden = true;
    var picked = Array.prototype.slice.call(fileInput.files);
    fileInput.value = "";
    if (files.length + picked.length > Media.LIMIT.maxFiles) {
      return showError("Maksimal " + Media.LIMIT.maxFiles + " file foto/video per item.");
    }
    picked.reduce(function (chain, file) {
      return chain.then(function () {
        return Media.add(file).then(function (rec) {
          return Media.url(rec.id).then(function (url) {
            rec.url = url;
            files.push(rec);
            renderMedia();
          });
        });
      });
    }, Promise.resolve()).catch(function (e) {
      showError(e && e.message ? e.message : "File tidak bisa diunggah.");
    });
  });

  mediaList.addEventListener("click", function (e) {
    var btn = e.target.closest(".media__del");
    if (!btn) return;
    var m = files.splice(parseInt(btn.getAttribute("data-i"), 10), 1)[0];
    if (m) {
      URL.revokeObjectURL(m.url);
      Media.remove(m.id);
    }
    renderMedia();
  });

  // File yang belum masuk keranjang dibersihkan bila halaman ditutup
  window.addEventListener("pagehide", function () {
    if (!committed) Media.removeMany(files);
  });

  // ---------- Kirim: tambah ke keranjang ----------
  var mode = "cart";
  App.$all('button[type="submit"]', form).forEach(function (b) {
    b.addEventListener("click", function () { mode = b.getAttribute("data-mode"); });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    err.hidden = true;

    var p = product();
    if (!p) return showError("Pilih produk terlebih dahulu.");
    if (!selUkuran.value) return showError("Pilih ukuran terlebih dahulu.");
    var n = qty();
    if (n > p.stok) return showError("Stok " + p.name + " tersisa " + p.stok + ".");

    // total jumlah produk yang sama di keranjang tidak boleh melebihi stok
    var inCart = Cart.items().filter(function (i) { return i.slug === p.slug; })
      .reduce(function (sum, i) { return sum + i.jumlah; }, 0);
    if (inCart + n > p.stok) return showError("Di keranjang sudah ada " + inCart + " pcs. Stok tersisa " + p.stok + ".");

    var ok = Cart.add({
      slug: p.slug,
      nama: p.name,
      ukuran: selUkuran.value,
      harga: Store.unitPrice(p, selUkuran.value),
      jumlah: n,
      catatan: App.$("#f-catatan").value.trim(),
      media: files.map(function (m) { return { id: m.id, name: m.name, type: m.type, size: m.size }; }),
    });
    if (!ok) return showError("Keranjang tidak bisa disimpan di browser ini. Hubungi kami via WhatsApp.");

    committed = true;
    window.location.href = mode === "buy" ? "keranjang.html" : "keranjang.html?baru=1";
  });
})();
