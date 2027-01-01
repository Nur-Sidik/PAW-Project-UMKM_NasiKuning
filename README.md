# 🍛 UMKM Nasi Kuning — Aplikasi Pemesanan & Asisten AI Terintegrasi

> **Repositori Proyek Semester — Pengembangan Aplikasi Web (PAW)**  
> **Project Closure Report (UCP CPMK53 — Pertemuan 16)**  
> Lanjutan berkelanjutan dari repositori praktikum Pertemuan 7–14 (`Nur-Sidik/PAW-Project-UMKM_NasiKuning`).  
> *Catatan kelas:* Kelas D (pengerjaan individu; tanpa Lampiran Video dan tanpa form penilaian kontribusi kelompok).

---

## 👤 Identitas Proyek

| Field | Isi |
| :--- | :--- |
| **Nama Proyek / Aplikasi** | UMKM Nasi Kuning |
| **Nama & NIM** | Nur Sidik Zainu Ahmad — `20240140177` |
| **Kelas** | D |
| **Mata Kuliah** | Pengembangan Aplikasi Web (PAW) |
| **Versi PRD Baseline** | `v1.0` (15 Oktober 2026) — Status: Draft |
| **Repository GitHub** | https://github.com/Nur-Sidik/PAW-Project-UMKM_NasiKuning |
| **Branch & Status Commit** | Branch `main` (commit terakhir ter-push di GitHub: `Week9(refactor): implement retry logic for AI m...`; perubahan Week 13–14 masih di lokal hingga commit & push selesai dilakukan) |
| **Aplikasi Ter-deploy** | Tidak tersedia (berjalan secara lokal di `http://localhost:3000`) |

---

## 🛠️ Tech Stack & Arsitektur

Aplikasi dibangun menggunakan arsitektur **Three-Tier Client-Server Web 2.0** dengan pola **MVC** (plus lapisan `services/`, `middlewares/`, dan `bot/`):

| Lapisan | Teknologi & Versi (`package.json`) |
| :--- | :--- |
| **Runtime & Backend** | Node.js, Express.js (`^5.3.0`), `cookie-parser` (`^1.4.7`), `dotenv` (`^18.0.10`) |
| **Templating & Frontend** | EJS (`^7.0.2`), Tailwind CSS (CDN), Vanilla JavaScript (`public/js/`) |
| **Database** | MySQL (Laragon) via driver `mysql2` (`^3.24.6`) |
| **Autentikasi & Keamanan** | JWT via `jsonwebtoken` (`^9.0.3`), password hashing via `bcryptjs` (`^3.0.3`), regex filter prompt injection |
| **File Upload** | `multer` (`^2.5.0`) — penyimpanan disk di `public/uploads/bukti/` |
| **AI Generatif** | Google Gemini API via `@google/genai` (`^3.0.0`) dengan *Function Calling* |
| **Platform Percakapan** | Telegram Bot API via `node-telegram-bot-api` (`^2.5.0`) mode *Long Polling* |
| **Dev & Testing Dependencies** | `nodemon` (`^3.1.14`), serta sisa instalasi lokal `vitest` (`^5.1.2`), `supertest` (`^7.3.2`), `@vitest/coverage-v8` (`^5.1.2`) |

---

## ✨ Fitur Utama

### 🌐 Sisi Pelanggan
- **Katalog Menu & Stok Real-Time** — Menampilkan daftar menu, deskripsi, harga (`formatRupiah`), foto, dan status ketersediaan porsi langsung dari MySQL; tombol pemesanan terkunci saat stok bernilai `0`.
- **Keranjang Belanja & Form Reservasi** — Menambahkan menu sesuai batas stok, menentukan jadwal pengambilan (`datetime-local`), dan mengisi nama + nomor WhatsApp aktif.
- **Unggah Bukti Transfer** — Validasi format gambar (`JPG`, `JPEG`, `PNG`, `WebP`) serta batas ukuran `2 MB` di sisi browser dan middleware `multer`.
- **Asisten Menu AI (Web Chat)** — Widget chat mengambang bertenaga Google Gemini dengan riwayat `localStorage` (`umkm_chat_history`), guardrail topik, filter prompt injection, dan pemesanan langsung melalui *Function Calling* (`buat_pesanan`).

### 🔐 Sisi Pemilik Usaha / Admin
- **Portal Autentikasi Admin** — Registrasi, login, dan logout dengan *hashing* password (`bcryptjs`) serta sesi JWT tersimpan pada cookie `httpOnly` (`admin_token`, masa berlaku 8 jam).
- **Antrean Reservasi & Verifikasi Pesanan** — Melihat rincian pesanan (dari Keranjang Web maupun Chatbot AI), pratinjau bukti transfer, tautan WhatsApp pelanggan, serta aksi ubah status (`Diproses`, `Selesai`, `Dibatalkan`). Pemotongan stok otomatis berjalan dalam transaksi database saat status berubah dari `Menunggu Verifikasi` ke `Diproses`.
- **CRUD Katalog Menu & Stok Porsi** — Menambah, mengubah, dan menghapus menu beserta harga, stok, deskripsi, dan URL gambar.
- **Ringkasan Statistik Dashboard** — Menampilkan jumlah antrean verifikasi (`pesananMasuk`), total pendapatan terverifikasi (`totalOmset` dari pesanan berstatus `Diproses` atau `Selesai`), dan jumlah varian menu aktif.

