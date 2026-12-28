/**
 * KERANJANG & CHECKOUT LANGSUNG
 * Cart        = keranjang biasa
 * Cart.direct = daftar sementara untuk "Checkout Langsung" (keranjang tidak ikut berubah)
 * Setiap item membawa ukuran, jumlah, catatan, dan daftar foto/video referensi.
 */
(function () {
  "use strict";

  var Store = window.Store;
  var DIRECT_KEY = "la-buynow";

  function readList(key) {
    var list = Store.read(key, []);
    return Array.isArray(list) ? list : [];
  }

  /** Hapus file yang tidak dipakai item mana pun (beberapa ukuran bisa berbagi foto yang sama) */
  function removeUnused(media) {
    if (!window.Media) return;
    var used = {};
    readList(Store.KEY.cart).concat(readList(DIRECT_KEY)).forEach(function (i) {
      (i.media || []).forEach(function (m) { used[m.id] = true; });
    });
    window.Media.removeMany((media || []).filter(function (m) { return !used[m.id]; }));
  }

  function allMedia(list) {
    return list.reduce(function (all, i) { return all.concat(i.media || []); }, []);
  }

  function create(key) {
    function items() { return readList(key); }

    function save(list) {
      var ok = Store.write(key, list);
      window.dispatchEvent(new Event("cart:change"));
      return ok;
    }

    function withId(item) {
      item.id = Store.uid("c");
      return item;
    }

    return {
      items: items,
      count: function () { return items().reduce(function (n, i) { return n + i.jumlah; }, 0); },
      total: function () { return items().reduce(function (sum, i) { return sum + i.harga * i.jumlah; }, 0); },
      /** Tambah beberapa item sekaligus (mis. beberapa ukuran dari satu produk) */
      addMany: function (newItems) { return save(items().concat(newItems.map(withId))); },
      /** Ganti seluruh isi (dipakai checkout langsung) */
      replace: function (newItems) {
        var old = allMedia(items());
        var ok = save(newItems.map(withId));
        removeUnused(old);
        return ok;
      },
      setQty: function (id, qty) {
        var list = items();
        list.forEach(function (i) { if (i.id === id) i.jumlah = Math.max(1, qty); });
        return save(list);
      },
      remove: function (id) {
        var gone = items().filter(function (i) { return i.id === id; })[0];
        var ok = save(items().filter(function (i) { return i.id !== id; }));
        if (gone) removeUnused(gone.media);
        return ok;
      },
      /** Kosongkan. keepMedia = true bila file sudah pindah ke pesanan */
      clear: function (keepMedia) {
        var old = allMedia(items());
        var ok = save([]);
        if (!keepMedia) removeUnused(old);
        return ok;
      },
    };
  }

  window.Cart = create(Store.KEY.cart);
  window.Cart.direct = create(DIRECT_KEY);
})();
