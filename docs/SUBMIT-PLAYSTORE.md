# Cara submit squiz ke Google Play

Status per 28 Des 2026. Sumber (dibaca 26 Des 2026): [uji tertutup akun pribadi baru](https://support.google.com/googleplay/android-developer/answer/14151465), [target API](https://support.google.com/googleplay/android-developer/answer/11926878), [Families Policy](https://support.google.com/googleplay/android-developer/answer/9893335), [target audience](https://support.google.com/googleplay/android-developer/answer/9867159). Yang bertanda *(belum diverifikasi)* berasal dari pengetahuan umum; cek di Console. Paket teks listing: `docs/LISTING-PLAYSTORE.md`.

## A. Akun developer (sekali)
1. Daftar di https://play.google.com/console/signup, pilih **Yourself** (perorangan), bayar **US$25** sekali. Siapkan email profil publik, email + HP kontak, kartu. Google dapat meminta KTP dan verifikasi HP Android.
2. **Akun pribadi baru (dibuat setelah 13 Nov 2023): uji tertutup ≥ 12 penguji, opt-in terus-menerus ≥ 14 hari**, baru bisa "Apply for production" (review biasanya ≤ 7 hari). Rencanakan ±3 minggu sampai publik.

## B. Build rilis (versi 2.3, versionCode 7, targetSdk 36)
Keystore upload sudah dibuat dan diserahkan ke Ferry di luar repo (`*.jks` dan `keystore.properties` di-.gitignore). Untuk build ulang di komputer dengan Node 22+, JDK 21, Android SDK 36:
```bash
# android/keystore.properties (jangan commit):
#   storeFile=/jalur/ke/squiz-upload.jks
#   storePassword=...   keyAlias=squiz-upload   keyPassword=...
npm ci && npm run build && npx cap sync android
cd android && ./gradlew bundleRelease
# hasil: android/app/build/outputs/bundle/release/app-release.aab
```
- Naikkan `versionCode` (dan `versionName`) di `android/app/build.gradle` tiap rilis.
- R8/shrinkResources aktif; **uji build rilis di HP nyata** (kamera, suara, foto, pembaruan konten) sebelum produksi.
- SHA-256 sertifikat upload: `44:6F:18:ED:0A:55:3C:2E:34:3C:8D:1C:43:19:54:2E:AA:A8:6D:BD:E0:B9:C6:F2:B5:E0:7C:7B:FF:DE:47:D7`
- Aktifkan **Play App Signing** saat unggah pertama; keystore ini hanya upload key.
- Package `io.github.ferryswasonoai.squeeezzz` tidak bisa diganti setelah rilis.

## C. Buat aplikasi di Console
1. Create app: nama "squiz", bahasa Indonesia, App, Free.
2. **Store listing**: tempel dari `docs/LISTING-PLAYSTORE.md`; ikon 512×512, feature graphic 1024×500, screenshot HP. Jangan pakai nama/merek pihak ketiga.
3. **App content**: kebijakan privasi (URL publik, lihat di bawah), Data safety, Target audience, Content rating, Ads (tidak ada), izin Kamera. Jawaban siap tempel ada di `docs/LISTING-PLAYSTORE.md`.
4. **Closing testing**: unggah AAB, daftar penguji (≥ 12 email Google), kirim tautan opt-in, tunggu 14 hari. Checklist di `docs/LISTING-PLAYSTORE.md`.
5. **Apply for production**, lalu rilis produksi dengan AAB yang sama atau lebih baru.

### URL kebijakan privasi
`docs/kebijakan-privasi.md` bisa dipublikasikan lewat GitHub Pages: repo Settings → Pages → branch `main`, folder `/docs`. URL-nya (belum aktif sampai Pages dinyalakan): `https://ferryswasonoai-eng.github.io/squishy/kebijakan-privasi` *(perlu dicek setelah aktif)*. Isi dulu `[ISI EMAIL KONTAK]`.

## D. Sebelum klik submit
- [ ] Merek dagang nama katalog dan "squiz" dicek (lihat `docs/RILIS-PLAYSTORE.md`).
- [ ] Bukti unduhan suara Pixabay disimpan.
- [ ] Tes di HP nyata: FPS, genggaman jari, bentuk gembung, suara, foto dari galeri, kamera opsional, panduan napas.
- [ ] Hapus APK debug lama dari HP penguji (kunci tanda tangan berbeda).