### 🤖 Bot Telegram Admin & Pelanggan
- Perintah `/start` (panduan bot), `/stok` (daftar menu, harga, dan stok real-time dari MySQL), dan `/myid` (mengetahui Chat ID Telegram).
- Pesan teks bebas diteruskan ke `GeminiService.generateChatReply` untuk rekomendasi menu dan tanya jawab berbasis data database.
- Notifikasi pesanan masuk otomatis dikirim ke `TELEGRAM_ADMIN_CHAT_ID` dengan penanda sumber pesanan (`Keranjang Web` atau `Chatbot AI`).

---

## 📋 1. DESIGN — PRD Baseline, Change Request & SDLC

### 1.1 PRD Baseline (`v1.0` — 15 Oktober 2026)

* **Problem Statement & Latar Belakang:** Masalah yang dapat diselesaikan yaitu terletak pada sistem operasional yang masih mengandalkan pencatatan manual melalui buku nota fisik. Metode ini kerap menimbulkan kesalahan input pesanan, selisih perhitungan stok menu harian, serta hambatan bagi pelanggan dalam memantau ketersediaan menu secara langsung, sementara pemilik usaha kesulitan merekapitulasi data riwayat transaksi secara terpusat dan terstruktur.
* **Goals:**
  1. Platform dilengkapi dengan katalog menu yang menampilkan daftar harga serta status ketersediaan porsi secara real-time dari basis data.
  2. Alur transaksi difasilitasi melalui form reservasi dan *order cart* interaktif.
* **Non-Goals:**
  1. Tidak menerapkan teknologi Web 3.0 (blockchain, *smart contract*, maupun integrasi *crypto wallet*) karena kompleks dan berbiaya tinggi.
  2. Tidak mengembangkan aplikasi *native mobile* khusus maupun integrasi sistem POS fisik kasir offline; platform hanya dibangun berbasis aplikasi web responsif.

* **Success Metrics:**

| ID | Metrik | Target |
| :--- | :--- | :--- |
| **M-01** | Waktu proses pengisian form reservasi & keranjang belanja hingga checkout | `< 5 menit` per transaksi berlangsung |
| **M-02** | Akurasi status ketersediaan porsi antara etalase web dan stok fisik dapur | `100%` akurat dan sinkron secara real-time |
| **M-03** | Waktu rekapitulasi data riwayat transaksi & omzet oleh pemilik usaha | Otomatis dan dapat diunduh `< 5 menit` tanpa menghitung nota fisik |
| **M-04** | Rasio keberhasilan validasi berkas unggahan bukti transfer pembayaran | `100%` berkas terverifikasi sesuai aturan MIME type & ukuran (`< 2 MB`) |

* **Target User / Persona:**
  - **Pelanggan** — Individu yang membutuhkan sarapan pagi cepat atau perwakilan instansi yang memesan katering syukuran porsi kecil; membutuhkan akses cek ketersediaan porsi real-time, keranjang interaktif, jadwal pengambilan/pengantaran, dan unggah bukti bayar langsung.
  - **Pemilik Usaha (Admin)** — Pengelola operasional harian warung Nasi Kuning yang mengurus dapur dan keuangan; membutuhkan pemantauan antrean pesanan, validasi bukti bayar, perubahan status dapur, dan rekap penjualan terpusat otomatis.

* **User Stories & Acceptance Criteria:**

| ID | User Story | Acceptance Criteria (Given–When–Then) |
| :--- | :--- | :--- |
| **US-01** | Sebagai Pelanggan, aku mau melihat katalog menu lengkap berdasarkan harga dan status ketersediaan porsinya secara real-time, supaya aku tidak memesan menu yang sudah habis. | **Given:** Pelanggan mengakses halaman utama katalog menu. **When:** Stok menu tertentu di database habis (porsi = 0). **Then:** Antarmuka menampilkan label “Stok Habis” dan mengunci tombol tambah ke keranjang untuk menu tersebut. |
| **US-02** | Sebagai Pelanggan, aku mau memasukkan pilihan ke menu keranjang (*order cart*) dan menentukan waktu reservasi pengambilan/pengantaran, supaya pesanan nasi kuningku disiapkan tepat waktu sesuai jadwal kegiatanku. | **Given:** Pelanggan memiliki minimal satu menu di dalam keranjang. **When:** Pelanggan mengisi form reservasi jam pengambilan lalu menekan tombol konfirmasi. **Then:** Rincian pesanan tersimpan sementara dan sistem menampilkan ringkasan tagihan akhir. |
| **US-03** | Sebagai Pelanggan, aku mau mengunggah bukti pembayaran langsung di formulir web, supaya transaksiku tercatat resmi tanpa harus konfirmasi manual via chat WhatsApp. | **Given:** Formulir pesanan telah terisi lengkap. **When:** Pelanggan mengunggah file gambar bukti transfer dan menekan “Kirim Pesanan”. **Then:** Pesanan masuk ke antrean database dengan status “Menunggu Verifikasi”. |
| **US-04** | Sebagai Pemilik Usaha (Admin), aku mau melihat dashboard antrean pesanan dan memperbarui status pengerjaan dapur, supaya proses penyiapan makanan terstruktur dan pelanggan tahu progres pesanannya. | **Given:** Admin berhasil login ke dashboard admin. **When:** Admin memverifikasi pesanan dan mengganti status menjadi “Sedang Dimasak/Siap”. **Then:** Basis data langsung ter-update dan status pesanan pelanggan ikut berubah. |
| **US-05** | Sebagai Pemilik Usaha (Admin), aku mau mengunduh rekapitulasi data penjualan dan omzet harian maupun bulanan secara otomatis, supaya aku tidak perlu menghitung dan merekap buku nota fisik secara manual. | **Given:** Ada data transaksi yang tercatat di database. **When:** Admin memilih filter tanggal dan menekan opsi unduh laporan. **Then:** Sistem mengeluarkan rekapitulasi total omzet dan rincian transaksi dalam format siap pakai. |

