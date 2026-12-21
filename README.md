# BookingKita by Pwastudio

[Buka demo BookingKita](https://bookingkita.vercel.app) tanpa log masuk. Pilih peranan melalui menu avatar dan gunakan data contoh sahaja.

Aplikasi PWA React, TypeScript dan Express untuk pelanggan, pemilik kedai dan Super Admin. Masa operasi menggunakan Asia/Kuala_Lumpur. Kod dan ujian dibangunkan dengan Node.js 24 dan npm 11.

## Pratonton dengan data contoh

```sh
npm ci
npm run dev
```

Buka http://localhost:3000. Menu avatar menukar peranan demo. Pelanggan Aiman boleh membuat tempahan dengan Kingsman Barbershop. Akaun Pemilik kedai mengurus kedai tersebut. Super Admin mengurus platform. Pilih Log keluar untuk mencuba pendaftaran. Borang Google hanya menggunakan Firebase dalam mod sebenar.

Setiap pelayar mempunyai ID rawak dalam localStorage dan data berasingan di .data. Peranan demo disimpan mengikut tab. Mod ini untuk kegunaan tempatan dan pratonton peribadi sahaja. Gunakan imej ujian bagi QR dan resit. Semua data demo termasuk kunci VAPID tempatan dikecualikan daripada arkib. Selepas mengubah kod, bina dan mulakan semula pelayan.

## Konfigurasi Firebase

1. Buat aplikasi web Firebase dan pangkalan data Cloud Firestore dalam mod Native. Aktifkan penyedia Google dalam Firebase Authentication. Tambah domain aplikasi pada Authorized domains.
2. Salin .env.example kepada .env dan isi empat medan FIREBASE daripada tetapan aplikasi web. Tetapkan SUPER_ADMIN_EMAIL pada alamat Google pentadbir pertama. Log masuk dengan akaun itu dan lengkapkan profil sebelum menerima pendaftaran kedai. Pelayan menyimpan peranan dalam admins. Untuk menukar pentadbir utama, semak semula rekod admin lama dan tarik balik aksesnya.
3. Gunakan Application Default Credentials dengan akses minimum kepada Firestore dan Firebase Authentication pada pelayan. Untuk pembangunan setempat, GOOGLE_APPLICATION_CREDENTIALS boleh menunjuk ke fail identiti yang disimpan di luar projek. Rahsia Admin SDK dan VAPID_PRIVATE_KEY mesti kekal di pelayan.
4. Dengan Firebase CLI yang disahkan, terbitkan peraturan menggunakan `firebase deploy --only firestore:rules --project ID_PROJEK`. Semua perubahan data melalui Express. Admin SDK memintas peraturan Firestore, jadi semakan token, penyewa, peranan dan input turut dilaksanakan dalam server/index.ts dan server/actions.ts.
5. Jana pasangan VAPID sekali melalui `npx web-push generate-vapid-keys`. Tetapkan kedua-dua kunci dan VAPID_SUBJECT dengan alamat mailto yang sah. Kekalkan pasangan ini merentas pelaksanaan. Jika VAPID tidak disediakan, notifikasi dalam aplikasi masih berfungsi.
6. Jalankan `npm run build` kemudian `npm start` di belakang HTTPS. Pastikan DEMO=false. Pelayan menghidangkan dist, API dan /sw-push.js dari origin yang sama. Semak konfigurasi proksi dan had permintaan mengikut hos. Pastikan proses Express terus hidup untuk penghantaran push.
7. Buka Super Admin daripada menu avatar. Tetapkan nama, harga, tempoh percubaan dan QR DuitNow milik penerima yang sah. Semak muat turun QR pada peranti sebenar sebelum menerima bayaran. Bayaran disahkan secara manual melalui resit. Studio Pro menggunakan kitaran 30 hari.

## Operasi dan batasan

- Satu akaun pemilik mendaftar satu kedai. Akaun itu boleh menempah sebagai pelanggan juga. Rekod booking menyimpan salinan servis, harga, waktu, had batal dan identiti staf ketika tempahan dibuat. Kunci slot bagi setiap kedai, staf dan tarikh mengandungi selang masa. Pembatalan membuka semula slot dalam transaksi yang sama. Slot bermula setiap 15 minit dan tempahan dibuka sehingga 90 hari.
- Percubaan lalai ialah 14 hari. Selepas tamat percubaan atau Pro, sepuluh servis pertama kekal tersedia. Tiada had bilangan servis pada logik Pro. Servis dan staf disimpan dalam dokumen kedai yang tertakluk pada had dokumen Firestore 1 MiB. Gambar dimampatkan dalam pelayar. QR dan resit menyokong JPG, PNG dan WebP. Untuk operasi berskala besar, pindahkan media ke storan persendirian, pecahkan senarai panjang kepada subkoleksi dan gunakan penomboran halaman untuk pertanyaan.
- Log masuk, pendaftaran profil dan pendaftaran kedai memerlukan persetujuan. PDF dua halaman di public/Terma-PDPA.pdf ialah draf. Sebelum dilancarkan, lengkapkan identiti pengawal data, alamat dan saluran privasi, tempoh penyimpanan dan prosedur pemadaman, semak keperluan bahasa dan dapatkan semakan undang-undang. Kemas kini scripts/legal.mjs kemudian jalankan `node scripts/legal.mjs` dan bina semula. Ganti PDF dengan versi diluluskan jika tersedia.
- Notifikasi disimpan dalam transaksi. Firebase onSnapshot mengemas kini loceng. Web Push dihantar selepas komit. Tiada jaminan penghantaran atau barisan percubaan semula jika pembekal gagal. Pastikan peranti membenarkan notifikasi. Di iOS, pasang pada Skrin Utama sebelum mengaktifkan push. Status Background Push Ready memerlukan langganan tempatan dan rekod pelayan. Gunakan Test Push pada HTTPS dan buat tempahan dari peranti kedua semasa aplikasi penerima ditutup untuk pengesahan akhir.
- Cache hanya meliputi fail binaan dan aset awam. API, data peribadi, resit dan maklumat langsung tidak disimpan oleh service worker. Tempahan memerlukan sambungan internet.

## Ujian

```sh
npm test
npm run build
```

Ujian Firestore hanya dijalankan apabila FIRESTORE_EMULATOR_HOST ditetapkan. Jalankan Firestore Emulator dengan peraturan firestore.rules untuk projek tempatan demo-bookingkita pada port 8189. Jangan gunakan projek sebenar.

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1:8189 npm test
```

Dengan pelayan demo aktif, jalankan `npm run test:browser`. Tetapkan CHROME pada laluan Chromium jika berbeza daripada /usr/bin/chromium. Skrip Playwright menggunakan profil sementara serta simulasi acara push tanpa menghantar bayaran. Ujian ini tidak menggunakan akaun Google sebenar.

## Vercel

Projek ini menggunakan vercel.json dan npm run build:vercel. Secara lalai pautan awam menunjukkan demo yang menggunakan IndexedDB pada peranti pelawat. Setiap pelayar mempunyai salinan sendiri. Tiada data tempahan demo, QR atau resit dihantar ke pelayan. Gunakan maklumat ujian sahaja. Untuk mengosongkan demo, padam data tapak dalam pelayar. Akaun Google dan penghantaran Web Push sebenar hanya tersedia selepas konfigurasi Firebase.

Untuk operasi sebenar, lengkapkan persediaan Firebase di atas. Dalam Vercel Project Settings, tetapkan DEMO=false, empat medan FIREBASE untuk web, SUPER_ADMIN_EMAIL dan FIREBASE_SERVICE_ACCOUNT_JSON (kandungan JSON akaun perkhidmatan dalam pemboleh ubah sensitif pelayan), serta pemboleh ubah VAPID. Jangan gunakan awalan VITE_ bagi rahsia. Tetapkan domain Vercel dalam Firebase Auth dan bina semula pada persekitaran yang berkenaan. Permintaan /api menggunakan Express melalui api/handler.ts. Sahkan peraturan keselamatan dan uji aliran sebenar sebelum mengumpul data pelanggan.
