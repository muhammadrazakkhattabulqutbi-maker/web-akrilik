/**
 * PENGATURAN UMUM WEBSITE
 * -----------------------------------------------------------
 * Ubah data kontak di sini saja. Perubahan otomatis berlaku
 * di semua halaman (header, footer, tombol WhatsApp, dll).
 */
window.SITE = {
  nama: "Lombok Akrilik",

  // Nomor WhatsApp format internasional tanpa tanda + atau 0 di depan
  wa: "6285808517183",
  telpTampil: "0858-0851-7183",

  maps: "https://maps.app.goo.gl/93hjT35nRuSrq7GY7",
  facebook: "https://www.facebook.com/share/1DXmdBhSt3/",
  tiktok: "https://www.tiktok.com/@lombok.akrilik",
  instagram: "https://www.instagram.com/lombok.akrilik",

  // Cek lagi penulisan email ini (sebelumnya tertulis "gmial.com")
  email: "lombokakrilik@gmail.com",

  // Teks bar merah paling atas
  topbar: "Gratis konsultasi custom · Produksi sesuai kebutuhan · Tanya admin langsung lewat Chat",

  /**
   * AKUN ADMIN (login lewat halaman khusus admin-login.html, bukan login.html)
   * Akun ini hanya membuka Dashboard Admin (admin.html).
   * Ubah nilai di sini untuk mengganti username/password.
   */
  admin: { username: "Razak", password: "razak663377" },

  /**
   * ONGKIR & COD (Bayar di Tempat)
   * Ongkir dihitung dari BERAT total pesanan, dibulatkan ke atas per kg:
   *   ongkir = jumlah kg x tarifPerKg, minimal "minimal".
   * Berat tiap produk (gram per pcs) diisi admin di form produk; bila kosong
   * dipakai beratDefaultGram. COD hanya untuk pengiriman ke alamat.
   * Ambil di toko: tanpa ongkir.
   */
  ongkir: {
    tarifPerKg: 10000,
    minimal: 10000,
    beratDefaultGram: 500,
    cod: true,
    // Jasa pengiriman yang bisa dipilih pelanggan. Ubah tarifPerKg sesuai tarif asli tiap kurir.
    kurir: [
      { nama: "J&T Express", tarifPerKg: 10000 },
      { nama: "SPX Express", tarifPerKg: 10000 },
      { nama: "JNE", tarifPerKg: 10000 },
      { nama: "SiCepat", tarifPerKg: 10000 },
    ],
    catatanCod: "Bayar tunai ke kurir saat barang diterima. Pastikan ada yang menerima dan menyiapkan uang pas.",
  },

  /**
   * METODE PEMBAYARAN (tampil di halaman Pembayaran, form pesan, dan footer)
   * Isi "atasNama" dengan nama pemilik rekening / e-wallet (kosong = tidak ditampilkan).
   */
  pembayaran: {
    atasNama: "",
    ewallet: { nomor: "085808517183", daftar: ["SeaBank", "DANA", "GoPay"] },
    bank: [
      { nama: "Bank Mandiri", rekening: "1610017177234" },
      { nama: "Bank BNI", rekening: "1978930968" },
    ],
  },
};