* **Fitur & Prioritas (MoSCoW):**

| ID Fitur | Nama Fitur | Terkait US | Prioritas | Alasan Prioritas |
| :--- | :--- | :--- | :--- | :--- |
| **F-01** | Katalog menu dinamis dan stok real-time | US-01 | Must | Mengatasi masalah utama pelanggan memantau stok dan mencegah selisih stok |
| **F-02** | Keranjang belanja dan form reservasi | US-02 | Must | Fitur inti alur transaksi digital dua arah pengganti pencatatan manual |
| **F-03** | Unggah bukti pembayaran langsung | US-03 | Must | Agar pesanan tervalidasi dan terpusat tanpa tercecer di WhatsApp |
| **F-04** | Dashboard admin pemantau antrean dan status dapur | US-04 | Should | Penting untuk operasional, meski daruratnya bisa dipantau lewat query database |
| **F-05** | Ekspor laporan rekap omzet harian maupun bulanan | US-05 | Should | Menyelesaikan kebutuhan pemilik usaha merekap transaksi secara terpusat |
| **F-06** | Status badge interaktif atau notifikasi progres pesanan | US-04 | Could | Nilai tambah kenyamanan pembeli tanpa menghambat fungsi dasar sistem |
| **F-07** | Integrasi pembayaran Web3 | `-` | Won't | Tidak relevan, terlalu rumit dan membebani operasional UMKM kuliner lokal |

* **Scope & Out of Scope:**
  - *In scope:* Antarmuka responsif (HTML/CSS/JS), Backend API (Node.js/Express), Database terpusat (MySQL), unggah bukti transfer dan rencana ekspor laporan transaksi sederhana.
  - *Out of scope:* Automated payment gateway, integrasi otomatis API kurir instan pihak ketiga, sistem multi-cabang/franchise.

* **Asumsi, Dependensi, Constraint:**
  - *Asumsi:* Pelanggan dan pemilik usaha memiliki perangkat smartphone/laptop dengan koneksi internet.
  - *Dependensi:* Web server/hosting dan penyimpanan lokal untuk berkas bukti transfer yang diunggah.
  - *Constraint:* Arsitektur Three-Tier Client-Server Web 2.0, biaya terjangkau dan mudah dirawat UMKM, selesai sesuai jadwal praktikum.

* **Risiko & Mitigasi:**
  - *Bukti transfer palsu/sembarang* → Validasi tipe berkas di backend; pesanan baru diproses setelah verifikasi manual admin di dashboard.
  - *Race condition pada porsi terakhir* → Mekanisme transaksi & *locking* database saat checkout berlangsung.

### 1.2 Perubahan dari Baseline (Change Request)

| ID CR | Bagian PRD yang Berubah | Perubahan | Alasan |
| :--- | :--- | :--- | :--- |
| **CR-01** | Penambahan fitur di luar baseline v1.0 | Menambahkan Asisten Menu AI berbasis Google Gemini API (`POST /api/chat`) dengan *Function Calling* `buat_pesanan` sehingga pelanggan dapat bertanya menu/stok dan memesan melalui chat | Mengikuti kebutuhan praktikum berkelanjutan integrasi AI generatif (Pertemuan 9 & 13) |
| **CR-02** | Penambahan fitur di luar baseline v1.0 | Menambahkan Bot Telegram (`node-telegram-bot-api` v2.5.0 mode *long polling*) untuk perintah `/start`, `/stok`, `/myid`, rekomendasi AI, dan notifikasi pesanan masuk (`Keranjang Web` maupun `Chatbot AI`) | Mengikuti kebutuhan praktikum integrasi platform percakapan (Pertemuan 14) |
| **CR-03** | `F-03` & Skema `pesanan` | Kolom `bukti_transfer` diizinkan bernilai `NULL` pada backend API (form keranjang web tetap mewajibkan upload gambar) | Pesanan melalui percakapan teks Chatbot AI belum mendukung unggahan file gambar struk secara langsung |
| **CR-04** | `F-04` (Akses Admin) | Menambahkan autentikasi admin berbasis JWT (`httpOnly` cookie) dan halaman `/register` + `/login` | Memisahkan akses publik pelanggan dan akses manajemen database milik admin |

### 1.3 Model SDLC

Model SDLC yang digunakan adalah **Iterative / Incremental (Agile bertahap per minggu praktikum)** karena spesifikasi proyek berkembang secara bertahap dari analisis Web 2.0 hingga integrasi AI dan Bot Telegram.

