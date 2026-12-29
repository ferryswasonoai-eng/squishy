# Paket listing Play Store (siap tempel)

Status per 28 Des 2026. **[ISI]** = perlu diisi Ferry. Batas karakter dari ingatan saya *(belum diverifikasi di Console)*: judul 30, deskripsi singkat 80, deskripsi lengkap 4000.

## Identitas
| Kolom | Isi |
|---|---|
| Nama | squiz |
| Kategori | Hiburan (Entertainment) *(pilihan saya; Anda bisa pilih Kasual/Games)* |
| Tag | Hiburan / santai |
| Email kontak | **[ISI]** |
| Situs web | opsional |
| Kebijakan privasi | **[ISI URL]** dari `docs/kebijakan-privasi.md` (lihat `docs/SUBMIT-PLAYSTORE.md`) |

## Deskripsi singkat (≤ 80)
> Remas squishy virtual, kenyal dan lega. Pakai sentuhan atau tangan di kamera.

## Deskripsi lengkap
> squiz adalah squishy virtual yang bisa diremas kapan saja.
>
> • 31 squishy siap main, termasuk pop-it, dengan tampilan 3D berbahan kaca saat dimainkan
> • Bikin Sendiri: pilih bentuk, warna, wajah, hiasan, dan nama samaran; bisa menyisipkan foto jadi sablon berwarna
> • Remas dengan sentuhan, atau nyalakan kamera (opsional) untuk meremas dengan gerakan tangan
> • Sesi 10 menit, lalu istirahat dengan panduan napas 4-4-4. Tekan Lanjut kalau sudah siap main lagi
> • Tanpa akun, tanpa iklan
>
> Privasi: kamera mati secara bawaan dan hanya aktif jika Anda mencentangnya. Gambar kamera dan foto Anda diproses di perangkat, tidak disimpan dan tidak dikirim.
>
> Untuk usia 7 tahun ke atas. Dibuat oleh Ferry Swasono. Tribute untuk keluarga.

## Grafis
| Aset | Status |
|---|---|
| Ikon 512×512 | Ada: `public/icons/512.png` (cek bahwa PNG 32-bit, ≤ 1 MB) |
| Feature graphic 1024×500 | **Belum ada**: perlu dibuat |
| Screenshot HP (min. 2, maks. 8) | Kandidat di folder proyek `squiz/` (render browser, bukan layar HP). Lebih baik ganti dengan tangkapan layar dari HP nyata |

Kandidat urutan: `usia-7plus-beranda`, `kamera-opsional-beranda`, `bikin-sendiri-foto-main3d`, `mockup-foto-sablon`, `istirahat-1-tarik-napas`, `tentang-tribut-keluarga`. Ukuran 780×1560 (rasio 2:1) *(batas rasio belum diverifikasi)*.

## Data safety (draf jawaban)
- Apakah aplikasi mengumpulkan atau membagikan data pengguna? **Tidak**, dengan catatan di bawah.
- Kamera: gambar diproses di perangkat saja, tidak dikirim. Foto dari galeri: di memori saja, tidak dikirim.
- Aplikasi **memakai internet**: saat dibuka mengunduh `content/manifest.json` (data teks publik) dari `raw.githubusercontent.com`. Alamat IP dapat tercatat oleh GitHub. **Belum terverifikasi** apakah Google menganggap ini "data dikumpulkan"; baca definisi "collect" di [Data safety Help](https://support.google.com/googleplay/android-developer/answer/10787469) sebelum menjawab, dan sebutkan di kebijakan privasi (sudah).
- Enkripsi saat transit: ya (HTTPS). Permintaan hapus data: tidak berlaku (tidak ada data di server).

## Target audiens dan Families Policy
- Centang **6-8, 9-12, 13-15, 16-17, 18+**; jangan centang "5 ke bawah" (keputusan Ferry: label 7+).
- Karena ada kelompok anak, **Families Policy berlaku**. Status kode: tanpa iklan, tanpa SDK analitik, tanpa lokasi/AD_ID, kamera opsional dan mati bawaan, tanpa akun/chat.
- Kamera adalah izin sensitif untuk anak; jelaskan di Console: "pelacakan tangan di perangkat, opsional, tidak disimpan/dikirim".
- Kemungkinan perlu mengisi bagian Families di Console (iklan: tidak; app appeal ke anak: ya). **Dari Console, bukan dari repo.**

## Content rating (IARC)
Kuesioner: tidak ada kekerasan, seksual, bahasa kasar, zat terlarang, judi; tidak ada fitur chat/interaksi pengguna; tidak berbagi lokasi; tidak ada pembelian. Hasil yang diharapkan rendah (setara 3+/7+), **tapi hasil resmi baru diketahui setelah diisi**. Jawab jujur, jangan menebak hasil.

## Deklarasi lain
Ads: **Tidak ada iklan**. News app: bukan. Government app: bukan. Kesehatan: bukan (panduan napas hanya ajakan santai, bukan klaim medis; jangan tambahkan klaim terapi di listing). Izin Kamera: "pelacakan tangan di perangkat".

## Checklist uji tertutup (akun pribadi baru)
- [ ] Akun developer terverifikasi (identitas, HP).
- [ ] Buat aplikasi, isi App content (semua bagian di atas), unggah AAB ke Closed testing.
- [ ] Kumpulkan **≥ 12 penguji** (email Google), tambahkan sebagai daftar penguji, kirim tautan opt-in. Hitung 14 hari **berurutan** sejak ke-12 opt-in dan tetap opt-in.
- [ ] Hari 1–14: minta tiap penguji membuka aplikasi dan beri umpan balik; perbaiki bug lewat AAB baru (versionCode naik).
- [ ] Setelah ≥ 14 hari: Dashboard → **Apply for production**, jawab pertanyaan, tunggu review (≤ ~7 hari).
- [ ] Rilis produksi; negara, harga Gratis.
Syarat dan angka: [Play Console Help](https://support.google.com/googleplay/android-developer/answer/14151465), dibaca 26 Des 2026; cek ulang karena kebijakan bisa berubah.
