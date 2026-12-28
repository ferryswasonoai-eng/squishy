# squiz

Squishy virtual yang diremas dengan gerakan tangan di depan kamera. Web app (PWA) yang bisa dipasang di Android.

- 34 visual bawaan, model 3D saat dimainkan (thumbnail tetap 2D): gel kaca, silikon pejal (stroberi, mangga, roti, keju, kotak misteri), dan resin bening (apel, bola), termasuk pop-it + pembuat squishy sendiri (bentuk, warna, wajah, hiasan, nama samaran)
- Pelacakan 1–2 tangan dengan MediaPipe Hand Landmarker, diproses di perangkat
- Cadangan sentuh/mouse bila kamera tidak tersedia
- Untuk usia 7+ (label di beranda dan Tentang; lihat `docs/RILIS-PLAYSTORE.md` untuk syarat Families Policy)
- Sesi 10 menit, lalu istirahat dengan panduan napas 4-4-4 (3 siklus); pemain menekan Lanjut untuk main lagi, tanpa hitung mundur (`src/timer.js`)

## Menjalankan

Butuh Node.js 20.19+ atau 22.12+.

```bash
npm install
npm run dev      # http://localhost:5173
npm test
npm run build    # hasil di dist/
```

`dev` dan `build` otomatis mengunduh model tangan (±8 MB) ke `public/vendor/`.

## Memasang di Android

Kamera hanya aktif lewat HTTPS (atau localhost). Unggah `dist/` ke hosting statis HTTPS, buka di Chrome Android, lalu menu ⋮ → **Tambahkan ke layar utama / Instal aplikasi**.

## Batasan

- Foto (tab "Bikin Sendiri" → Sisipkan foto) dicetak berwarna seperti sablon di squishy buatan sendiri. Diproses di perangkat; tidak diunggah dan tidak disimpan (hilang saat aplikasi ditutup). Pratinjau 2D, saat main 3D. Mode cadangan 2D (tanpa WebGL) belum menampilkan foto.
- Batas waktu disimpan di browser; menghapus data situs akan meresetnya.
- APK yang dihasilkan bertanda tangan debug; belum untuk Play Store.

## Membuat APK (debug)

Butuh Node.js 22+, JDK 21, dan Android SDK (platform 36).

```bash
npm install
npm run apk   # hasil: android/app/build/outputs/apk/debug/app-debug.apk
```

## Kredit

- Suara remas: `public/sounds/squish.mp3`, diolah (mono, 24 kHz, normalisasi, fade) dari berkas "so-slimy" (`freesound_community-so-slimy-46602.mp3`) yang diberikan pemilik aplikasi. Berkas itu tidak memuat metadata lisensi; sumber aslinya (Freesound/Pixabay, pengunggah "freesound_community") perlu dicek lisensinya sebelum rilis ke Play Store.
