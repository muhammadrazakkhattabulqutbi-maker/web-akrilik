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
    chats: "la-chats",
    guest: "la-guest",
  };

  var cloud = window.Cloud && window.Cloud.enabled ? window.Cloud : null;
  // Salinan terakhir data online (id -> JSON), untuk mengirim hanya yang berubah
  var remote = { products: {}, orders: {} };
  var ordersReady = !cloud; // pesanan baru dikirim massal setelah data online diterima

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

  /** Kirim perubahan daftar ke database online (hanya dokumen yang berubah / dihapus) */
  function pushDiff(col, idField, list) {
    if (!cloud) return;
    var seen = {};
    list.forEach(function (item) {
      var id = item[idField];
      var json = JSON.stringify(item);
      seen[id] = true;
      if (remote[col][id] !== json) {
        remote[col][id] = json;
        cloud.set(col, id, item);
      }
    });
    Object.keys(remote[col]).forEach(function (id) {
      if (!seen[id]) {
        delete remote[col][id];
        cloud.del(col, id);
      }
    });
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
    pushDiff("products", "slug", list);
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
    var next = Math.max(0, p.stok + delta);
    var list = products();
    list.forEach(function (x) { if (x.slug === slug) x.stok = next; });
    write(KEY.products, list);
    refresh();
    if (cloud) {
      remote.products[slug] = JSON.stringify(list.filter(function (x) { return x.slug === slug; })[0]);
      cloud.incStock(slug, delta);
    }
  }

  /* ---------------- PESANAN ---------------- */

  function orders() {
    var list = read(KEY.orders, []);
    return Array.isArray(list) ? list : [];
  }

  function saveOrders(list) {
    var ok = write(KEY.orders, list);
    if (ordersReady) pushDiff("orders", "kode", list);
    return ok;
  }

  /** Kirim satu pesanan saja ke database online */
  function pushOrder(order) {
    if (!cloud || !order) return;
    remote.orders[order.kode] = JSON.stringify(order);
    cloud.set("orders", order.kode, order);
  }

  function findOrder(code) {
    return orders().filter(function (o) { return o.kode === code; })[0] || null;
  }

  function addOrder(order) {
    var list = orders();
    list.unshift(order);
    var ok = write(KEY.orders, list);
    pushOrder(order);
    return ok;
  }

  function updateOrder(code, patch) {
    var list = orders();
    for (var i = 0; i < list.length; i++) {
      if (list[i].kode === code) {
        Object.keys(patch).forEach(function (k) { list[i][k] = patch[k]; });
        var ok = write(KEY.orders, list);
        pushOrder(list[i]);
        return ok;
      }
    }
    return false;
  }

  /* ---------------- CHAT ---------------- */
  // Satu pesan = satu dokumen: { id, userId, nama, from: "user"|"admin", text, img, waktu, dibaca }

  function chats() {
    var list = read(KEY.chats, []);
    return Array.isArray(list) ? list : [];
  }

  function saveChats(list) {
    list.sort(function (a, b) { return String(a.waktu).localeCompare(String(b.waktu)); });
    return write(KEY.chats, list);
  }

  function sendChat(msg) {
    var list = chats();
    list.push(msg);
    if (!saveChats(list)) return false;
    if (cloud) {
      cloud.set("chats", msg.id, msg);
      if (msg.from === "user") watchChats(msg.userId);
    }
    return true;
  }

  /** Ubah pesan yang cocok, simpan, lalu kirim hanya yang berubah */
  function changeChats(match, change) {
    var list = chats();
    var changed = list.filter(match);
    if (!changed.length) return;
    changed.forEach(change);
    saveChats(list);
    if (cloud) changed.forEach(function (m) { cloud.set("chats", m.id, m); });
  }

  /** Tandai pesan dari lawan bicara sudah dibaca. side = "user" | "admin" */
  function readChat(userId, side) {
    changeChats(
      function (m) { return m.userId === userId && m.from !== side && !m.dibaca; },
      function (m) { m.dibaca = true; }
    );
  }

  /** Chat yang dibuat sebagai tamu dipindahkan ke akun setelah pelanggan masuk */
  function claimGuestChats(session) {
    var guest = read(KEY.guest, null);
    if (!guest || !session || session.role !== "customer") return;
    changeChats(
      function (m) { return m.userId === guest.id; },
      function (m) { m.userId = session.id; m.nama = session.nama; }
    );
    try { localStorage.removeItem(KEY.guest); } catch (e) {}
  }

  var watchedChats = {};
  function watchChats(userId) {
    var key = userId || "*";
    if (!cloud || watchedChats[key]) return;
    watchedChats[key] = true;
    cloud.watch("chats", userId ? "userId" : null, userId, function (list) {
      // gabungkan: ganti percakapan yang dipantau, pertahankan yang lain
      var rest = userId ? chats().filter(function (m) { return m.userId !== userId; }) : [];
      saveChats(rest.concat(list));
      notify();
    });
  }

  /* ---------------- AKUN ---------------- */

  function users() {
    var list = read(KEY.users, []);
    return Array.isArray(list) ? list : [];
  }

  function saveUsers(list) {
    return write(KEY.users, list);
  }

  /* ---------------- SINKRONISASI ONLINE ---------------- */

  var syncStarted = false;
  var firstProducts = true;

  function notify() {
    refresh();
    // Halaman yang sudah punya pendengar "storage" otomatis menggambar ulang
    try { window.dispatchEvent(new Event("storage")); } catch (e) {}
  }

  /**
   * Mulai sinkronisasi (dipanggil sekali oleh js/auth.js di setiap halaman).
   * Produk: semua orang. Pesanan: admin = semua, pelanggan = miliknya sendiri.
   */
  function startSync(session) {
    if (!cloud) return claimGuestChats(session);
    if (syncStarted) return;
    syncStarted = true;

    cloud.watch("products", null, null, function (list) {
      list.forEach(function (p) { remote.products[p.slug] = JSON.stringify(p); });
      if (!list.length) {
        // Database masih kosong: admin yang membukanya mengisi dengan data produk saat ini
        if (session && session.role === "admin") pushDiff("products", "slug", products());
        return;
      }
      var before = JSON.stringify(read(KEY.products, null));
      write(KEY.products, list);
      var changed = before !== JSON.stringify(list);
      notify();
      // Halaman baca-saja (beranda, produk, detail) dimuat ulang sekali bila isinya berbeda
      if (firstProducts && changed && /(^|\/)(index\.html|produk\.html|detail\.html)?$/.test(location.pathname)) {
        try {
          if (!sessionStorage.getItem("la-synced:" + location.href)) {
            sessionStorage.setItem("la-synced:" + location.href, "1");
            location.reload();
          }
        } catch (e) {}
      }
      firstProducts = false;
    });

    claimGuestChats(session);
    if (session && session.role === "admin") watchChats(null);
    else if (session) watchChats(session.id);
    else {
      var guest = read(KEY.guest, null);
      if (guest) watchChats(guest.id);
    }

    if (!session) return;
    var onOrders = function (list) {
      ordersReady = true;
      remote.orders = {};
      list.forEach(function (o) { remote.orders[o.kode] = JSON.stringify(o); });
      list.sort(function (a, b) { return String(b.tanggal).localeCompare(String(a.tanggal)); });
      write(KEY.orders, list);
      notify();
    };
    if (session.role === "admin") cloud.watch("orders", null, null, onOrders);
    else cloud.watch("orders", "userId", session.id, onOrders);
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
    chats: chats,
    sendChat: sendChat,
    readChat: readChat,
    users: users,
    saveUsers: saveUsers,
    refresh: refresh,
    startSync: startSync,
  };
})();
