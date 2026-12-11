# Lombok Akrilik – Website

Website statis (HTML, CSS, JavaScript) tanpa framework. Cukup buka di browser atau upload ke hosting.

## Menjalankan di VS Code
1. Buka folder ini: **File → Open Folder**.
2. Install ekstensi yang disarankan (VS Code akan menawarkan otomatis): **Live Server** dan **Prettier**.
3. Klik kanan `index.html` → **Open with Live Server**.

## Struktur folder
```
lombok-akrilik/
├── index.html        Beranda
├── produk.html       Semua produk, filter kategori, pencarian
├── detail.html       Detail produk + daftar harga per ukuran + stok
├── pesan.html        Pilih produk, ukuran, jumlah (harga otomatis), catatan, foto/video referensi
├── keranjang.html    Keranjang + checkout (data pemesan & metode pembayaran)
├── pesanan.html      Pesanan Saya: riwayat akun & lacak status
├── login.html        Masuk / daftar (khusus pelanggan)
├── admin-login.html  Masuk khusus admin → hanya menuju admin.html
├── admin.html        Dashboard Admin (hanya setelah login admin)
├── css/
│   ├── style.css     Gaya website pelanggan (warna di :root)
│   └── admin.css     Gaya Dashboard Admin
├── js/
│   ├── config.js     Kontak, pembayaran, akun admin awal  ← edit di sini
│   ├── products.js   Data AWAL kategori, produk, ukuran, harga, stok
│   ├── store.js      Penyimpanan data (produk, pesanan, akun) di browser
│   ├── auth.js       Login, daftar, keluar, ganti password admin
│   ├── inputs.js     Tombol mata password & ikon kolom (otomatis di semua halaman)
│   ├── media.js      Penyimpanan foto/video referensi (IndexedDB)
│   ├── cart.js       Keranjang
│   ├── utils.js, layout.js, payment.js, orders.js, receipt.js
│   ├── home.js, catalog.js, detail.js, pesan.js, keranjang.js, login.js, pesanan.js
│   └── admin.js      Semua logika Dashboard Admin
└── images/           Logo, banner, foto produk
```

## Tampilan HP, tablet, desktop
Semua halaman responsif. Di HP menu atas bisa digeser (tepi kanan memudar) dan tombol WhatsApp jadi ikon bulat; di tablet menu dibungkus agar semua terlihat; di dashboard admin, tabel produk dan pesanan otomatis menjadi kartu saat ruang sempit.

## Alur pelanggan
1. Pilih produk di `pesan.html`, lalu pilih **ukuran** dan **jumlah**: harga satuan dan total tampil otomatis.
2. Isi catatan pemesanan, unggah **foto/video referensi** (maks. 5 file, video maks. 30 MB).
3. **Tambah ke Keranjang** (bisa banyak produk), buka **Keranjang**.
4. **Checkout** (perlu login): isi data, pilih metode pembayaran, dapat kode pesanan.
5. Pantau tahap pesanan dan status pembayaran di **Pesanan Saya**.
6. Pesanan yang belum dibayar dan belum masuk desain bisa dibatalkan sendiri lewat tombol **Batalkan Pesanan** (stok otomatis kembali, admin melihat label "Dibatalkan pelanggan" beserta alasannya). Pesanan yang sudah dibayar/diproses dibatalkan lewat WhatsApp.

## Dashboard Admin (admin.html)
Tampilan admin sengaja berbeda dari website pelanggan: sidebar gelap beraksen indigo (pelanggan: merah-putih).
Masuk lewat `admin-login.html` (halaman khusus admin; akun admin tidak bisa masuk lewat `login.html`).
Username/password diatur di `js/config.js` (`SITE.admin`). Percobaan salah 5x dikunci 1 menit.
Login (admin & pelanggan) punya opsi **Ingat saya**: aktif = tetap masuk 30 hari di browser itu; nonaktif = keluar otomatis saat browser ditutup. Pendaftar baru otomatis diingat.
Username terakhir terisi otomatis, dan browser (Chrome/Edge) menawarkan menyimpan password; bila disetujui, halaman login langsung masuk otomatis tanpa mengetik. Password tidak disimpan oleh situs ini, hanya oleh pengelola password browser. Setelah **Keluar**, masuk otomatis berhenti sampai pengguna memilih akunnya lagi.
- **Ringkasan**: pesanan belum dibayar, dalam proses, pendapatan, stok menipis.
- **Pesanan**: ubah **tahap pesanan** (diterima, menunggu bayar, dibayar, desain, produksi, finishing, siap, selesai, dibatalkan) dan tandai **sudah/belum dibayar** langsung dari tabel. Tombol **Detail** menampilkan catatan pelanggan serta foto/video referensinya, dan form catatan untuk pelanggan. Pesanan dibatalkan otomatis mengembalikan stok; pesanan berstatus Dibatalkan bisa dihapus dari riwayat (tombol Hapus per baris, atau Hapus semua yang dibatalkan).
- **Produk & Stok**: tambah produk (foto, ukuran, harga, stok), ubah stok langsung di tabel, filter cek stok (Tersedia/Menipis/Habis), tombol **Cek** (lihat produk seperti pelanggan), edit, dan **hapus** (satu atau banyak sekaligus). Produk yang dihapus langsung hilang dari website.
- **Pengaturan**: ganti password admin, cadangkan/pulihkan data, reset produk ke data awal.

## Yang paling sering diedit
- **Nomor WA, sosmed, email, maps, pembayaran, akun admin awal** → `js/config.js`
- **Data awal produk/harga/stok** → `js/products.js` (setelah admin mengubah produk, data di browser yang dipakai; gunakan Reset produk bila ingin kembali ke data awal)
- **Warna tema** → `css/style.css`, bagian `:root`
- **Isi header/footer** → `js/layout.js`

## Batasan penting (website statis tanpa server)
- Semua data (produk, stok, pesanan, akun, foto/video referensi) disimpan di **browser** lewat localStorage dan IndexedDB. Dashboard Admin dan pelanggan hanya terhubung bila memakai **browser dan perangkat yang sama**. Pesanan dari HP pelanggan **tidak otomatis muncul** di komputer admin.
- Data hilang bila cache/data situs browser dihapus. Gunakan **Cadangkan data** di Pengaturan secara rutin.
- Login hanya pagar di sisi browser, **bukan keamanan sungguhan**: orang yang paham bisa membaca isi file JS. Jangan memakai password yang sama dengan akun penting.
- Untuk dipakai banyak perangkat (pesanan pelanggan masuk ke dashboard admin dari mana saja), website perlu dihubungkan ke server/database (mis. Firebase atau Supabase). Seluruh akses data sudah dipusatkan di `js/store.js`, `js/auth.js`, dan `js/media.js`, jadi penggantian cukup di tiga file itu.
- Sebagai jalur cadangan, tombol **Kirim Pesanan ke WhatsApp** di Pesanan Saya tetap mengirim rincian pesanan ke WhatsApp toko.