| Tahap SDLC | Pelaksanaan pada Proyek Ini |
| :--- | :--- |
| **Perencanaan / Analisis Kebutuhan** | Analisis studi kasus UMKM Nasi Kuning (Pertemuan 1) dan penyusunan PRD baseline `v1.0` (`US-01` s.d. `US-05`, `F-01` s.d. `F-07`, `M-01` s.d. `M-04`). |
| **Desain** | Perancangan arsitektur Three-Tier MVC, pemisahan halaman pelanggan vs admin, skema relasional MySQL (`admin`, `produk`, `pesanan`, `item_pesanan`), dan *guardrail prompt* AI. |
| **Implementasi** | Pengembangan bertahap Express + MySQL + EJS (CRUD menu, keranjang, upload bukti transfer, auth JWT), dilanjutkan integrasi Google Gemini API (Week 9) dan Bot Telegram + notifikasi lintas kanal (Week 14). |
| **Pengujian & Evaluasi** | Verifikasi fungsional CRUD & middleware logger (Week 7), persiapan kerangka testing Vitest/Supertest (dilewati), serta penyiapan kode error handling & token logging untuk evaluasi AI (Week 13). |
| **Deployment / Penutupan** | Dijalankan secara lokal menggunakan Node.js dan MySQL Laragon; penutupan proyek didokumentasikan dalam `README.md` dan laporan Project Closure Report (Pertemuan 16). |

---

## ⚙️ 2. IMPLEMENT — Kontrak API, Database, AI & Telegram

### 2.1 Kontrak Endpoint API & Halaman

Seluruh endpoint REST API berada di `routes/index.js` dan `routes/chat.routes.js`.

| Method | Endpoint | Request (Body / Param / File) | Response & Status | Akses / Peran | ID Fitur |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | `-` | `200`: render `views/index.ejs` (katalog menu); `500`: teks error | Publik | F-01 |
| `GET` | `/login` | query `?registered=true` (opsional) | `200`: render `login.ejs`; `302`: redirect `/admin` jika cookie JWT valid | Publik | F-04 |
| `POST` | `/login` | `{ username, password }` | `302`: set cookie `admin_token` & redirect `/admin`; `401`/`500`: render `login.ejs` + error | Publik | F-04 |
| `GET` | `/register` | `-` | `200`: render `register.ejs` | Publik | F-04 |
| `POST` | `/register` | `{ nama_lengkap, username, password, confirm_password }` | `302`: redirect `/login?registered=true`; `400`/`500`: render `register.ejs` + error | Publik | F-04 |
| `GET` | `/logout` | `-` | `302`: hapus cookie `admin_token` & redirect `/login` | Admin | F-04 |
| `GET` | `/admin` | cookie `admin_token` | `200`: render `admin.ejs`; `302`: redirect `/login` jika token hilang/tidak valid | Admin (`verifyAdminPage`) | F-04, F-06 |
| `GET` | `/api/status` | `-` | `200`: `{ status: "success", message, timestamp }` | Publik | Pendukung |
| `GET` | `/api/produk` | `-` | `200`: `{ status: "success", data: [...] }`; `500`: `{ status: "error", message }` | Publik | F-01 |
| `GET` | `/api/produk/:id` | param `id` | `200`: `{ status: "success", data: {...} }`; `404`: produk tidak ditemukan; `500`: error | Publik | F-01 |
| `POST` | `/api/produk` | `{ nama_produk, deskripsi, harga, stok, gambar_url }` | `201`: `{ status: "success", message, id }`; `401`/`403`: auth gagal; `500`: error | Admin (`verifyAdminAPI`) | F-04 |
| `PUT` | `/api/produk/:id` | param `id`, `{ nama_produk, deskripsi, harga, stok, gambar_url }` | `200`: `{ status: "success", message }`; `404`/`401`/`403`/`500` | Admin (`verifyAdminAPI`) | F-04 |
| `DELETE` | `/api/produk/:id` | param `id` | `200`: `{ status: "success", message }`; `404`/`401`/`403`/`500` | Admin (`verifyAdminAPI`) | F-04 |
| `POST` | `/api/pesanan` | `multipart/form-data`: `nama_pelanggan`, `nomor_wa`, `jadwal_pengambilan`, `items` (JSON), `bukti_transfer` (opsional di backend, wajib di UI cart, maks 2 MB) | `201`: `{ status: "success", message, kode_pesanan }`; `400`: validasi/stok gagal; `500`: error | Publik | F-02, F-03 |
| `PUT` | `/api/pesanan/:id/status` | param `id`, `{ status }` (`Menunggu Verifikasi` / `Diproses` / `Selesai` / `Dibatalkan`) | `200`: `{ status: "success", message }`; `401`/`403`/`500` | Admin (`verifyAdminAPI`) | F-04, F-06 |
| `POST` | `/api/chat` | `{ message, history? }` (`message` string ≤ 500 kar., `history` opsional ≤ 10 item) | `200`: `{ success: true, data: { reply } }`; `400`: input/format invalid; `403`: prompt injection; `429`: kuota AI habis; `503`: API key tidak tersedia/invalid; `500`: error server | Publik (`validateChatInput`) | CR-01 |
| `*` | `/*` (fallback) | `-` | `404`: `{ pesan: "Halaman tidak ditemukan" }` | Publik | Pendukung |

