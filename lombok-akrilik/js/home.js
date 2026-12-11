/** HALAMAN BERANDA: slider hero, slider produk, grid kategori */
(function () {
  "use strict";

  var App = window.App;
  var PRODUCTS = window.PRODUCTS;
  var CATEGORIES = window.CATEGORIES;

  // ---------- Slider banner (otomatis ganti tiap 4 detik) ----------
  var slides = App.$all(".slide");
  if (slides.length) {
    var current = 0;
    setInterval(function () {
      slides[current].classList.remove("is-active");
      current = (current + 1) % slides.length;
      slides[current].classList.add("is-active");
    }, 4000);
  }

  // ---------- Slider produk "Yang paling dicari" ----------
  var track = App.$("#track");
  if (track) {
    track.innerHTML = PRODUCTS.map(App.productCard).join("");

    var counter = App.$("#counter");
    var prev = App.$("#prev");
    var next = App.$("#next");

    // Lebar satu "langkah" = lebar kartu + jarak antar kartu
    function stepSize() {
      var card = track.querySelector(".card");
      if (!card) return track.clientWidth;
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return card.getBoundingClientRect().width + gap;
    }

    function perView() {
      return Math.max(1, Math.round((track.clientWidth + 1) / stepSize()));
    }

    function maxScroll() {
      return track.scrollWidth - track.clientWidth;
    }

    function update() {
      var view = perView();
      var totalPages = Math.max(1, Math.ceil(PRODUCTS.length / view));
      var atEnd = track.scrollLeft >= maxScroll() - 2;
      var page = atEnd ? totalPages : Math.round(track.scrollLeft / (stepSize() * view)) + 1;
      page = Math.min(Math.max(page, 1), totalPages);
      counter.innerHTML = "<b>" + String(page).padStart(2, "0") + "</b> / " + String(totalPages).padStart(2, "0");
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = atEnd;
    }

    function go(direction) {
      track.scrollBy({ left: direction * stepSize() * perView(), behavior: "smooth" });
    }

    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    prev.addEventListener("click", function () { go(-1); });
    next.addEventListener("click", function () { go(1); });
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    });
    update();
  }

  // ---------- Grid kategori ----------
  var grid = App.$("#category-grid");
  if (grid) {
    grid.innerHTML = CATEGORIES.map(function (name, i) {
      var total = PRODUCTS.filter(function (p) {
        return p.category === name;
      }).length;
      return (
        '<a class="cat-card" href="' + App.categoryUrl(name) + '">' +
        "  <span>0" + (i + 1) + "</span>" +
        "  <strong>" + name + "</strong>" +
        "  <em>" + total + " produk</em>" +
        "  <i>&rarr;</i>" +
        "</a>"
      );
    }).join("");
  }
})();
