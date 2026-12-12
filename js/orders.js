/**
 * DATA PESANAN (sisi pelanggan)
 * Pesanan disimpan lewat js/store.js. Status tahap & pembayaran
 * diubah oleh admin di Dashboard Admin (admin.html).
 */
(function () {
  "use strict";

  var App = window.App;
  var Store = window.Store;

  /** Tahap pesanan, urut dari awal sampai akhir */
  var STEPS = [
    { key: "diterima", label: "Pesanan Diterima", desc: "Pesanan kamu sudah tercatat." },
    { key: "menunggu_bayar", label: "Menunggu Pembayaran", desc: "Silakan lakukan pembayaran lalu kirim bukti via WhatsApp." },
    { key: "dibayar", label: "Pembayaran Dikonfirmasi", desc: "Pembayaran sudah kami terima." },
    { key: "desain", label: "Desain & Persetujuan", desc: "Desain disiapkan dan dikonfirmasi bersama kamu." },
    { key: "produksi", label: "Dalam Produksi", desc: "Pesanan sedang dikerjakan di workshop." },
    { key: "finishing", label: "Finishing & Pengecekan", desc: "Perapian akhir dan pengecekan kualitas." },
    { key: "siap", label: "Siap Diambil / Dikirim", desc: "Pesanan siap diambil di toko atau dikirim." },
    { key: "selesai", label: "Selesai", desc: "Pesanan sudah diterima customer. Terima kasih!" },
  ];

  function stepIndex(key) {
    for (var i = 0; i < STEPS.length; i++) if (STEPS[i].key === key) return i;
    return -1;
  }

  function newCode() {
    var d = new Date();
    var yy = String(d.getFullYear()).slice(-2);
    var mm = String(d.getMonth() + 1).padStart(2, "0");
    var dd = String(d.getDate()).padStart(2, "0");
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var code;
    do {
      var rnd = "";
      for (var i = 0; i < 4; i++) rnd += chars.charAt(Math.floor(Math.random() * chars.length));
      code = "LA-" + yy + mm + dd + "-" + rnd;
    } while (Store.findOrder(code));
    return code;
  }

  function normalize(code) {
    return String(code || "").trim().toUpperCase().replace(/\s+/g, "");
  }

  function resolve(code) {
    return Store.findOrder(normalize(code));
  }

  function add(order) {
    return Store.addOrder(order);
  }

  /** Pesanan milik akun yang sedang login */
  function mine() {
    var s = window.Auth && window.Auth.current();
    if (!s) return [];
    return Store.orders().filter(function (o) { return o.userId === s.id; });
  }

  /** Berat (gram) & ongkir dari daftar item. kirim=false -> ongkir 0 (ambil di toko) */
  function shipping(items, kirim) {
    var cfg = window.SITE.ongkir || {};
    var gram = 0;
    (items || []).forEach(function (i) {
      var p = Store.getProduct(i.slug);
      var w = Number(p && p.berat) > 0 ? Number(p.berat) : cfg.beratDefaultGram || 500;
      gram += w * (i.jumlah || 1);
    });
    var kg = Math.max(1, Math.ceil(gram / 1000));
    return { gram: gram, kg: kg, ongkir: kirim ? Math.max(cfg.minimal || 0, kg * (cfg.tarifPerKg || 0)) : 0 };
  }

  function isCod(metode) {
    return String(metode || "").indexOf("COD") === 0;
  }

  /** Ringkasan produk satu baris: "Neon Box (Sedang) x2, Cutting Akrilik x1" */
  function summary(o) {
    return (o.items || []).map(function (i) { return i.nama + " × " + i.jumlah; }).join(", ");
  }

  /** Pesan WhatsApp berisi detail pesanan */
  function orderMessage(o) {
    var lines = ["Halo Lombok Akrilik, saya ingin memesan:", "Kode Pesanan: " + o.kode, ""];
    (o.items || []).forEach(function (i, n) {
      lines.push((n + 1) + ". " + i.nama + " | " + i.ukuran + " | " + i.jumlah + " pcs | " + App.rupiah(i.harga * i.jumlah));
      if (i.catatan) lines.push("   Catatan: " + i.catatan);
      if (i.media && i.media.length) lines.push("   Foto/video referensi: " + i.media.length + " file (akan saya kirim di chat ini)");
    });
    if (o.ongkir) lines.push("", "Ongkir (" + (o.beratGram / 1000).toFixed(1) + " kg): " + App.rupiah(o.ongkir));
    lines.push(o.ongkir ? "" : "", "Total: " + App.rupiah(o.total) + (isCod(o.metode) ? " (bayar di tempat saat barang diterima)" : ""));
    lines.push("Pengambilan: " + (o.pengambilan || "-"));
    lines.push("Metode pembayaran: " + (o.metode || "-"));
    lines.push("Nama: " + o.nama);
    lines.push("", "Terima kasih.");
    return lines.join("\n");
  }

  App.STEPS = STEPS;
  App.stepIndex = stepIndex;
  App.orders = { newCode: newCode, normalize: normalize, resolve: resolve, add: add, mine: mine, summary: summary, message: orderMessage, shipping: shipping, isCod: isCod };
})();