### 2.2 Database MySQL (`umkm_nasikuning`)

```text
TABEL: admin
id                  int (PK)
nama_lengkap        string
username            string
password            string

TABEL: produk
id                  int (PK)
nama_produk         string
deskripsi           text
harga               number
stok                int
gambar_url          string (nullable)

TABEL: pesanan
id                  int (PK)
kode_pesanan        string
nama_pelanggan      string
nomor_wa            string
jadwal_pengambilan  datetime
total_bayar         number
bukti_transfer      string (nullable)
status              string
created_at          datetime

TABEL: item_pesanan
pesanan_id          int (FK -> pesanan.id)
produk_id           int (FK -> produk.id)
jumlah              int
subtotal            number

RELASI
pesanan (1) -> item_pesanan (1..*)  [memiliki]
produk  (1) -> item_pesanan (0..*)  [dipesan dalam]
```

| Tabel | Kolom Penting (dari query kode) | Relasi | Aturan Validasi / Catatan |
| :--- | :--- | :--- | :--- |
| `admin` | `id`, `nama_lengkap`, `username`, `password` | Independen | `username` dicek unik sebelum insert di `authController.registerProcess`; `password` di-hash dengan `bcryptjs` (cost factor `5`). |
| `produk` | `id`, `nama_produk`, `deskripsi`, `harga`, `stok`, `gambar_url` | 1-to-many ke `item_pesanan.produk_id` | `gambar_url` dapat bernilai `null`; validasi `min="1000"` (`harga`) & `min="0"` (`stok`) baru di sisi HTML modal admin. |
| `pesanan` | `id`, `kode_pesanan`, `nama_pelanggan`, `nomor_wa`, `jadwal_pengambilan`, `total_bayar`, `bukti_transfer`, `status`, `created_at` | 1-to-many ke `item_pesanan.pesanan_id` | `kode_pesanan` dibentuk `'TRX-' + Date.now().toString().slice(-6)`; `nomor_wa` dibersihkan ke digit (9–15 digit); `jadwal_pengambilan` disimpan format `YYYY-MM-DD HH:mm:ss` WIB; `bukti_transfer` harus *nullable* agar pesanan Chatbot AI bisa tersimpan; `status` default `'Menunggu Verifikasi'`. |
| `item_pesanan` | `pesanan_id`, `produk_id`, `jumlah`, `subtotal` | FK ke `pesanan.id` dan `produk.id` | Disimpan dalam transaksi MySQL (`beginTransaction`/`commit`/`rollback`); `subtotal = harga * qty` dihitung ulang dari harga tabel `produk`. Stok produk dipotong (`GREATEST(stok - ?, 0)`) saat admin mengubah status dari `Menunggu Verifikasi` menjadi `Diproses`. |

*Catatan keamanan query:* Seluruh query SQL pada `adminModel.js`, `produkModel.js`, dan `pesananModels.js` menggunakan *parameterized query* (`?`) melalui `mysql2/promise`.

### 2.3 Integrasi API AI (Google Gemini)

- **Peran & SDK:** Asisten virtual di halaman pelanggan (`public/js/chat.js`) dan rekomendasi menu di Bot Telegram (`bot/handlers/messageHandler.js`), menggunakan `@google/genai` (`^3.0.0`).
- **Daftar Model & Konfigurasi (`services/gemini.service.js`):** Urutan *fallback* model `gemini-3.6-flash` → `gemini-3.5-flash-lite` → `gemini-3.8-flash` → `gemini-2.5-flash-lite`. Model seri Gemini 3 menggunakan `thinkingConfig: { thinkingLevel: 'low' }`, sedangkan seri 2.5 menggunakan `temperature: 0.2`.
- **Rancangan Prompt & Guardrail:** `systemInstruction` menyertakan waktu WIB saat ini, katalog menu & stok real-time dari `ProdukModel.getAll()`, jam operasional (`06.00 - 11.00 WIB`), info pembayaran, dan 5 aturan pembatasan topik. Input juga disaring lebih dulu oleh `middlewares/validateChatInput.js` (maks. `500` karakter untuk pesan aktif, maks. `10` item `history`, serta 7 pola regex prompt injection yang ditolak dengan HTTP `403`).
- **Function Calling Pemesanan:** Tool `buat_pesanan` (`allowOrder: true` hanya pada endpoint web `/api/chat`) mengekstrak nama pelanggan, nomor WA, jadwal pengambilan WIB, dan array `items` setelah konfirmasi eksplisit pelanggan. Backend memvalidasi ulang nama menu, stok, dan `total_bayar` dari MySQL, menyimpan melalui `PesananModel.createOrder`, lalu memanggil `telegramService.sendOrderNotification` dengan *lazy require* untuk menghindari *circular dependency*.
- **Pengamanan API Key & Error Handling:** `GEMINI_API_KEY` dibaca dari `.env` melalui `config/gemini.js` (`ai` bernilai `null` jika kosong). Kesalahan dipetakan menjadi HTTP `503` (key kosong/tidak valid/auth gagal — *fail-fast* tanpa retry), HTTP `429` (`RESOURCE_EXHAUSTED` / kuota habis — langsung pindah model berikutnya tanpa jeda retry), atau HTTP `500` untuk error lain tanpa membocorkan kredensial ke pengguna. Pemakaian token dicatat ke log terminal via `response.usageMetadata` (`input`, `output`, `total`).

