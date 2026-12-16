# Kala Rimba Outdoor — Website Penyewaan Alat Camping Profesional

Single-Page Application (SPA) penyewaan alat camping profesional yang dibangun dengan **HTML5**, **Tailwind CSS (CDN)**, **Vanilla JavaScript murni**, serta database real-time **Firebase Firestore** dan **Firebase Google Authentication** untuk Dashboard Admin.

## Struktur Modul JavaScript

- `src/js/firebase.js` — Inisialisasi Firebase SDK (`firebase/app`, `firebase/firestore`, `firebase/auth`, `firebase/analytics`), uji koneksi awal, dan penanganan error standar Firestore.
- `src/js/logic.js` — Fungsi murni perhitungan tarif sewa, format Rupiah, validasi checkout, filter katalog, normalisasi tautan media sosial opsional, dan pembuatan pesan WhatsApp terstruktur.
- `src/js/dataManager.js` — Pengelola sinkronisasi real-time `onSnapshot` Firestore (`settings/main`, `products`, `terms`), CRUD produk & syarat ketentuan, unggah gambar terkompresi via `FileReader API`, backup/restore JSON, serta penyimpanan lokal untuk keranjang dan preferensi tema pengunjung.
- `src/js/uiController.js` — Pengelola render halaman utama (Header dinamis, tombol Mode Terang/Gelap, Hero Banner, Katalog & Filter, Syarat & Ketentuan, Kontak Basecamp, Medsos opsional, Footer, dan Toast).
- `src/js/cartController.js` — Pengelola modal keranjang belanja, durasi hari sewa, dan pengiriman pesanan ke `https://wa.me/...`.
- `src/js/adminController.js` — Pengelola pemicu tersembunyi, autentikasi Google Sign-In Admin, dan Dashboard CMS 5 tab (Beranda & Branding, Katalog Alat, Syarat & Ketentuan, Kontak & Medsos, Reset & Export).
- `src/js/main.js` — Titik masuk aplikasi yang mengikat seluruh controller.

## Cara Menjalankan di Lingkungan Lokal

1. Pastikan Node.js (v20.19+ / v22+) sudah terpasang.
2. Instal dependensi proyek:
   ```bash
   npm install --legacy-peer-deps
   ```
3. Jalankan server pengembangan lokal di `http://localhost:3000`:
   ```bash
   npm run dev
   ```
4. Untuk membangun versi produksi (`dist/`):
   ```bash
   npm run build
   ```
5. Untuk menjalankan unit test logika bisnis:
   ```bash
   npx --yes tsx --test src/js/logic.test.js
   ```

## Deploy ke GitHub Pages & Vercel

- **GitHub Pages**: Aktifkan **Settings → Pages → Source: GitHub Actions**. Workflow `.github/workflows/deploy.yml` akan otomatis membangun `dist/` dan menerbitkan aplikasi dengan path relatif (`base: './'`).
- **Vercel**: Konfigurasi `vercel.json` sudah disiapkan agar otomatis menjalankan `npm run build` dan menyajikan folder `dist/`.
- **Catatan Domain Auth**: Tambahkan domain produksi Anda (mis. `dexxtrade.github.io` atau domain Vercel) pada menu **Firebase Console → Authentication → Settings → Authorized domains** agar tombol **Masuk dengan Google** di Admin Dashboard berfungsi pada domain publik.

## Akses Dashboard Admin (Tersembunyi)

- Tekan kombinasi tombol **`Ctrl + Shift + A`** (`Cmd + Shift + A` di macOS), **atau**
- Klik teks hak cipta (**Copyright**) di bagian paling bawah Footer sebanyak **5 kali**.
- Masuk menggunakan akun Google Admin yang terdaftar (`fahrikil.123@gmail.com` atau UID di koleksi `admins`).
