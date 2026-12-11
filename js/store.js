/**
 * PENYIMPANAN DATA (produk, pesanan, akun)
 * -----------------------------------------------------------
 * Situs ini statis (tanpa server), jadi semua data disimpan di localStorage
 * browser. Dashboard Admin dan halaman pelanggan membaca data yang sama
 * SELAMA dibuka di browser/perangkat yang sama.
 *
 * Kalau nanti pindah ke server (Firebase, Supabase, dll), cukup ganti isi
 * file ini: semua halaman lain hanya memanggil fungsi window.Store.
 */
(function () {
  "use strict";

  var KEY = {
    products: "la-products",
    orders: "la-orders",
    users: "la-users",
    session: "la-session",
    cart: "la-cart",
    admin: "la-admin",
  };

  var BASE_CATEGORIES = (window.CATEGORIES || []).slice();

  function read(key, fallback) {
    try {
      var value = JSON.parse(localStorage.getItem(key));
      return value === null || value === undefined ? fallback : value;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function slugify(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "produk";
  }

  /** Hash sederhana (hanya penyamar, BUKAN pengaman sungguhan: lihat README) */
  function hash(text) {
    var s = "la|" + text;
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0, ch; i < s.length; i++) {
      ch = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }

  function uid(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  /* ---------------- PRODUK ---------------- */

  function normalizeProduct(p) {
    p.sizes = Array.isArray(p.sizes) ? p.sizes : [];
    p.specs = Array.isArray(p.specs) ? p.specs : [];
    p.stok = Math.max(0, parseInt(p.stok, 10) || 0);
    return p;
  }

  function products() {
    var list = read(KEY.products, null);
    if (!Array.isArray(list)) list = clone(window.DEFAULT_PRODUCTS || []);
    return list.map(normalizeProduct);
  }

  function saveProducts(list) {
    var ok = write(KEY.products, list);
    refresh();
    return ok;
  }

  function getProduct(slug) {
    return products().filter(function (p) { return p.slug === slug; })[0] || null;
  }

  function uniqueSlug(name, ignoreSlug) {
    var base = slugify(name);
    var slug = base;
    var n = 2;
    var taken = products().map(function (p) { return p.slug; });
    while (taken.indexOf(slug) > -1 && slug !== ignoreSlug) slug = base + "-" + n++;
    return slug;
  }

  function addProduct(p) {
    var list = products();
    p.slug = uniqueSlug(p.name);
    list.push(normalizeProduct(p));
    return saveProducts(list) ? p : null;
  }

  function updateProduct(slug, patch) {
    var list = products();
    for (var i = 0; i < list.length; i++) {
      if (list[i].slug === slug) {
        Object.keys(patch).forEach(function (k) { list[i][k] = patch[k]; });
        normalizeProduct(list[i]);
        return saveProducts(list);
      }
    }
    return false;
  }

  function deleteProduct(slug) {
    return saveProducts(products().filter(function (p) { return p.slug !== slug; }));
  }

  function resetProducts() {
    try { localStorage.removeItem(KEY.products); } catch (e) {}
    refresh();
  }

  /** Semua kategori (bawaan + kategori baru dari admin), walau belum ada produknya */
  function allCategories() {
    var list = BASE_CATEGORIES.slice();
    products().forEach(function (p) {
      if (list.indexOf(p.category) === -1) list.push(p.category);
    });
    return list;
  }

  /** Harga satuan dari produk + label ukuran (0 bila tidak ditemukan) */
  function unitPrice(product, sizeLabel) {
    var sizes = (product && product.sizes) || [];
    for (var i = 0; i < sizes.length; i++) if (sizes[i].label === sizeLabel) return Number(sizes[i].harga) || 0;
    return 0;
  }

  function minPrice(product) {
    var prices = ((product && product.sizes) || []).map(function (s) { return Number(s.harga) || 0; });
    return prices.length ? Math.min.apply(null, prices) : 0;
  }

  /** Kurangi / tambah stok (delta negatif = mengurangi) */
  function adjustStock(slug, delta) {
    var p = getProduct(slug);
    if (!p) return;
    updateProduct(slug, { stok: Math.max(0, p.stok + delta) });
  }

  /* ---------------- PESANAN ---------------- */

  function orders() {
    var list = read(KEY.orders, []);
    return Array.isArray(list) ? list : [];
  }

  function saveOrders(list) {
    return write(KEY.orders, list);
  }

  function findOrder(code) {
    return orders().filter(function (o) { return o.kode === code; })[0] || null;
  }

  function addOrder(order) {
    var list = orders();
    list.unshift(order);
    return saveOrders(list);
  }

  function updateOrder(code, patch) {
    var list = orders();
    for (var i = 0; i < list.length; i++) {
      if (list[i].kode === code) {
        Object.keys(patch).forEach(function (k) { list[i][k] = patch[k]; });
        return saveOrders(list);
      }
    }
    return false;
  }

  /* ---------------- AKUN ---------------- */

  function users() {
    var list = read(KEY.users, []);
    return Array.isArray(list) ? list : [];
  }

  function saveUsers(list) {
    return write(KEY.users, list);
  }

  /* ---------------- SINKRONISASI ---------------- */

  function refresh() {
    window.PRODUCTS = products();
    window.CATEGORIES = allCategories().filter(function (c) {
      return window.PRODUCTS.some(function (p) { return p.category === c; });
    });
  }

  refresh();

  window.Store = {
    KEY: KEY,
    read: read,
    write: write,
    clone: clone,
    hash: hash,
    uid: uid,
    slugify: slugify,
    products: products,
    saveProducts: saveProducts,
    getProduct: getProduct,
    addProduct: addProduct,
    updateProduct: updateProduct,
    deleteProduct: deleteProduct,
    resetProducts: resetProducts,
    allCategories: allCategories,
    unitPrice: unitPrice,
    minPrice: minPrice,
    adjustStock: adjustStock,
    orders: orders,
    saveOrders: saveOrders,
    findOrder: findOrder,
    addOrder: addOrder,
    updateOrder: updateOrder,
    users: users,
    saveUsers: saveUsers,
    refresh: refresh,
  };
})();