### 2.4 Integrasi Telegram Bot (`node-telegram-bot-api` v2.5.0)

- **Mekanisme & Alasan:** Menggunakan mode ***Long Polling*** (`bot.startPolling()` pada `bot/index.js`, terpisah dari inisialisasi `new Bot(token)` di `config/telegram.js`). Dipilih karena aplikasi berjalan di lingkungan lokal (localhost + Laragon) tanpa domain HTTPS publik untuk webhook, sekaligus aman di-import pada proses testing tanpa otomatis membuka koneksi background.
- **Alur Perintah & Pesan:**
  - `/start` — Menampilkan sapaan dan daftar perintah yang tersedia.
  - `/stok` — Menarik data produk real-time via `ProdukModel.getAll()`, memformat harga (`formatRupiah`) dan stok.
  - `/myid` — Mengembalikan `ctx.chat.id` agar admin mudah mengisi `TELEGRAM_ADMIN_CHAT_ID` di `.env`.
  - Pesan teks biasa (selain `/...`) — Menampilkan indikator `typing`, lalu memanggil `GeminiService.generateChatReply(text)` (mode `allowOrder: false`).
- **Alur Notifikasi Pesanan Masuk:** Baik checkout **Keranjang Web** (`controllers/appController.js`) maupun pesanan **Chatbot AI** (`services/gemini.service.js`) memanggil `telegramService.sendOrderNotification(order)` dengan format HTML yang di-*escape* (`escapeHtml`), tautan `wa.me`, jadwal WIB, status bukti transfer, serta label `Sumber` (`Keranjang Web` / `Chatbot AI`). Kegagalan pengiriman notifikasi ditangkap `try/catch` internal (`return false`) agar tidak membatalkan pesanan yang sudah tersimpan di MySQL.

### 2.5 Pemetaan Fitur PRD ke Implementasi

| ID Fitur | Nama Fitur (PRD / CR) | Prioritas | Endpoint / Tabel / Modul | Status | Catatan |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **F-01** | Katalog menu dinamis dan stok real-time | Must | `GET /`, `GET /api/produk`, `GET /api/produk/:id`, tabel `produk`, `models/produkModel.js`, `views/index.ejs` | **Selesai** | Label stok habis di UI tampil `"Habis Terjual"` & tombol terkunci (di PRD tertulis `"Stok Habis"`) |
| **F-02** | Keranjang belanja dan form reservasi | Must | `POST /api/pesanan`, tabel `pesanan` & `item_pesanan`, `public/js/cart.js`, `views/components/modal-cart.ejs`, `controllers/appController.js`, `models/pesananModels.js` | **Selesai** | Harga & stok diverifikasi ulang dari MySQL di backend |
| **F-03** | Unggah bukti pembayaran langsung | Must | `POST /api/pesanan`, `middlewares/uploads.js`, `public/uploads/bukti/` | **Selesai** | Format `JPG/JPEG/PNG/WebP`, maks. 2 MB; *nullable* di API demi Chatbot AI (CR-03) |
| **F-04** | Dashboard admin pemantau antrean dan status dapur | Should | `GET /admin`, `/login`, `/register`, `/logout`, CRUD `/api/produk`, `PUT /api/pesanan/:id/status`, `middlewares/authMiddleware.js`, `controllers/authController.js`, `views/admin.ejs`, `public/js/admin.js` | **Selesai** | Dilengkapi autentikasi JWT cookie & auto-potong stok saat disetujui |
| **F-05** | Ekspor laporan rekap omzet harian maupun bulanan | Should | `controllers/appController.js` (`renderAdmin`) | **Belum** | Baru menampilkan kartu angka `totalOmset` & `pesananMasuk`, belum ada filter tanggal maupun unduh laporan |
| **F-06** | Status badge interaktif atau notifikasi progres pesanan | Could | `views/admin.ejs`, `services/telegram.service.js` | **Sebagian** | Badge status tersedia di admin & notif Telegram terkirim ke admin saat pesanan masuk; belum ada halaman cek status/notif untuk pelanggan |
| **F-07** | Integrasi pembayaran Web3 | Won't | `-` | **Dibatalkan** | Sesuai Non-Goals PRD |
| **CR-01** | Asisten Menu AI & pemesanan via chat | Tambahan | `POST /api/chat`, `config/gemini.js`, `middlewares/validateChatInput.js`, `controllers/chatController.js`, `services/gemini.service.js`, `public/js/chat.js`, `views/components/modal-ai.ejs` | **Selesai** | Dilengkapi guardrail, filter injeksi, token log, & Function Calling `buat_pesanan` |
| **CR-02** | Bot Telegram & notifikasi pesanan lintas kanal | Tambahan | `config/telegram.js`, `bot/index.js`, `bot/handlers/*`, `services/telegram.service.js` | **Selesai** | Mode *long polling* v2.5.0; notifikasi masuk dari `Keranjang Web` & `Chatbot AI` |

---

## 📁 Struktur Direktori Proyek

