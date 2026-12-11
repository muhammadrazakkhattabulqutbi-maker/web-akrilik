/** HALAMAN DETAIL PRODUK (detail.html?p=slug-produk) */
(function () {
  "use strict";

  var App = window.App;
  var PRODUCTS = window.PRODUCTS;

  var slug = App.params.get("p");
  var product = PRODUCTS.filter(function (p) {
    return p.slug === slug;
  })[0] || PRODUCTS[0];

  if (!product) {
    App.$("#detail").innerHTML = '<p class="empty">Produk tidak ditemukan. <a class="link-accent" href="produk.html">Lihat semua produk</a></p>';
    return;
  }

  document.title = product.name + " | Lombok Akrilik";


  var esc = App.esc;
  var specs = product.specs.map(function (s) {
    return "<li>" + esc(s) + "</li>";
  }).join("");

  var soldOut = !(product.stok > 0);
  var priceHtml = product.sizes.length
    ? '<p class="detail__price">Mulai ' + App.rupiah(window.Store.minPrice(product)) + " <small>· harga sesuai ukuran</small></p>" +
      '<ul class="size-list">' + product.sizes.map(function (s) {
        return "<li><span>" + esc(s.label) + "</span><b>" + App.rupiah(s.harga) + "</b></li>";
      }).join("") + "</ul>"
    : '<p class="detail__price">Harga sesuai ukuran &amp; bahan</p>';

  var message = "Halo Lombok Akrilik, saya tertarik dengan " + product.name + ". Bisa minta penawaran?";

  App.$("#detail").innerHTML =
    '<div class="breadcrumb">' +
    '  <a href="index.html">Beranda</a> / ' +
    '  <a href="' + App.categoryUrl(product.category) + '">' + esc(product.category) + "</a> / " + esc(product.name) +
    "</div>" +
    '<div class="detail">' +
    '  <div class="detail__image"><img src="' + esc(App.productImage(product)) + '" alt="' + esc(product.name) + '" onerror="this.onerror=null;this.src=\'images/logo.png\'"></div>' +
    '  <div class="detail__info">' +
    '    <span class="tag">' + esc(product.category) + "</span>" +
    "    <h1>" + esc(product.name) + "</h1>" +
    priceHtml +
    '    <p class="stock ' + (soldOut ? "stock--out" : "") + '">' + (soldOut ? "Stok habis" : "Stok tersedia: " + product.stok) + "</p>" +
    "    <p>" + esc(product.description) + "</p>" +
    '    <ul class="specs">' + specs + "</ul>" +
    '    <div class="actions">' +
    "      " + (soldOut ? '<span class="btn btn--disabled">Stok Habis</span>' : '<a class="btn" href="pesan.html?p=' + encodeURIComponent(product.slug) + '">Pesan Sekarang</a>') +
    '      <a class="btn btn--wa" target="_blank" rel="noopener" href="' + App.waLink(message) + '">' + App.icon("whatsapp") + " Tanya via WhatsApp</a>" +
    "    </div>" +
    '    <p class="note">Gratis konsultasi custom. Kirim ukuran, referensi, atau logo kamu lewat WhatsApp.</p>' +
    "  </div>" +
    "</div>";

  // Produk terkait: sekategori dulu, lalu produk lain
  var related = PRODUCTS.filter(function (p) {
    return p.category === product.category && p.slug !== product.slug;
  }).concat(
    PRODUCTS.filter(function (p) {
      return p.category !== product.category;
    })
  ).slice(0, 4);

  App.$("#related").innerHTML = related.map(App.productCard).join("");
})();
