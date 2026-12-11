/**
 * DATA KATEGORI & PRODUK
 * -----------------------------------------------------------
 * Cara menambah produk:
 * 1. Taruh fotonya di folder images/produk/ (contoh: papan-baru.jpg)
 * 2. Tambah satu blok { ... } di bawah. Nama file foto HARUS
 *    sama dengan "slug" + ".jpg".
 * 3. "category" harus sama persis dengan salah satu isi CATEGORIES.
 * 4. "sizes" = pilihan ukuran + harga satuan (Rp). Total otomatis = harga x jumlah.
 * 5. "stok" = jumlah stok awal.
 *
 * CATATAN: data di file ini hanya DATA AWAL. Setelah admin mengubah produk di
 * Dashboard Admin, perubahan disimpan di browser (js/store.js) dan menggantikan
 * data awal ini. Untuk mengembalikan ke data awal: Dashboard Admin > Pengaturan > Reset.
 */
window.CATEGORIES = [
  "Akrilik & Grafir",
  "Neon Box & Plank",
  "Huruf Timbul",
  "Plakat & Papan Nama",
  "Nomor & Nama Ruangan",
  "Logo & Gantungan Kunci",
  "Decal & Sticker",
  "Variasi Motor & Mobil",
];

window.DEFAULT_PRODUCTS = [
  {
    slug: "huruf-timbul-led",
    name: "Huruf Timbul LED",
    category: "Huruf Timbul",
    description: "Huruf timbul menyala dengan lampu LED, terlihat jelas dari jauh untuk papan nama toko dan kantor.",
    specs: ["Bahan: akrilik + lampu LED", "Warna: bebas pilih", "Ukuran: custom"],
    sizes: [
      { label: "Kecil (tinggi 10 cm)", harga: 25000 },
      { label: "Sedang (tinggi 20 cm)", harga: 45000 },
      { label: "Besar (tinggi 30 cm)", harga: 75000 },
    ],
    stok: 50,
  },
  {
    slug: "huruf-timbul-stainless",
    name: "Huruf Timbul Stainless",
    category: "Huruf Timbul",
    description: "Huruf timbul stainless mengkilap yang tahan lama dan tampil elegan.",
    specs: ["Bahan: stainless", "Finishing: mirror / gold / hitam", "Ukuran: custom"],
    sizes: [
      { label: "Kecil (tinggi 10 cm)", harga: 25000 },
      { label: "Sedang (tinggi 20 cm)", harga: 45000 },
      { label: "Besar (tinggi 30 cm)", harga: 75000 },
    ],
    stok: 50,
  },
  {
    slug: "cutting-akrilik",
    name: "Cutting Akrilik",
    category: "Akrilik & Grafir",
    description: "Potong akrilik dengan laser sesuai desain untuk dekorasi, souvenir, dan display.",
    specs: ["Bahan: akrilik berbagai warna", "Ketebalan: sesuai kebutuhan", "Desain: kirim file atau referensi"],
    sizes: [
      { label: "Kecil (10 x 10 cm)", harga: 30000 },
      { label: "Sedang (20 x 20 cm)", harga: 65000 },
      { label: "Besar (30 x 30 cm)", harga: 120000 },
    ],
    stok: 50,
  },
  {
    slug: "grafir-akrilik",
    name: "Grafir Akrilik (Lampu Tidur)",
    category: "Akrilik & Grafir",
    description: "Grafir gambar dan tulisan pada akrilik, cocok untuk lampu tidur, hadiah, dan dekorasi.",
    specs: ["Bahan: akrilik bening", "Hasil: grafir halus", "Tambahan: base kayu + lampu LED"],
    sizes: [
      { label: "Kecil (10 x 10 cm)", harga: 30000 },
      { label: "Sedang (20 x 20 cm)", harga: 65000 },
      { label: "Besar (30 x 30 cm)", harga: 120000 },
    ],
    stok: 50,
  },
  {
    slug: "neon-box",
    name: "Neon Box",
    category: "Neon Box & Plank",
    description: "Neon box nama toko yang menyala terang, bisa satu atau dua sisi dengan berbagai bentuk.",
    specs: ["Bahan: rangka + akrilik susu", "Lampu: LED", "Bentuk: bulat / kotak / custom"],
    sizes: [
      { label: "Kecil (40 x 20 cm)", harga: 350000 },
      { label: "Sedang (60 x 30 cm)", harga: 550000 },
      { label: "Besar (100 x 50 cm)", harga: 950000 },
    ],
    stok: 50,
  },
  {
    slug: "plakat-penghargaan",
    name: "Plakat Penghargaan",
    category: "Plakat & Papan Nama",
    description: "Plakat penghargaan untuk instansi, sekolah, dan perusahaan dengan tulisan serta logo custom.",
    specs: ["Bahan: akrilik + box beludru", "Cetak: full color", "Ukuran: pilihan"],
    sizes: [
      { label: "Kecil (15 x 10 cm)", harga: 85000 },
      { label: "Sedang (25 x 20 cm)", harga: 150000 },
      { label: "Besar (30 x 40 cm)", harga: 275000 },
    ],
    stok: 50,
  },
  {
    slug: "papan-nama",
    name: "Papan Nama Meja Akrilik",
    category: "Plakat & Papan Nama",
    description: "Papan nama meja dan tempat brosur akrilik bening, rapi untuk meja resepsionis dan kasir.",
    specs: ["Bahan: akrilik bening", "Model: L / tent card", "Ukuran: custom"],
    sizes: [
      { label: "Kecil (15 x 10 cm)", harga: 85000 },
      { label: "Sedang (25 x 20 cm)", harga: 150000 },
      { label: "Besar (30 x 40 cm)", harga: 275000 },
    ],
    stok: 50,
  },
  {
    slug: "nomor-rumah",
    name: "Nomor Rumah",
    category: "Nomor & Nama Ruangan",
    description: "Nomor rumah akrilik modern, bisa dibuat menyala dengan lampu LED di belakangnya.",
    specs: ["Bahan: akrilik hitam", "Opsi: backlight LED", "Ukuran: custom"],
    sizes: [
      { label: "Kecil (15 x 5 cm)", harga: 35000 },
      { label: "Sedang (20 x 10 cm)", harga: 60000 },
      { label: "Besar (30 x 15 cm)", harga: 95000 },
    ],
    stok: 50,
  },
  {
    slug: "nama-ruangan",
    name: "Nama Ruangan",
    category: "Nomor & Nama Ruangan",
    description: "Sign nama ruangan lengkap dengan logo perusahaan untuk kantor, sekolah, dan klinik.",
    specs: ["Bahan: akrilik putih + cetak", "Ukuran: custom", "Pemasangan: tempel / gantung"],
    sizes: [
      { label: "Kecil (15 x 5 cm)", harga: 35000 },
      { label: "Sedang (20 x 10 cm)", harga: 60000 },
      { label: "Besar (30 x 15 cm)", harga: 95000 },
    ],
    stok: 50,
  },
  {
    slug: "gantungan-kunci",
    name: "Gantungan Kunci",
    category: "Logo & Gantungan Kunci",
    description: "Gantungan kunci akrilik dengan desain atau logo sesuai pesanan, cocok untuk souvenir.",
    specs: ["Bahan: akrilik", "Bentuk: bulat / kotak / custom", "Cetak: full color"],
    sizes: [
      { label: "Kecil (5 cm)", harga: 12000 },
      { label: "Sedang (10 cm)", harga: 35000 },
      { label: "Besar (30 cm)", harga: 150000 },
    ],
    stok: 50,
  },
  {
    slug: "logo-akrilik",
    name: "Logo Akrilik",
    category: "Logo & Gantungan Kunci",
    description: "Logo usaha dari akrilik hitam dan gold mirror untuk dinding, resepsionis, dan display.",
    specs: ["Bahan: akrilik hitam + gold mirror", "Ukuran: custom", "Desain: sesuai logo"],
    sizes: [
      { label: "Kecil (5 cm)", harga: 12000 },
      { label: "Sedang (10 cm)", harga: 35000 },
      { label: "Besar (30 cm)", harga: 150000 },
    ],
    stok: 50,
  },
  {
    slug: "decal-motor",
    name: "Decal Motor",
    category: "Decal & Sticker",
    description: "Emblem dan decal motor timbul dengan finishing chrome atau warna, sesuai desain.",
    specs: ["Bahan: akrilik / vinyl", "Warna: gold / chrome / custom", "Desain: custom"],
    sizes: [
      { label: "Kecil (10 x 10 cm)", harga: 15000 },
      { label: "Sedang (20 x 20 cm)", harga: 35000 },
      { label: "Besar (40 x 40 cm)", harga: 85000 },
    ],
    stok: 50,
  },
  {
    slug: "sticker-logo",
    name: "Sticker Logo",
    category: "Decal & Sticker",
    description: "Sticker dan sign logo untuk usaha, parkiran, kaca toko, dan kendaraan.",
    specs: ["Bahan: vinyl / akrilik", "Proses: print / cutting", "Ukuran: custom"],
    sizes: [
      { label: "Kecil (10 x 10 cm)", harga: 15000 },
      { label: "Sedang (20 x 20 cm)", harga: 35000 },
      { label: "Besar (40 x 40 cm)", harga: 85000 },
    ],
    stok: 50,
  },
  {
    slug: "variasi-motor",
    name: "Variasi Motor",
    category: "Variasi Motor & Mobil",
    description: "Variasi motor, plat nomor custom, dan cutting sticker agar tampilan lebih personal.",
    specs: ["Bahan: akrilik / vinyl", "Proses: cutting / print", "Desain: custom"],
    sizes: [
      { label: "Kecil (15 cm)", harga: 30000 },
      { label: "Sedang (30 cm)", harga: 70000 },
      { label: "Besar (50 cm)", harga: 140000 },
    ],
    stok: 50,
  },
  {
    slug: "variasi-mobil",
    name: "Variasi Mobil",
    category: "Variasi Motor & Mobil",
    description: "Variasi mobil dan plat nomor custom dengan huruf timbul, dari tulisan kecil sampai logo.",
    specs: ["Bahan: akrilik / vinyl", "Proses: cutting / print", "Desain: custom"],
    sizes: [
      { label: "Kecil (15 cm)", harga: 30000 },
      { label: "Sedang (30 cm)", harga: 70000 },
      { label: "Besar (50 cm)", harga: 140000 },
    ],
    stok: 50,
  },
];