```text
PAW-Project-UMKM_NasiKuning/
├── app.js                            # Entry point Express & inisialisasi bot Telegram
├── package.json                      # Konfigurasi script & dependensi
├── README.md                         # Dokumentasi proyek & penutupan UCP
├── bot/
│   ├── index.js                      # Registrasi handler & bot.startPolling()
│   └── handlers/
│       ├── commandHandler.js         # Handler /start, /stok, /myid
│       └── messageHandler.js         # Handler chat bebas → GeminiService
├── config/
│   ├── config.js                     # Pool koneksi MySQL (mysql2/promise)
│   ├── gemini.js                     # Inisialisasi client GoogleGenAI
│   └── telegram.js                   # Inisialisasi instance Bot (v2.5.0)
├── controllers/
│   ├── appController.js              # Render katalog/admin, CRUD produk, checkout & notif Telegram
│   ├── authController.js             # Login, register, logout admin (JWT + bcryptjs)
│   └── chatController.js             # Handler POST /api/chat & pemetaan error 429/503/500
├── middlewares/
│   ├── authMiddleware.js             # Proteksi JWT halaman & API admin
│   ├── logger.js                     # Pencatat log HTTP (method, url, statusCode)
│   ├── uploads.js                    # Konfigurasi Multer (gambar, maks 2 MB)
│   └── validateChatInput.js          # Validasi pesan, sanitasi history & filter injection
├── models/
│   ├── adminModel.js                 # Query tabel admin
│   ├── pesananModels.js              # Transaksi checkout, rekap pesanan & potong stok
│   └── produkModel.js                # Query CRUD tabel produk
├── public/
│   └── js/
│       ├── admin.js                  # Interaksi modal CRUD, preview struk & update status
│       ├── cart.js                   # State keranjang & submit FormData ke /api/pesanan
│       └── chat.js                   # Widget chat AI & riwayat localStorage
├── routes/
│   ├── chat.routes.js                # Route POST /api/chat
│   └── index.js                      # Route auth, katalog, admin, produk & pesanan
├── services/
│   ├── gemini.service.js             # Prompt, fallback model, token log & Function Calling
│   └── telegram.service.js           # Format stok, wrapper AI & notifikasi pesanan HTML
├── utils/
│   └── formatRupiah.js               # Formatter angka ke Rupiah (Rp)
└── views/
    ├── admin.ejs                     # Dashboard antrean pesanan & kelola menu
    ├── index.ejs                     # Halaman utama katalog pelanggan
    ├── login.ejs                     # Halaman login admin
    ├── register.ejs                  # Halaman registrasi admin
    └── components/                   # Partial header, footer & modal (AI, cart, preview, product)
```

---

## 🚀 Panduan Instalasi & Menjalankan Lokal

### Prasyarat
- **Node.js** (direkomendasikan v20/v22+) & `npm`
- **Laragon** (MySQL aktif di port default `3306`) dengan database `umkm_nasikuning` berisi tabel `admin`, `produk`, `pesanan`, dan `item_pesanan` (pastikan kolom `pesanan.bukti_transfer` mengizinkan `NULL`)
- API key **Google Gemini** dan token bot dari **@BotFather** (Telegram)

### Langkah Menjalankan
1. **Clone repositori & masuk ke folder proyek:**
   ```bash
   git clone [https://github.com/Nur-Sidik/PAW-Project-UMKM_NasiKuning.git](https://github.com/Nur-Sidik/PAW-Project-UMKM_NasiKuning.git)
   cd PAW-Project-UMKM_NasiKuning
   ```
2. **Install dependensi:**
   ```bash
   npm install
   ```
3. **Buat folder unggahan bukti transfer** (jika belum ada):
   ```bash
   mkdir -p public/uploads/bukti
   ```
4. **Buat file `.env` di root proyek** (template `.env.example` di bawah ini belum tersedia sebagai file terpisah di repo; **jangan** commit file `.env` asli):
   ```env
   PORT=3000
   APP_NAME="UMKM Nasi Kuning"

   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=umkm_nasikuning

   JWT_SECRET=isi_dengan_secret_acak_yang_kuat
   GEMINI_API_KEY=isi_dengan_gemini_api_key
   TELEGRAM_BOT_TOKEN=isi_dengan_token_botfather
   TELEGRAM_ADMIN_CHAT_ID=isi_setelah_cek_command_myid
   ```
5. **Nyalakan MySQL di Laragon**, lalu jalankan server:
   ```bash
   npm start
   # atau untuk mode development:
   npm run dev
   ```
6. **Akses aplikasi:**
   - Katalog Pelanggan: `http://localhost:3000`
   - Login / Dashboard Admin: `http://localhost:3000/login` → `/admin`
   - Cek Chat ID Telegram: kirim `/start` lalu `/myid` ke bot kamu, masukkan hasilnya ke `TELEGRAM_ADMIN_CHAT_ID`, lalu restart server.

---

## 📊 3. EVALUATE — Rekapitulasi Progres & Hasil Praktikum (P11–P15)

Status pengerjaan evaluasi praktikum di repositori saat `README.md` ini disusun:

