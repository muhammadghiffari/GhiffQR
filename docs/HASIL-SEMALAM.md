# Hasil kerja: GhiffQR

Cabang lokal `final/checked-batches`. Di-push 25 Desember 2026; belum ada pull request.

## Yang sudah jalan, dengan bukti

- Halaman membuat sampai 500 kode QR dari satu tabel `name,text`, dalam bentuk PNG atau SVG, lalu memberi satu file ZIP.
- Setiap gambar dibaca ulang dulu. Yang gagal ditulis dengan alasannya dan tidak masuk ZIP.
- Teks tidak bisa keluar dari browser. Koneksi dari halaman dan dari worker sudah dicoba, dan dua-duanya ditolak.
- Nama Project Nayuki ada di README, lisensi dan halaman. 1.614 file `node_modules` sudah keluar dari repo.
- ~~Bukti: `npm test` → 27 lulus. `BROWSER_CHANNEL=msedge npm run e2e` → 14 lulus di Edge, termasuk 500 kode.~~
- Pemeriksa terpisah menemukan 4 masalah penting. Semuanya sudah diperbaiki, masing-masing dengan tes yang gagal dulu.

## Yang belum

- Halaman baru **belum terbit** di GitHub Pages, dan pemeriksaan di GitHub belum pernah jalan.
- Belum dicoba dengan kamera HP sungguhan, Firefox atau Safari.
- ~~Batas kecil yang diketahui ada di bagian akhir `docs/PROGRESS.md`.~~

## Yang harus kamu lakukan

Langkah lengkapnya ada di `docs/HUMAN.md`. Urutannya penting:

1. ~~Cek pilihan lisensi (sekarang MIT).~~
2. ~~Ganti sumber Pages ke **GitHub Actions** sebelum merge. Kalau tidak, halaman yang terbit tidak akan bekerja.~~
3. ~~Push, buka pull request, tunggu hijau, lalu merge.~~
4. ~~Pindai dua atau tiga kode dengan HP.~~

## Pembaruan 24 Desember 2026

Langkah di atas diganti: ikuti `docs/HUMAN.md`.

Yang kembali dari halaman lama: tampilan gelap, latar 3D (dari file halaman sendiri), "One code", latar transparan, Copy, batas versi, Ctrl+Enter.

- Kode transparan dibaca ulang di atas putih. Di latar gelap kode itu tidak bisa dibaca, dan halaman memberi peringatan.
- ~~Bukti: `npm test` → 37 lulus, build bersih, tes browser 48 lulus di Edge.~~
- ~~Bukti setelah pemeriksaan akhir: `npm test` → 42 lulus, build bersih, tes browser 50 lulus di Edge dan 50 lulus di Linux (WSL).~~
- Bukti setelah perbaikan audit: `npm test` → 50 lulus, build bersih, tes browser 54 dari 55 lulus di Edge. Satu tes (500 kode) hanya melewati batas waktu karena komputer sedang sibuk; diulang tiga kali, dua kali lulus. Di Linux perbaikan ini belum dicoba.

Yang belum: belum dicoba di Firefox dan Safari (Firefox tidak terpasang di sini, dan program lain tidak diizinkan), belum dengan HP sungguhan, kelancaran latar belum diukur, pemeriksaan GitHub dan GitHub Pages belum pernah jalan. Menempel 500 baris bisa membuat Edge diam 1 sampai 4 detik.

