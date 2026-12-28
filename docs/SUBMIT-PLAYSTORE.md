# Cara submit squiz ke Google Play

Diverifikasi 26 Des 2026 dari Play Console Help: [uji tertutup akun pribadi baru](https://support.google.com/googleplay/android-developer/answer/14151465), [target API](https://support.google.com/googleplay/android-developer/answer/11926878), [Device and Network Abuse](https://support.google.com/googleplay/android-developer/answer/16273414). Biaya dan alur umum: [asogauge.com](https://asogauge.com/blog/google-play-console/) (sumber sekunder). Yang bertanda *(belum diverifikasi)* berasal dari pengetahuan umum, cek di Console.

## A. Akun developer (sekali)
1. Daftar di play.google.com/console dengan akun Google, bayar **US$25** sekali (kartu debit/kredit atas nama sendiri, bukan prepaid). Umur ≥ 18; Google dapat meminta KTP.
2. Verifikasi HP Android (non-root, Android 10+) lewat QR di Home Console.
3. **Akun pribadi baru (dibuat setelah 13 Nov 2023) wajib uji tertutup: ≥ 12 penguji, opt-in terus-menerus ≥ 14 hari**, baru bisa klik "Apply for production" (review biasanya ≤ 7 hari). Rencanakan ±3 minggu dari mulai uji sampai publik.

## B. Siapkan build rilis (di komputer dengan Node 22+, JDK 21, Android SDK 36)
```bash
git pull
# 1. Buat keystore SEKALI. SIMPAN berkas dan sandinya di tempat aman (hilang = tidak bisa update). Jangan commit.
keytool -genkeypair -v -keystore squiz-upload.jks -alias squiz -keyalg RSA -keysize 2048 -validity 10000
# 2. android/keystore.properties (sudah di-.gitignore):
#    storeFile=../squiz-upload.jks
#    storePassword=...
#    keyAlias=squiz
#    keyPassword=...
# 3. Naikkan versionCode (dan versionName) di android/app/build.gradle tiap rilis (sekarang 6 / 2.2)
npm ci && npm run build && npx cap sync android
cd android && ./gradlew bundleRelease
# hasil: android/app/build/outputs/bundle/release/app-release.aab
```
Aktifkan **Play App Signing** saat mengunggah pertama kali; keystore di atas menjadi *upload key*. Target API aplikasi sudah **36**, memenuhi syarat Google (API 36 sebelum 31 Agu 2026).

## C. Buat aplikasi di Console
1. Create app: nama "squiz", bahasa Indonesia, App, Free. Package `io.github.ferryswasonoai.squeeezzz` **tidak bisa diganti setelah rilis**; ganti dulu di `build.gradle`, `capacitor.config.json`, dan folder Java bila ingin nama lain.
2. **Store listing**: deskripsi singkat/panjang, ikon 512×512, feature graphic 1024×500, ≥ 2 screenshot HP *(ukuran belum diverifikasi)*. Jangan pakai nama/merek pihak ketiga.
3. **App content**:
   - **Kebijakan privasi**: URL publik (draf: `docs/kebijakan-privasi.md`; bisa dipublikasikan lewat GitHub Pages repo ini: Settings → Pages → branch `main`, folder `/docs`).
   - **Data safety**: tidak ada data dikumpulkan atau dibagikan (kamera dan foto hanya di perangkat; pembaruan konten hanya mengunduh data publik). Jawab ulang jika ditambah analitik.
   - **Target audience**: pilih dulu. Jika menyasar anak < 13, [Families Policy](https://support.google.com/googleplay/android-developer/answer/9893335) berlaku (izin kamera diteliti ketat). Paling mudah: audiens 13+ dan hapus label "SEMUA UMUR" di beranda.
   - Content rating (kuesioner IARC), Ads: tidak ada iklan, News: bukan, izin Kamera: jelaskan "pelacakan tangan di perangkat".
4. **Testing → Closed testing**: unggah `app-release.aab`, buat daftar penguji (email Google ≥ 12), kirim tautan opt-in, tunggu 14 hari.
5. **Apply for production** (Dashboard), isi tiga bagian pertanyaan, tunggu review.
6. **Production** → buat rilis dengan AAB yang sama atau lebih baru → kirim review. Pembaruan berikutnya: naikkan `versionCode`, unggah AAB baru.

## D. Sebelum klik submit
- [ ] Merek dagang nama katalog dan "squiz" dicek (lihat `docs/RILIS-PLAYSTORE.md`).
- [ ] Bukti unduhan suara Pixabay disimpan.
- [ ] Tes di HP nyata: FPS, genggaman jari, bentuk gembung, suara, foto dari galeri.
- [ ] Ganti APK debug dengan AAB rilis bertanda tangan; hapus APK debug lama dari HP penguji (kunci berbeda).
