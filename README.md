# Duitin — Smart Budgeting

Aplikasi budgeting berbahasa Indonesia yang bisa di-install di HP (PWA) dan jalan offline. Data tersimpan di perangkat (localStorage), tidak ada server.

## Fitur
- **Catat pakai kalimat**: ketik `makan siang 35rb`, `gaji 1,5jt`, `grab 25k kemarin`. Nominal, kategori, dan tanggal terdeteksi otomatis, dengan preview sebelum disimpan.
- **Aman dibelanjakan per hari**: sisa budget dibagi sisa hari bulan ini.
- **Prediksi akhir bulan**: hanya pengeluaran variabel yang diproyeksikan. Tagihan tetap dan langganan berulang tidak dilinearkan.
- **Insight pintar**: budget hampir habis atau lewat, kategori terbesar, perbandingan dengan bulan lalu, streak hari hemat, langganan terdeteksi.
- **Skor kesehatan keuangan** 0-100 (kosong sampai ada data).
- **Budget per kategori** dan **target tabungan** dengan progres.
- **Tanya Duitin**: tanya pakai bahasa sehari-hari ("boros di mana?", "bisa beli HP 3jt?", "tips hemat"). Niat dikenali dengan pola kata dan semua angka dihitung dari data di perangkat (`src/advisor.js`). Kalau browser punya model bahasa bawaan (Chrome Prompt API), ada opsi eksperimental untuk merapikan kalimat jawabannya (`src/ai.js`).
- **Kategori yang belajar**: kalau kata kunci tidak dikenali, kategori ditebak dengan Naive Bayes yang dilatih dari riwayat transaksi pengguna sendiri; koreksi kategori di preview jadi data latih berikutnya (`src/ml.js`).
- **Ringkasan AI harian**, **input suara** (Web Speech API, id-ID), **urungkan hapus**, **cadangan/pulihkan JSON**, plus animasi (angka berhitung, confetti saat target tercapai, aurora). Animasi mati otomatis bila sistem meminta *reduce motion*.

## Menjalankan
```bash
npm install
npm run dev        # pengembangan
npm test           # unit test (vitest)
npm run build      # build produksi ke dist/
npm run preview    # coba hasil build
```

## Struktur
| Path | Isi |
| --- | --- |
| `src/logic.js` | Parser kalimat, format Rupiah, analitik (`analyze`), data contoh. Murni, tanpa React. |
| `src/store.js` | State (reducer) + penyimpanan localStorage `duitin:v1`. |
| `src/*.jsx` | Layar: Home, Transaksi, Budget, Tabungan, sheet tambah. |
| `tests/` | Test untuk parser dan kalkulasi uang. |
| `scripts/make-icons.mjs` | Membuat ikon PWA tanpa dependensi (`npm run icons`). |

## Deploy
Hasil `npm run build` adalah situs statis di `dist/`, bisa di-host di mana saja (Vercel, Netlify, Cloudflare Pages). `base` di `vite.config.js` sudah relatif (`./`), jadi aman di subpath.

Catatan Windows: Vercel CLI biasa gagal dengan `EPERM ... symlink` kalau Developer Mode mati. Jalur yang jalan tanpa mengubah pengaturan sistem: salin `dist/` ke `.vercel/output/static`, tulis `.vercel/output/config.json` (`{"version":3,"routes":[{"handle":"filesystem"},{"src":"/(.*)","dest":"/index.html"}]}`), lalu `vercel deploy --prebuilt`.

## Alur kerja
Perubahan lewat pull request kecil, CI (`npm test` + `npm run build`) harus hijau. Bug dilaporkan sebagai issue berlabel `bug`, dengan failing test dulu sebelum perbaikan.

## Batasan yang diketahui
- Data hanya ada di satu perangkat, belum ada sinkronisasi atau ekspor.
- Parser memakai aturan kata kunci bahasa Indonesia, bukan model bahasa. Kata di luar daftar masuk kategori "Lainnya".
- Belum ada test UI otomatis. Alur klik (catat, edit budget, setor tabungan) baru dicek manual lewat logikanya.
