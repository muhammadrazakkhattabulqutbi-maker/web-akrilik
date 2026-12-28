/** HALAMAN BUAT PESANAN (pesan.html): pilih produk (kartu), isi jumlah per ukuran, catatan, referensi */
(function () {
  "use strict";

  var App = window.App;
  var Store = window.Store;
  var Media = window.Media;
  var Cart = window.Cart;
  var esc = App.esc;

  var form = App.$("#order-form");
  var err = App.$("#form-error");
  var mediaList = App.$("#media-list");
  var fileInput = App.$("#f-media");
  var chosenEl = App.$("#chosen");
  var picker = App.$("#picker");
  var variants = App.$("#variants");

  var files = []; // { id, name, type, size, url }
  var committed = false; // true bila file sudah dipindah ke keranjang
  var slug = "";
  var qtys = []; // jumlah per ukuran, urutannya sama dengan product.sizes
  var category = "";

  function product() {
    return slug ? Store.getProduct(slug) : null;
  }

  function img(p) {
    return '<img src="' + esc(App.productImage(p)) + '" alt="" loading="lazy" onerror="this.onerror=null;this.src=\'images/logo.png\'">';
  }

  // ---------- Pilih produk (kartu bergambar, tanpa dropdown) ----------
  function renderPicker() {
    var all = Store.products();
    var cats = Store.allCategories().filter(function (c) { return all.some(function (p) { return p.category === c; }); });
    App.$("#pick-cats").innerHTML = [""].concat(cats).map(function (c) {
      return '<button type="button" class="pick-cat' + (c === category ? " is-active" : "") + '" data-cat="' + esc(c) + '">' + esc(c || "Semua") + "</button>";
    }).join("");
    App.$("#pick-grid").innerHTML = all.filter(function (p) { return !category || p.category === category; }).map(function (p) {
      return (
        '<button type="button" class="pick" data-slug="' + esc(p.slug) + '"' + (p.stok > 0 ? "" : " disabled") + ">" + img(p) +
        "<b>" + esc(p.name) + "</b><small>" + (p.stok > 0 ? "Mulai " + App.rupiah(Store.minPrice(p)) : "Stok habis") + "</small></button>"
      );
    }).join("");
  }

  function select(newSlug) {
    var p = Store.getProduct(newSlug);
    slug = p && p.stok > 0 ? p.slug : "";
    p = product();
    qtys = p ? p.sizes.map(function () { return p.sizes.length === 1 ? 1 : 0; }) : [];
    err.hidden = true;

    picker.hidden = !!p;
    chosenEl.hidden = !p;
    App.$("#size-field").hidden = !p;
    if (p) {
      chosenEl.innerHTML = img(p) + "<div><b>" + esc(p.name) + "</b><small>" + esc(p.category) + " · Stok " + p.stok + "</small></div>" +
        '<button type="button" class="btn btn--outline btn--small" id="change-product">Ganti produk</button>';
      App.$("#ask-admin").href = App.chatLink("Halo admin, saya mau tanya ukuran lain untuk " + p.name + ".");
    } else {
      renderPicker();
    }
    renderVariants();
  }

  // ---------- Jumlah per ukuran ----------
  function renderVariants() {
    var p = product();
    variants.innerHTML = !p ? "" : p.sizes.map(function (s, i) {
      return (
        '<div class="variant" data-i="' + i + '"><div class="variant__info"><b>' + esc(s.label) + "</b><small>" + App.rupiah(s.harga) + " / pcs</small></div>" +
        '<div class="qty qty--small"><button type="button" data-step="-1" aria-label="Kurangi ' + esc(s.label) + '">&minus;</button>' +
        '<input type="number" min="0" inputmode="numeric" value="' + qtys[i] + '" aria-label="Jumlah ' + esc(s.label) + '">' +
        '<button type="button" data-step="1" aria-label="Tambah ' + esc(s.label) + '">+</button></div></div>'
      );
    }).join("") || '<p class="note">Ukuran belum tersedia. Tanyakan lewat Chat Admin.</p>';
    updatePrice();
  }

  /** Daftar ukuran yang jumlahnya > 0 */
  function picked() {
    var p = product();
    if (!p) return [];
    return p.sizes.map(function (s, i) {
      return { ukuran: s.label, harga: Number(s.harga) || 0, jumlah: qtys[i] || 0 };
    }).filter(function (x) { return x.jumlah > 0; });
  }

  function setQty(i, value) {
    var p = product();
    if (!p) return;
    var others = qtys.reduce(function (sum, n, j) { return j === i ? sum : sum + n; }, 0);
    qtys[i] = Math.max(0, Math.min(parseInt(value, 10) || 0, p.stok - others));
    var input = App.$('.variant[data-i="' + i + '"] input');
    input.value = qtys[i];
    updatePrice();
  }

  function updatePrice() {
    var p = product();
    var list = picked();
    var count = list.reduce(function (n, x) { return n + x.jumlah; }, 0);
    App.$all(".variant").forEach(function (el) { el.classList.toggle("is-picked", qtys[el.getAttribute("data-i")] > 0); });
    App.$("#stock-hint").textContent = p ? "Stok tersedia: " + p.stok + " pcs (gabungan semua ukuran)" : "";
    App.$("#p-sizes").textContent = list.length ? list.length + " ukuran" : "-";
    App.$("#p-qty").textContent = count ? count + " pcs" : "-";
    App.$("#p-total").textContent = App.rupiah(list.reduce(function (sum, x) { return sum + x.harga * x.jumlah; }, 0));
  }

  variants.addEventListener("click", function (e) {
    var b = e.target.closest("[data-step]");
    if (!b) return;
    var i = Number(b.closest(".variant").getAttribute("data-i"));
    setQty(i, qtys[i] + Number(b.getAttribute("data-step")));
  });
  variants.addEventListener("change", function (e) {
    setQty(Number(e.target.closest(".variant").getAttribute("data-i")), e.target.value);
  });
  // Enter di kolom jumlah jangan langsung mengirim form
  variants.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); e.target.blur(); }
  });

  App.$("#pick-cats").addEventListener("click", function (e) {
    var b = e.target.closest("[data-cat]");
    if (!b) return;
    category = b.getAttribute("data-cat");
    renderPicker();
  });
  App.$("#pick-grid").addEventListener("click", function (e) {
    var b = e.target.closest("[data-slug]");
    if (!b) return;
    select(b.getAttribute("data-slug"));
    history.replaceState(null, "", "pesan.html?p=" + encodeURIComponent(slug));
  });
  chosenEl.addEventListener("click", function (e) {
    if (e.target.closest("#change-product")) select("");
  });

  var note = App.$("#f-catatan");
  note.addEventListener("input", function () {
    App.$("#note-count").textContent = note.value.length + " / 2000 karakter";
    note.style.height = "auto";
    note.style.height = note.scrollHeight + 2 + "px";
  });

  select(App.params.get("p") || "");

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

  function addFiles(fileList) {
    err.hidden = true;
    var picked = Array.prototype.slice.call(fileList);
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
  }

  fileInput.addEventListener("change", function () {
    addFiles(fileInput.files);
    fileInput.value = "";
  });

  var zone = App.$("#upload-zone");
  ["dragover", "dragleave", "drop"].forEach(function (type) {
    zone.addEventListener(type, function (e) {
      e.preventDefault();
      zone.classList.toggle("is-drag", type === "dragover");
      if (type === "drop") addFiles(e.dataTransfer.files);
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

  // ---------- Kirim: checkout langsung atau tambah ke keranjang ----------
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    err.hidden = true;
    var mode = e.submitter ? e.submitter.getAttribute("data-mode") : "buy";

    var p = product();
    if (!p) return showError("Pilih produk terlebih dahulu.");
    var list = picked();
    if (!list.length) return showError("Isi jumlah minimal pada satu ukuran.");
    var n = list.reduce(function (sum, x) { return sum + x.jumlah; }, 0);
    if (n > p.stok) return showError("Stok " + p.name + " tersisa " + p.stok + ".");

    if (mode === "cart") {
      // total produk yang sama di keranjang tidak boleh melebihi stok
      var inCart = Cart.items().filter(function (i) { return i.slug === p.slug; })
        .reduce(function (sum, i) { return sum + i.jumlah; }, 0);
      if (inCart + n > p.stok) return showError("Di keranjang sudah ada " + inCart + " pcs. Stok tersisa " + p.stok + ".");
    }

    var items = list.map(function (x) {
      return {
        slug: p.slug,
        nama: p.name,
        ukuran: x.ukuran,
        harga: x.harga,
        jumlah: x.jumlah,
        catatan: note.value.trim(),
        media: files.map(function (m) { return { id: m.id, name: m.name, type: m.type, size: m.size }; }),
      };
    });
    var ok = mode === "buy" ? Cart.direct.replace(items) : Cart.addMany(items);
    if (!ok) return showError("Pesanan tidak bisa disimpan di browser ini. Hubungi kami lewat Chat Admin.");

    committed = true;
    window.location.href = mode === "buy" ? "keranjang.html?langsung=1" : "keranjang.html?baru=1";
  });
})();
