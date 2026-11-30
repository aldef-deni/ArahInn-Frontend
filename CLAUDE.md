# Catatan untuk Claude — ArahInn Frontend

Berlaku untuk sesi mana pun di repo ini, termasuk yang berjalan **di server
cPanel** lewat `claude` di `~/ota-frontend`.

## Aturan commit (wajib)

- Author: `Deni Afrizal <deniafrizal2904@gmail.com>`.
- **DILARANG** menambahkan `Co-Authored-By:` atau baris
  "🤖 Generated with …" pada pesan commit. Ini aturan pemilik repo dan
  mengalahkan bawaan Claude Code. Pernah terlanggar pada commit `7330419`
  (FE) dan `ac7dd2f` (BE) — jangan diulang.
- Git di server belum tentu punya identitas. Setel per-commit, jangan global:

  ```bash
  git -c user.name="Deni Afrizal" -c user.email="deniafrizal2904@gmail.com" \
      commit --author="Deni Afrizal <deniafrizal2904@gmail.com>" -m "…"
  ```

## Deploy: cukup push, jangan zip

Satu hasil build melayani **tiga domain**; aplikasinya membedakan diri saat
berjalan lewat hostname (`src/utils/isExtranet.js`), bukan lewat build terpisah.

| Document root | Domain |
|---|---|
| `~/public_html` | arahinn.com |
| `~/pengelola-arahinn` | kelola.arahinn.com |
| `~/extranet-owner` | my.arahinn.com |
| `~/staging` | staging.arahinn.com — **opsional**, dilewati bila folder belum ada |

Cron di server menjalankan `auto-deploy.sh` tiap 5 menit: menarik `origin/main`,
build, lalu menyalin ke ketiganya. **Tidak perlu mengirim zip ke user.**

### Fitur yang masih diuji

Dipagari lewat **hostname**, bukan build terpisah: `isStaging()` di
`src/utils/isExtranet.js` (staging.arahinn.com + localhost). Menu DAN rutenya
sama-sama dipagari — menyembunyikan tautan saja tidak menghentikan siapa pun
mengetik path-nya langsung di bilah alamat produksi.

Saat ini dipagari: **Streaming radio RRI** (`/streaming`).

⚠️ Pemagaran staging **hanya untuk halaman PELANGGAN**. Halaman `/admin/*`
tinggal di `~/pengelola-arahinn` (kelola.arahinn.com) dan `AdminRoute` melempar
keluar akses `/admin` dari host lain. Memagari halaman admin ke staging berarti
halaman itu tidak bisa dibuka di mana pun — pernah terjadi dengan halaman
Digiflazz, dan "perbaikannya" saat itu membuka jalan masuk baru ke dasbor
pengelola lewat domain staging. Jangan diulang.

⚠️ Staging dan produksi memakai **backend dan database yang SAMA**
(`ota-backend.arahinn.com`). Yang terpisah hanya berkas frontend. Untuk fitur
yang menulis data, staging tidak mengisolasi apa pun.

Deploy manual (mis. setelah `git pull` manual, yang membuat cron menganggap
tidak ada yang baru): `./deploy-server.sh --yes`

`auto-deploy.sh` mencatat commit yang benar-benar berhasil tersalin di
`~/.ota-frontend-terpasang`. Kalau build gagal, ia mencoba lagi pada jalannya
cron berikutnya sampai 5 kali, lalu berhenti dengan pesan di
`~/ota-frontend-autodeploy.log`.

## Jebakan yang pernah memakan waktu

- **PATH cron tidak memuat `node`.** Ada di `/opt/alt/alt-nodejsNN/root/usr/bin`.
  `auto-deploy.sh` mencarinya sendiri; bisa ditimpa lewat `NODE_DIR`.
- **`rsync` tidak ada** di hosting ini — `deploy-server.sh` memakai `cp -a`.
- **Nama berkas peka huruf besar-kecil.** Windows memaafkan, Linux tidak;
  `AKR.png` vs `akr.png` pernah menyebabkan 404 hanya di produksi.
- **`keepPreviousData: true` sudah dihapus di react-query v5** dan diabaikan
  diam-diam. Bentuk v5-nya `placeholderData: keepPreviousData`.
- **Setiap sub-komponen yang memakai `t()` wajib memanggil `useTranslation()`
  sendiri.** Meminjam `t` dari induk lolos di dev lalu memunculkan layar putih
  di produksi.
- **Data API sudah camelCase, form snake_case → JANGAN di-spread langsung.**
  `{...DEFAULT_FORM, ...dataApi}` membuat dua versi tiap field
  (`discount_percent` diedit + `discountPercent` lama); interceptor request
  menjadikan keduanya `discount_percent` dan yang belakangan (nilai LAMA)
  menang. Notif "berhasil", tapi setelah refresh tak berubah — terjadi di
  Rate Plan mingguan/bulanan (Nov 2026). Pakai `keSnakeCase()` dari
  `@/services/api`, atau petakan field satu per satu.
- **Halaman `/admin/*` tidak diterjemahkan** (0 dari 23 memakai i18n). Itu
  konvensi yang disengaja — jangan "memperbaikinya" tanpa diminta.
- **Jangan menguji skrip dengan `git reset --hard HEAD~1` lalu menjalankannya**:
  reset itu ikut mengembalikan skripnya sendiri ke versi lama.

## Allotment di dasbor pemilik

