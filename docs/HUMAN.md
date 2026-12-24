# Yang harus kamu lakukan

Belum ada yang di-push. Semua ada di cabang lokal `final/checked-batches`. Waktu di bawah hanya perkiraan. Ikuti urutannya.

## 1. Setujui lisensi (1 menit)
Bagianmu sekarang berlisensi **MIT**, sama seperti library-nya. `package.json` lama menulis ISC. Kalau setuju, lanjut. Kalau tidak, ubah `LICENSE`, `README.md` dan `package.json`, lalu commit.

## 2. Ganti setelan Pages, sebelum merge (2 menit)
Situs https://muhammadghiffari.github.io/GhiffQR/ sedang hidup dan menampilkan isi `main` apa adanya. Halaman baru harus di-build dulu. Kalau merge dilakukan dengan setelan lama, pengunjung melihat halaman yang tidak bekerja.

1. Buka repo di GitHub.
2. **Settings**, lalu **Pages**.
3. Di "Build and deployment", pilih **Source: GitHub Actions**.

Halaman lama tetap online sampai halaman baru terbit untuk pertama kali.

## 3. Lihat halamannya di komputer (5 menit)
Perlu Node.js 22.12 atau lebih baru.

```powershell
Set-Location C:\Users\Lenovo\Downloads\claude-code-pack\claude-code-pack\kerja\GhiffQR
npm ci
npm run dev
```

Buka alamat yang muncul di terminal. Cek: apakah tampilannya sudah seperti halaman lama, dan apakah latar 3D bergerak lancar. Berhenti dengan Ctrl+C.

Latar 3D tidak muncul kalau animasi Windows dimatikan, atau kalau tidak ada kartu grafis untuk WebGL. Itu bukan kesalahan.

## 4. Push dan merge (10 menit)
Alamat push di salinan ini sengaja dimatikan. Nyalakan lagi, lalu push:

```powershell
git remote set-url --push origin https://github.com/muhammadghiffari/GhiffQR
git push -u origin final/checked-batches
```

1. Di GitHub, buka pull request. Periksa dulu: **base repository** harus `muhammadghiffari/GhiffQR` dan **base** harus `main`. Repo ini berawal dari salinan milik Project Nayuki, jadi GitHub bisa saja memilih repo mereka.
2. Tunggu pemeriksaan "Test and publish" hijau. Langkah-langkahnya sudah lulus di Linux di komputer ini, tetapi belum pernah jalan di GitHub, jadi masih bisa gagal. Kalau gagal, jangan merge.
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

Kalau sempat (tidak wajib): buka situs di HP, dan di Firefox atau Safari. Semuanya belum pernah dicoba. Firefox tidak terpasang di komputer ini, dan kamu tidak mengizinkan pemasangan program lain.

## 6. Dua pilihan (tidak wajib)
Halaman tetap bekerja kalau kamu tidak memilih apa-apa.

- **Tombol jeda untuk latar 3D.** Aturan aksesibilitas (WCAG 2.2.2) meminta cara untuk menghentikan gerakan yang jalan sendiri lebih dari 5 detik. Sekarang latar hanya berhenti kalau animasi dimatikan di setelan komputer. Mau ada tombolnya? Bilang saja.
- **File `docs/.semalam-selesai`.** Isinya hanya tanda "selesai" untuk skrip `semalam.sh`, yang ada di luar repo ini. Kalau skrip itu tidak kamu pakai lagi, file ini boleh dihapus.
