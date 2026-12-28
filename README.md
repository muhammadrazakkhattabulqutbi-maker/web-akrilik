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
├── pesan.html        Pilih produk (kartu), jumlah per ukuran, catatan, foto/video referensi
├── chat.html         Chat pelanggan dengan admin
├── keranjang.html    Keranjang + checkout (data pemesan & metode pembayaran)
├── pesanan.html      Pesanan Saya: riwayat akun & lacak status
├── login.html        Masuk / daftar (khusus pelanggan)
├── admin-login.html  Masuk khusus admin → hanya menuju admin.html
├── admin.html        Dashboard Admin (hanya setelah login admin)
├── firestore.rules   Aturan database (tempel di Firebase Console)
├── css/
│   ├── style.css     Gaya website pelanggan (warna di :root)
│   └── admin.css     Gaya Dashboard Admin
├── js/
│   ├── config.js     Kontak, pembayaran, ongkir/COD, akun admin awal  ← edit di sini
│   ├── firebase-config.js  Isi config Firebase untuk sinkronisasi online
│   ├── cloud.js      Koneksi Firestore (aktif bila firebase-config.js diisi)
│   ├── products.js   Data AWAL kategori, produk, ukuran, harga, stok
│   ├── store.js      Penyimpanan data (produk, pesanan, akun) di browser
│   ├── auth.js       Login, daftar, keluar, ganti password admin
│   ├── media.js      Penyimpanan foto/video referensi (IndexedDB)
│   ├── cart.js       Keranjang & checkout langsung
│   ├── chat-ui.js, chat.js  Chat (pelanggan & admin)
│   ├── utils.js, layout.js, payment.js, orders.js, receipt.js
│   ├── home.js, catalog.js, detail.js, pesan.js, keranjang.js, login.js, pesanan.js
│   └── admin.js      Semua logika Dashboard Admin
└── images/           Logo, banner, foto produk
```

## Alur pelanggan
1. Klik **Pesan** pada produk (atau pilih kartu produk di `pesan.html`).
2. Isi jumlah pada satu atau beberapa **ukuran** sekaligus.
3. Isi catatan dan unggah **foto/video referensi** (maks. 5 file).
4. **Checkout Langsung** (keranjang tidak berubah) atau **Tambah ke Keranjang**.
5. Pilih **Ambil di toko** / **Kirim ke alamat** (+ jasa pengiriman), lalu metode pembayaran. Perlu login.
6. Di **Pesanan Saya**, ketik kode pesanan: hasil muncul otomatis.
7. Bertanya atau kirim bukti bayar lewat **Chat Admin** (`chat.html`); admin membalas di tab **Chat**.

## Dashboard Admin (admin.html)
Tampilan admin sengaja berbeda dari website pelanggan: sidebar gelap beraksen indigo (pelanggan: merah-putih).
Masuk lewat `admin-login.html` (halaman khusus admin; akun admin tidak bisa masuk lewat `login.html`).
Username/password diatur di `js/config.js` (`SITE.admin`). Percobaan salah 5x dikunci 1 menit.
Login (admin & pelanggan) punya opsi **Ingat saya**: aktif = tetap masuk 30 hari di browser itu; nonaktif = keluar otomatis saat browser ditutup. Pendaftar baru otomatis diingat.
Username terakhir terisi otomatis, dan browser (Chrome/Edge) menawarkan menyimpan password; bila disetujui, halaman login langsung masuk otomatis tanpa mengetik. Password tidak disimpan oleh situs ini, hanya oleh pengelola password browser. Setelah **Keluar**, masuk otomatis berhenti sampai pengguna memilih akunnya lagi.
- **Ringkasan**: pesanan belum dibayar, dalam proses, pendapatan, stok menipis.
- **Pesanan**: ubah **tahap pesanan** (diterima, menunggu bayar, dibayar, desain, produksi, finishing, siap, selesai, dibatalkan) dan tandai **sudah/belum dibayar** langsung dari tabel. Tombol **Detail** menampilkan catatan pelanggan serta foto/video referensinya, dan form catatan untuk pelanggan. Pesanan dibatalkan otomatis mengembalikan stok; pesanan berstatus Dibatalkan bisa dihapus dari riwayat (tombol Hapus per baris, atau Hapus semua yang dibatalkan).
- **Produk & Stok**: tambah produk (foto, ukuran, harga, stok), ubah stok langsung di tabel, filter cek stok (Tersedia/Menipis/Habis), tombol **Cek** (lihat produk seperti pelanggan), edit, dan **hapus** (satu atau banyak sekaligus). Produk yang dihapus langsung hilang dari website.
- **Chat**: balas pertanyaan pelanggan (teks dan foto).
- **Edit massal**: centang dua produk atau lebih di Produk & Stok, lalu **Edit yang dipilih**.
- **Pengaturan**: ganti password admin, cadangkan/pulihkan data, reset produk ke data awal.

## Yang paling sering diedit
- **Kurir & tarif, nomor telepon, sosmed, email, maps, pembayaran, akun admin awal** → `js/config.js`
- **Data awal produk/harga/stok** → `js/products.js` (setelah admin mengubah produk, data di browser yang dipakai; gunakan Reset produk bila ingin kembali ke data awal)
- **Warna tema** → `css/style.css`, bagian `:root`
- **Isi header/footer** → `js/layout.js`

## COD & ongkir berdasarkan berat
- Pelanggan memilih **Kirim ke alamat**, lalu metode **COD (Bayar di Tempat)** muncul di daftar pembayaran (tidak muncul untuk Ambil di toko).
- **Ongkir = jumlah kg (dibulatkan ke atas) x tarif per kg, minimal tarif minimum.** Default: Rp10.000/kg, minimal Rp10.000. Ubah di `js/config.js` bagian `ongkir`.
- **Berat per pcs (gram)** diisi admin di form Tambah/Edit Produk. Bila kosong dipakai `beratDefaultGram` (500 g). Berat total = berat produk x jumlah, semua item dijumlah.
- Total bayar = subtotal produk + ongkir. Di keranjang rinciannya tampil langsung; di Pesanan Saya, Dashboard Admin, dan pesan WhatsApp ikut tercantum.
- Pesanan COD langsung berstatus **Pesanan Diterima**. Setelah barang sampai dan uang diterima, admin menandai **Lunas** di dashboard.

## Aktifkan sinkronisasi online (pesanan HP pelanggan -> dashboard admin HP lain)
Tanpa langkah ini website berjalan dalam mode lokal. Dengan Firebase (gratis untuk skala toko):
1. Buka https://console.firebase.google.com, **Add project** (nama bebas).
2. Menu **Build > Firestore Database > Create database** (pilih lokasi asia-southeast2/Jakarta, mode production).
3. Tab **Rules**, tempel isi file `firestore.rules` dari folder ini, klik **Publish**.
4. **Project settings (ikon roda gigi) > General > Your apps > ikon Web (</>)**, daftarkan app, salin `firebaseConfig`.
5. Tempel nilainya ke `js/firebase-config.js` (apiKey, authDomain, projectId, appId).
6. Upload seluruh folder ke hosting (Netlify, Vercel, Firebase Hosting, GitHub Pages, dll). Alamat https dari hosting dipakai di semua HP.
7. Buka `admin-login.html`, masuk sebagai admin **sekali**: produk awal otomatis dikirim ke database.

Setelah aktif: produk, stok, akun pelanggan, dan pesanan tersimpan online. Pesanan baru muncul di dashboard admin di HP mana pun beberapa detik setelah checkout. Perubahan tahap/pembayaran dari admin muncul di Pesanan Saya milik pelanggan.

Hal yang berubah di mode online:
- Foto referensi disimpan online (otomatis dikecilkan). **Video tidak bisa diunggah**; pelanggan diminta mengirim lewat Chat (foto).
- Pelanggan hanya melihat pesanannya sendiri; admin melihat semua. Akun pelanggan bisa dipakai masuk dari HP mana pun.
- Password admin tetap dari `js/config.js`. Fitur ganti password di Pengaturan hanya berlaku di perangkat itu.

## Batasan penting
- Login admin dan pelanggan adalah pagar di sisi browser, **bukan keamanan sungguhan**. Aturan di `firestore.rules` sengaja longgar karena tanpa Firebase Authentication database tidak bisa membedakan admin dan pelanggan. Artinya orang yang paham teknis bisa membaca/mengubah data pesanan lewat konfigurasi publik. Jangan menyimpan data sensitif, dan pakai password admin yang unik. Untuk keamanan penuh, langkah berikutnya adalah Firebase Authentication + aturan per peran.
- Mode lokal (tanpa Firebase): semua data di browser perangkat itu saja, hilang bila cache dihapus. Gunakan **Cadangkan data** di Pengaturan.
- **Chat antar perangkat hanya jalan bila Firebase aktif.** Tempel ulang `firestore.rules` (ada koleksi baru `chats`). Dengan aturan longgar ini, isi chat juga bisa dibaca orang yang paham teknis.