| Pertemuan | Topik Evaluasi | Link / Path `tugas.md` | Status & Penjelasan Kondisi Riil |
| :--- | :--- | :--- | :--- |
| **11** | Pengujian fungsional & integrasi (Vitest/Supertest) | *(Tidak dikerjakan)* | Dilewati pada rangkaian praktikum. Dependensi `vitest`, `supertest`, dan `@vitest/coverage-v8` sempat terpasang di `package.json`, namun tidak ada file pengujian terisi maupun `tugas/week11-tugas.md`. |
| **12** | Keamanan (SQLi, XSS, validasi, API key) | *(Tidak dikerjakan)* | Dilewati sebagai modul terpisah; praktik dasar yang sudah tampak di kode mencakup *parameterized query* MySQL, `bcryptjs`, cookie JWT `httpOnly`, sanitasi HTML di notifikasi Telegram & bubble chat, validasi `multer` 2 MB, dan `.env`. |
| **13** | Evaluasi Integrasi AI Generatif | *(Belum ada `tugas/week13-tugas.md` di repo)* | Penyesuaian kode sudah selesai diterapkan (`config/gemini.js`, pemetaan status `429`/`503` di `controllers/chatController.js`, *fallback model*, *fail-fast*, dan log `usageMetadata` di `services/gemini.service.js`), tetapi laporan pengujian lengkap, screenshot, serta pengukuran latency 5× & konsistensi 3× belum terdokumentasi di repo. |
| **14** | Integrasi Platform Percakapan (Telegram) | *(Belum ada `tugas/week14-tugas.md` di repo)* | Implementasi bot Telegram (`node-telegram-bot-api` v2.5.0 mode *long polling*) untuk `/start`, `/stok`, `/myid`, rekomendasi AI, dan notifikasi pesanan masuk dari **Keranjang Web** maupun **Chatbot AI** sudah terpasang di kode. |
| **15** | End-to-end, analisis log, perbaikan, README | *(Belum ada `tugas/week15-tugas.md` di repo)* | Pengujian E2E formal dan file laporan Week 15 belum tersedia di repo; finalisasi dokumentasi proyek disatukan dalam `README.md` ini. |

### Catatan Evaluasi Teknis & Gap Implementasi
1. **Race condition stok (vs PRD Bagian 9):** `PesananModel.createOrder` telah memakai transaksi MySQL (`beginTransaction`/`commit`/`rollback`), tetapi belum memakai `SELECT ... FOR UPDATE` dan pengurangan stok baru dijalankan saat admin menyetujui pesanan (`Menunggu Verifikasi` → `Diproses`).
2. **Fitur ekspor laporan (`F-05`):** Belum diimplementasikan pada `/admin` (baru menampilkan kartu agregat `totalOmset` dan `pesananMasuk`).
3. **Pelacakan status pembeli (`F-06`):** Belum tersedia halaman cek status berbasis `kode_pesanan` maupun pengiriman notifikasi balik ke pelanggan saat status pesanan berubah.
4. **Validasi input backend `createProdukAPI` / `updateProdukAPI`:** Validasi batas angka `harga` & `stok` saat ini baru diterapkan di sisi HTML form admin; perlu penambahan validasi server-side dan *file* `.env.example` di repositori.
5. **Pengembangan lanjutan yang disarankan:** Menambahkan endpoint ekspor CSV/PDF laporan omzet (`F-05`), `SELECT ... FOR UPDATE` pada transaksi stok, file `.sql` skema database + `.env.example`, serta menghapus sisa *devDependencies* Week 11 dari `package.json` jika tidak digunakan.

---

## 📸 Dokumentasi Pengujian Awal (Riwayat Praktikum Week 7)

<img width="1919" height="1079" alt="Tampilan Aplikasi" src="https://github.com/user-attachments/assets/43129e32-7b05-4d01-91b9-e38f35c43009" />

### Status Server
<img width="903" height="264" alt="Status Server" src="https://github.com/user-attachments/assets/79c8ceb7-10dc-45e6-b14b-41f52d60d6f1" />

### Read All Database
<img width="1919" height="1079" alt="Read All Database" src="https://github.com/user-attachments/assets/1c771648-823e-4150-b9e7-c5042a14aa1e" />

### Create New Produk
<img width="1580" height="1079" alt="Create New Produk" src="https://github.com/user-attachments/assets/0a33a304-bc62-4a67-b3be-83305856722e" />

### Update Produk
<img width="1581" height="1079" alt="Update Produk" src="https://github.com/user-attachments/assets/82c73f01-6228-4bc4-b14e-cbb20813c349" />

### Delete Produk
<img width="1574" height="1079" alt="Delete Produk" src="https://github.com/user-attachments/assets/b34bf747-a583-4c4c-abfe-a279b6dec312" />

### Add New Produk — Sisi Frontend (`produk baru`)
<img width="1919" height="1079" alt="Add New Produk Frontend" src="https://github.com/user-attachments/assets/5190190e-a7fe-4883-822f-8be6995d9ae9" />

### Update Name Produk Testing to `data dummy`
<img width="1919" height="1079" alt="Update Produk Frontend" src="https://github.com/user-attachments/assets/e6216b5b-018f-4141-95ab-ab1588245135" />

### Deleted Produk `data dummy`
<img width="1919" height="1079" alt="Delete Produk Frontend" src="https://github.com/user-attachments/assets/d18fd616-82ec-4f10-b98c-73c2b296935c" />

### Verifikasi Middleware Logger
<img width="485" height="361" alt="Middleware Logger" src="https://github.com/user-attachments/assets/a2838952-5d42-4374-b99e-b2ea945267bb" />