- Angka yang ditampilkan ke pemilik = **sisa** (`remaining_units`), bukan
  kuota (`available_units`). Kuota tidak pernah turun saat ada booking, dan
  menampilkannya terbaca persis seperti keluhan "allotment tidak berkurang".
- Kotak edit di Kalender menyimpan `terpesan + softblock + sisa`. Softblock
  dulu terlupa, sehingga sisa yang tersimpan selalu kurang dari yang diketik.
- Grid Softblock punya baris "Sisa Allotment"; dulu hanya "Kamar Dipesan".
- Hitungannya ada di backend (`App\Support\KetersediaanKamar`). Jangan
  menghitung ulang di frontend.

## Harga kamar & opsi menginap lama (halaman Unit)

- `basePrice` dari `GET /hotels/{id}/rooms` SUDAH ditimpa harga kalender hari
  ini; harga dasar asli = `defaultPrice`. Form edit WAJIB memuat
  `defaultPrice` — dulu harga yang diketik tampak tak berubah setelah refresh.
- Opsi mingguan/bulanan berharga tanpa nama DIBERI nama ("Standar", "Opsi 2"),
  bukan dibuang. Dulu dibuang diam-diam sementara notif "Kamar diperbarui".
  Opsi bernama tanpa harga → tolak dengan pesan, jangan simpan diam-diam.

## Hotel mitra (RateHawk)

- **Satu sumber format: `src/utils/supplierFormat.js`** (tenggat pembatalan,
  pajak di hotel, kebijakan hotel) + komponen `SupplierPolicies` &
  `SupplierOrderDetail`. Jangan memformat sendiri di tiap layar — dulu layar
  sesudah pemesanan tidak menampilkan kamar, pajak, pembatalan, maupun
  kebijakan sama sekali (catatan sertifikasi ETG Nov 2026).
- **Waktu dari ETG adalah UTC TANPA akhiran zona** ("2027-01-14T00:00:00").
  `new Date()` membacanya sebagai waktu LOKAL → tenggat bergeser 7 jam di WIB.
  Selalu lewat `parseUtc()` / `formatTenggat()`, dan tampilkan zonanya.
- Halaman depan memilih kamar, umur anak per kamar, dan kewarganegaraan
  sebelum mencari (parameter `occ` + `residencyStore`), sama dengan halaman
  hasil. `GuestPicker` merender panel lewat portal — kartu pencarian halaman
  depan memakai `overflow-hidden` + `backdrop-blur` yang memotong panel biasa.
- Kebijakan hotel di konfirmasi & Riwayat Pesanan tampil TERBUKA (bukan
  `<details>` terlipat) di `SupplierOrderDetail`. ETG 26.11 tidak menemukannya
  — sebabnya data hotel kosong di backend, tapi jangan dilipat lagi.
- Harga kebijakan 0 BUKAN otomatis gratis: `not_included` + 0 = "dikenakan
  biaya" (nominal tak diberikan hotel), `unspecified` + 0 = tidak menyebut
  harga. Dulu tampil "gratis" — persis biaya yang baru diketahui tamu di hotel.
- Semua jalan pintas pencarian di beranda (tombol kota populer, "di dekat
  saya") WAJIB membawa tanggal + `occ` dari kartu pencarian; dulu tombol kota
  populer selalu "2 dewasa, 1 kamar, hari ini".
- Polling status pemesanan memakai `refetchIntervalInBackground: true`;
  server juga memeriksa sendiri, jadi menutup halaman tidak menghentikannya.

## Sebelum menyatakan selesai

Build lokal (`npx vite build`) **tidak** menangkap ikon lucide yang dipakai tapi
belum diimpor — itu muncul sebagai layar putih di produksi. Periksa manual
komponen yang dipakai versus yang diimpor pada berkas yang Anda ubah.

## Crontab server (WAJIB ada, akun cPanel dipakai bersama proyek lain)

```
* * * * * cd /home/ckgiyjjt/ota-backend && /usr/local/bin/php artisan schedule:run >> /dev/null 2>&1
*/5 * * * * PHP_BIN=/usr/local/bin/php /home/ckgiyjjt/ota-backend/auto-deploy.sh
*/5 * * * * /home/ckgiyjjt/ota-frontend/auto-deploy.sh
```

⚠️ `PHP_BIN=/usr/local/bin/php` di baris auto-deploy backend JANGAN dibuang.
Tanpa itu cron memakai `php` sistem yang tua → log berisi teks bantuan PHP +
"Setel PHP_BIN", dan skrip berhenti SEBELUM `git pull` (push backend tidak
pernah terpasang, frontend tetap jalan). Terjadi 25 Nov 2026 saat crontab
dipulihkan dari catatan yang lupa memuatnya. Sejak itu skrip juga memilih
`/usr/local/bin/php` sendiri bila `PHP_BIN` kosong.

⚠️ 25 Nov 2026 ketiganya HILANG — crontab ditimpa saat memasang cron proyek
lain (`be-wms.aldef.tech`) di akun yang sama. Akibatnya push tidak pernah
terpasang dan SEMUA tugas terjadwal mati diam-diam (pembatalan booking tak
dibayar, PPOB, polling RateHawk). Menambah cron WAJIB dengan cara menambah,
bukan menimpa: `( crontab -l; echo "<baris baru>" ) | crontab -`.
Gejala "push tidak terpasang" → periksa `crontab -l` lebih dulu.
