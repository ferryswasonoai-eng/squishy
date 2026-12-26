# Persiapan rilis Google Play (squiz v2.2)

Status per 26 Des 2026. **Fakta** = diperiksa di repo/sumber. **Perlu keputusan/tindakan** = tidak bisa diselesaikan dari kode.

## 1. Screening kode berbahaya
Fakta (diperiksa di commit ini):
- `npm audit`: 0 kerentanan (dependensi: three, @mediapipe/tasks-vision, @fontsource/fredoka, capacitor, vite).
- Kode aplikasi tidak memakai `eval`, `new Function`, `innerHTML`, `document.write`, atau memuat skrip dari luar. Satu-satunya permintaan jaringan: `content/manifest.json` (data JSON) dari repo ini dan aset lokal.
- Izin Android: `CAMERA` (pelacakan tangan, diproses di perangkat, tidak disimpan/dikirim), `VIBRATE`, `INTERNET` (hanya untuk pembaruan konten). `usesCleartextTraffic=false` ditambahkan di PR ini.
- Foto yang disisipkan pengguna hanya di memori (canvas), tidak diunggah, tidak disimpan.
- Model tangan diunduh saat build dari `storage.googleapis.com/mediapipe-models/...` lalu dibundel; aplikasi tidak memanggil server Google saat dipakai.

Perlu tindakan: pindai APK/AAB final di Play Console (pra-peluncuran otomatis) dan, bila ingin, VirusTotal. Aktifkan R8/minify untuk build rilis (`minifyEnabled` masih `false`).

## 2. Legalitas aset dan material
| Aset | Lisensi | Status |
|---|---|---|
| Three.js 0.188 | MIT | Boleh; teks lisensi dibundel (`public/licenses.txt`, tampil di Tentang) |
| MediaPipe Tasks Vision 1.5 | Apache-2.0 | Boleh; pemberitahuan dibundel |
| Model Hand Landmarker | Apache-2.0 ([model card](https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full)) | Boleh; dicantumkan |
| Font Fredoka | SIL OFL 1.1 | Boleh dibundel; teks lisensi dibundel |
| Capacitor, AndroidX | MIT / Apache-2.0 | Boleh |
| Suara remas "So slimy!" (freesound_community, Pixabay) | [Pixabay Content License](https://pixabay.com/service/license-summary/): tanpa atribusi, boleh dimodifikasi; dilarang dijual/didistribusikan tersendiri dalam bentuk yang sama, dan dilarang dipakai sebagai bagian merek dagang | Boleh dipakai di dalam app (sudah diolah). Teks lisensi ringkasan tidak menyebut "komersial" secara eksplisit; hanya Terms of Service yang mengikat. **Tolong simpan bukti unduhan (halaman Pixabay) dan baca ToS lengkap.** |
| Ikon, ilustrasi, bentuk squishy | Karya sendiri (README: "digambar sendiri"; ikon bukan bawaan Capacitor) | Aman dari pihak ketiga. Bila dibuat dengan bantuan AI, status hak cipta berbeda antar yurisdiksi: simpan bukti proses pembuatan |
| "Gel Pink" | "Ditiru dari rekaman milik pengguna" (komentar di `catalog.js`) | **Risiko trade dress/merek** bila meniru produk nyata. Pastikan hanya terinspirasi, bukan salinan |
| Nama katalog ("Nice Cube", "Globble"/id `globble`, "Pop-it ...", "Butter Stick") | Belum diverifikasi apakah merek terdaftar | **Perlu dicek di PDKI (pdki.dgip.go.id) / USPTO**; aman: ganti ke nama generik Indonesia |
| Nama "squiz" | Belum diverifikasi | Cek PDKI dan Play Store untuk bentrok nama |
| Foto pengguna | Milik pengguna | Tambahkan ketentuan: pengguna hanya memakai foto yang berhak mereka pakai |

## 3. Checklist Play Console (perlu tindakan Ferry)
- **Kebijakan privasi (URL publik)**: wajib karena memakai kamera; nyatakan semuanya diproses di perangkat.
- **Data safety**: tidak ada data dikumpulkan/dibagikan (periksa ulang bila ditambah analitik).
- **Target audience**: aplikasi berlabel "SEMUA UMUR". Jika anak-anak termasuk sasaran, berlaku **Families Policy** (batasan izin kamera, SDK, iklan). Putuskan: pilih audiens 13+ atau penuhi Families Policy.
- Format **AAB** (bukan APK debug), tanda tangan rilis + Play App Signing, `versionCode` naik tiap rilis (sekarang 6, `versionName` 2.2). Keystore harus dari Ferry; jangan masuk repo.
- Konten rating (IARC), ikon 512, feature graphic, screenshot, deskripsi, kategori.
- Akun developer pribadi baru mungkin diwajibkan uji tertutup (jumlah penguji dan lama hari belum saya verifikasi; cek Play Console Help "app testing requirements").

## 4. Pembaruan konten tanpa instal ulang
Yang dipakai: **data saja** (daftar squishy baru), bukan kode. Alasan: kebijakan [Device and Network Abuse](https://support.google.com/googleplay/android-developer/answer/16273414) melarang aplikasi mengubah/memperbarui dirinya selain lewat Google Play dan mengunduh kode eksekusi; data murni aman.
- Aplikasi membaca `content/manifest.json` dari `main` (`raw.githubusercontent.com`) saat dibuka, memvalidasi ketat (`src/content.js`: id berawalan `r-`, bentuk/wajah/hiasan dari daftar yang dikenal, warna `#rrggbb`, nama ≤ 24 karakter tanpa `<>`, maksimal 60 entri; entri rusak dibuang), menyimpannya, dan menggabungkan ke katalog. Offline memakai salinan terakhir.
- Cara menambah squishy: edit `content/manifest.json`, naikkan `version`, commit ke `main`. Contoh entri:
  `{ "id": "r-bao-emas", "name": "Bao Emas", "shape": "dumpling", "color": "#ffd23f", "detail": "pleats", "face": "happy" }`
- Batas: hanya kombinasi bentuk/wajah/hiasan yang sudah ada di aplikasi. Bentuk, hiasan, suara, atau gambar **baru** tetap butuh rilis aplikasi lewat Play.
- Catatan: `raw.githubusercontent.com` men-cache ±5 menit. Repo harus tetap publik. Perubahan manifest tidak melewati review: siapa pun yang bisa push ke `main` bisa mengubah isi katalog pengguna (data saja, tervalidasi).
- Pembaruan aplikasi itu sendiri (kode) tetap lewat Play Store; bila perlu notifikasi "ada versi baru", tambahkan Play In-App Updates (belum dibuat, butuh uji di perangkat dengan build dari Play).
