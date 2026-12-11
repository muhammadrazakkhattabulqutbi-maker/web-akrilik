/**
 * KERANJANG
 * Isi keranjang disimpan di browser. Setiap item membawa ukuran, jumlah,
 * catatan, dan daftar foto/video referensi (lihat js/media.js).
 */
(function () {
  "use strict";

  var Store = window.Store;
  var KEY = Store.KEY.cart;

  function items() {
    var list = Store.read(KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function save(list) {
    var ok = Store.write(KEY, list);
    window.dispatchEvent(new Event("cart:change"));
    return ok;
  }

  function count() {
    return items().reduce(function (n, i) { return n + i.jumlah; }, 0);
  }

  function total() {
    return items().reduce(function (sum, i) { return sum + i.harga * i.jumlah; }, 0);
  }

  /** item: { slug, nama, ukuran, harga, jumlah, catatan, media[] } */
  function add(item) {
    var list = items();
    item.id = Store.uid("c");
    list.push(item);
    return save(list);
  }

  function setQty(id, qty) {
    var list = items();
    list.forEach(function (i) {
      if (i.id === id) i.jumlah = Math.max(1, qty);
    });
    return save(list);
  }

  function remove(id) {
    var list = items();
    var gone = list.filter(function (i) { return i.id === id; })[0];
    if (gone && window.Media) window.Media.removeMany(gone.media);
    return save(list.filter(function (i) { return i.id !== id; }));
  }

  /** Kosongkan keranjang. keepMedia = true bila file sudah pindah ke pesanan */
  function clear(keepMedia) {
    if (!keepMedia && window.Media) items().forEach(function (i) { window.Media.removeMany(i.media); });
    return save([]);
  }

  window.Cart = { items: items, count: count, total: total, add: add, setQty: setQty, remove: remove, clear: clear };
})();
