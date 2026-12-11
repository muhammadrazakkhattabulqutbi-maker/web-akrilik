/** HALAMAN SEMUA PRODUK: filter kategori, pencarian, paginasi */
(function () {
  "use strict";

  var App = window.App;
  var PRODUCTS = window.PRODUCTS;
  var CATEGORIES = window.CATEGORIES;

  var PER_PAGE = 16; // jumlah produk per halaman

  var category = App.params.get("kategori") || "";
  var query = (App.params.get("q") || "").toLowerCase();
  var page = parseInt(App.params.get("hal") || "1", 10);

  // ---------- Saring produk ----------
  var list = PRODUCTS.filter(function (p) {
    var matchCategory = !category || p.category === category;
    var haystack = (p.name + " " + p.category + " " + p.description).toLowerCase();
    var matchQuery = !query || haystack.indexOf(query) > -1;
    return matchCategory && matchQuery;
  });

  // ---------- Judul & breadcrumb ----------
  var title = category || (query ? 'Hasil pencarian: "' + App.params.get("q") + '"' : "Semua Produk");
  App.$("#page-title").textContent = title;
  App.$("#total").textContent = list.length + " produk";

  var crumb = App.$("#crumb");
  crumb.innerHTML = '<a href="index.html">Beranda</a> / <a href="produk.html">Produk</a>';
  if (category) crumb.appendChild(document.createTextNode(" / " + category));

  // ---------- Tombol filter kategori ----------
  var chips = '<a class="' + (!category ? "is-active" : "") + '" href="produk.html">Semua</a>';
  chips += CATEGORIES.map(function (c) {
    return '<a class="' + (c === category ? "is-active" : "") + '" href="' + App.categoryUrl(c) + '">' + c + "</a>";
  }).join("");
  App.$("#chips").innerHTML = chips;

  // ---------- Daftar produk ----------
  var totalPages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  if (page > totalPages || page < 1) page = 1;

  var visible = list.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  App.$("#product-grid").innerHTML = visible.length
    ? visible.map(App.productCard).join("")
    : '<p class="empty">Produk tidak ditemukan. Hubungi kami untuk pesanan custom.</p>';

  // ---------- Paginasi ----------
  if (totalPages > 1) {
    var html = "";
    for (var i = 1; i <= totalPages; i++) {
      var params = new URLSearchParams(App.params);
      params.set("hal", i);
      html += '<a class="' + (i === page ? "is-active" : "") + '" href="produk.html?' + params.toString() + '">' + i + "</a>";
    }
    App.$("#pager").innerHTML = html;
  }
})();
