# Yang harus kamu lakukan

Belum ada yang di-push. Semua ada di cabang lokal `final/checked-batches`. Waktu di bawah hanya perkiraan. Ikuti urutannya.

## 1. Setujui lisensi (1 menit)
Bagianmu sekarang berlisensi **MIT**, sama seperti library-nya. `package.json` lama menulis ISC. Kalau setuju, lanjut. Kalau tidak, ubah `LICENSE`, `README.md` dan `package.json`, lalu commit.

## 2. Ganti setelan Pages, sebelum merge (2 menit)
Situs https://muhammadghiffari.github.io/GhiffQR/ sedang hidup dan menampilkan isi `main` apa adanya. Halaman baru harus di-build dulu. Kalau merge dilakukan dengan setelan lama, pengunjung melihat halaman yang tidak bekerja.

1. Buka repo di GitHub.
2. **Settings**, lalu **Pages**.
3. Di "Build and deployment", pilih **Source: GitHub Actions**.

## 3. Lihat halamannya di komputer (5 menit)
Perlu Node.js 22.12 atau lebih baru.

```powershell
Set-Location C:\Users\Lenovo\Downloads\claude-code-pack\claude-code-pack\kerja\GhiffQR
npm ci
npm run dev
```

Buka alamat yang muncul di terminal. Cek: apakah tampilannya sudah seperti halaman lama, dan apakah latar 3D bergerak lancar. Berhenti dengan Ctrl+C.

## 4. Push dan merge (10 menit)
Alamat push di salinan ini sengaja dimatikan. Nyalakan lagi, lalu push:

```powershell
git remote set-url --push origin https://github.com/muhammadghiffari/GhiffQR
git push -u origin final/checked-batches
```

1. Di GitHub, buka pull request ke `main`.
2. Tunggu pemeriksaan "Test and publish" hijau. Pemeriksaan ini belum pernah jalan di GitHub, jadi bisa saja gagal. Kalau gagal, jangan merge.
3. Merge. Halaman terbit sendiri.
4. Buka situsnya dan pastikan sebuah kode muncul.

## 5. Coba dengan HP sungguhan (15 menit)
Pemeriksaan di halaman dilakukan oleh program, bukan kamera. Buat tiga kode di situs, cetak seukuran yang akan kamu pakai, lalu pindai:

| Kode | Cetak di | Harapan |
|---|---|---|
| biasa | kertas putih | terbaca |
| transparan ("Transparent background" dicentang), warna kode hitam | kertas putih | terbaca |
| transparan yang sama | kertas berwarna gelap | **tidak** terbaca |

Yang ketiga memang seharusnya gagal. Itu alasan halaman memberi peringatan.

Kalau sempat: buka situs di HP, dan di Firefox atau Safari. Semuanya belum pernah dicoba.
