# Proyek Akhir Pemrograman Web (ET234305)

Arsitektur dasar aplikasi web full-stack menggunakan **React TSX (Atomic Design) + React Router + Tailwind CSS**, **Express.js**, dan **Prisma ORM + PostgreSQL (NeonDB)**.

---

## 1. Analisis Singkat

- **Topik Aplikasi**: Sistem Peminjaman Alat Laboratorium IoT — aplikasi web untuk mengelola peminjaman
  alat praktikum (mikrokontroler, sensor, kit) beserta stok dan riwayatnya.
- **Pengguna Aplikasi**:
  - **USER (mahasiswa/praktikan)**: melihat katalog alat, mengajukan peminjaman, dan memantau status pengajuannya.
  - **ADMIN (laboran/dosen)**: mengelola katalog & stok, memproses pengajuan, mencatat pengembalian, dan memantau dashboard.
- **Masalah yang Diselesaikan**:
  1. Peminjaman alat masih dicatat manual (buku/spreadsheet) sehingga rawan hilang dan sulit ditelusuri.
  2. Ketersediaan stok tidak diketahui secara real-time, sehingga sering terjadi pengajuan yang ternyata stoknya habis.
  3. Tidak ada jejak siapa mengubah apa (tidak ada audit trail) dan tidak ada penanda keterlambatan pengembalian.
- **Hasil yang Ingin Dicapai**: satu alur digital dari pengajuan sampai pengembalian —
  user mengajukan → admin menyetujui/menolak (stok otomatis berkurang) → admin mencatat pengembalian
  (stok otomatis kembali) — dengan audit trail, trust score peminjam, dan dashboard monitoring.
- **Alur Status & Percabangan Keputusan** _(4 status + 1 percabangan)_:

  ```text
  DIAJUKAN ──setujui (stok cukup)──▶ DISETUJUI ──catat pengembalian──▶ DIKEMBALIKAN
      │
      └────tolak (alasan wajib)─────▶ DITOLAK
  ```

  - `DIAJUKAN`: menunggu keputusan admin; stok **belum** dipotong.
  - `DISETUJUI`: stok sudah dipotong, alat dianggap dipinjam.
  - `DITOLAK`: status akhir, wajib menyertakan `alasanTolak`.
  - `DIKEMBALIKAN`: status akhir, stok dikembalikan sesuai jumlah yang dipinjam.
  - `TERLAMBAT` **tidak disimpan**: diturunkan dari `DISETUJUI` + `tanggalKembali < sekarang`.
  - Transisi lain (mis. menyetujui dua kali) ditolak backend dengan `409 INVALID_STATUS_TRANSITION`.
  - Detail aturan per status: [`docs/state-machine.md`](docs/state-machine.md).

---

## 2. Entity Relationship Diagram (ERD)

> Minimal 4 tabel: mencakup relasi **induk–detail**, minimal satu **many-to-many melalui tabel penghubung**, dan **tabel log aktivitas** untuk pencatatan transaksi.

Sumber kebenaran: `server/prisma/schema.prisma` (detail keputusan pemodelan di [`docs/ERD.md`](docs/ERD.md)).

```mermaid
erDiagram
    User ||--o{ Peminjaman : mengajukan
    User ||--o{ Peminjaman : memproses
    User ||--o{ UnitAlat : peminjam_terakhir
    User ||--o{ AuditLog : melakukan
    Kategori ||--o{ Alat : mengelompokkan
    Alat ||--o{ UnitAlat : memiliki
    Alat ||--o{ DetailPeminjaman : dipinjam_dalam
    Alat ||--o{ KitItem : tersusun_dalam
    Kit ||--o{ KitItem : berisi
    Peminjaman ||--|{ DetailPeminjaman : memuat

    User {
        string id PK
        string email UK
        string role
        int trustScore
    }
    Kategori {
        string id PK
        string nama UK
    }
    Alat {
        string id PK
        string kategoriId FK
        int stokTotal
        int stokTersedia
        boolean lacakUnit
    }
    UnitAlat {
        string id PK
        string kode UK
        string alatId FK
        StatusUnit status
        string peminjamTerakhirId FK
    }
    Kit {
        string id PK
        string nama UK
    }
    KitItem {
        string kitId PK
        string alatId PK
        int jumlah
    }
    Peminjaman {
        string id PK
        string userId FK
        StatusPeminjaman status
        datetime tanggalPinjam
        datetime tanggalKembali
        string diprosesOlehId FK
    }
    DetailPeminjaman {
        string id PK
        string peminjamanId FK
        string alatId FK
        int jumlah
    }
    AuditLog {
        string id PK
        string userId FK
        string aksi
        string entitas
        string entitasId
        json dataSebelum
        json dataSesudah
    }
```

| Syarat brief | Dipenuhi oleh |
|---|---|
| Minimal 4 tabel | 9 tabel: `User`, `Kategori`, `Alat`, `UnitAlat`, `Kit`, `KitItem`, `Peminjaman`, `DetailPeminjaman`, `AuditLog` |
| Relasi induk–detail | `Peminjaman` 1–N `DetailPeminjaman` |
| Many-to-many lewat tabel penghubung | `Kit` N–M `Alat` lewat `KitItem` (PK komposit `kitId + alatId`) |
| Cegah item duplikat | `@@unique([peminjamanId, alatId])` pada `DetailPeminjaman` |
| Log aktivitas | `AuditLog` (data sebelum & sesudah dalam JSON, ditulis di dalam `prisma.$transaction`) |

---

## 3. Struktur Proyek

```text
fp-pweb/
├── client/                  # Frontend: React TSX + Vite + React Router + Tailwind CSS
│   └── src/
│       ├── components/
│       │   ├── atoms/       # Komponen dasar (Button, Input, Textarea, Badge, Spinner, Typography)
│       │   ├── molecules/   # Gabungan atom (FormField, StatusPill, EmptyState)
│       │   ├── organisms/   # Bagian UI kompleks (Navbar, dll.)
│       │   └── templates/   # Kerangka layout halaman (MainLayout)
│       ├── pages/           # Halaman route (HomePage, admin/*, kategori/*, dll.)
│       ├── hooks/           # Custom hooks berbasis useState & useEffect
│       ├── services/        # Pemanggilan endpoint backend dengan Fetch API
│       ├── lib/             # apiClient (Fetch wrapper) & cn helper
│       └── types/           # TypeScript UI types
├── server/                  # Backend: Express.js + TypeScript + Prisma ORM (NeonDB)
│   ├── prisma/
│   │   ├── schema.prisma    # Definisi database relasional PostgreSQL
│   │   └── seed.ts          # Data awal (seed)
│   └── src/
│       ├── config/          # Konfigurasi environment
│       ├── controllers/     # Handler HTTP request/response
│       ├── lib/             # PrismaClient singleton
│       ├── jobs/            # Job terjadwal (node-cron: overdue reminder)
│       ├── middlewares/     # Autentikasi/otorisasi, penanganan error terpusat & 404
│       ├── routes/          # Definisi endpoint Express (/api/health, dll.)
│       ├── services/        # Aturan bisnis & transaksi database (prisma.$transaction)
│       └── utils/           # AppError & helper response JSON
└── shared/                  # Kontrak tipe TypeScript bersama (@fp-pweb/shared)
```

---

## 4. Cara Menjalankan Aplikasi

1. **Install dependencies** (dari root folder):
   ```bash
   npm install
   ```

2. **Konfigurasi Environment NeonDB**:
   - Salin `server/.env.example` menjadi `server/.env` lalu isi `DATABASE_URL` (pooled) dan `DIRECT_URL` (direct) dari NeonDB.
   - Opsional (fitur D): isi `DISCORD_WEBHOOK_URL` untuk overdue reminder. Jika kosong, pengingat hanya ditulis ke log server. Atur jadwal lewat `REMINDER_CRON` / `REMINDER_TZ`.
   - Opsional: salin `client/.env.example` menjadi `client/.env` (default `/api` menggunakan proxy Vite saat development).

3. **Generate Prisma Client, Migrasi, dan Seed**:
   ```bash
   npm run db:generate
   npm run db:migrate -- --name init
   npm run db:seed
   ```

4. **Jalankan Development Server** (`shared`, `server`, dan `client`):
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000/api/health`

---

## 5. Skenario Pengujian

Pengujian dilakukan secara end-to-end langsung terhadap API dan database NeonDB (tanpa test runner otomatis, sesuai ketentuan bukti uji pada brief). Rencana uji lengkap seluruh skenario ada di [`docs/test-plan.md`](docs/test-plan.md):

1. **Persetujuan Berhasil (Positive + Auth Negative — T-C1)**: [`docs/evidence/T-C1-approve-berhasil.md`](docs/evidence/T-C1-approve-berhasil.md) — `POST /api/peminjaman/:id/setujui` memperbarui status `DISETUJUI`, mengurangi `Alat.stokTersedia`, dan menulis `AuditLog` dalam satu `prisma.$transaction` (serta menolak `401` tanpa token & `403` untuk `USER`).
2. **Stok Tidak Cukup / Rollback (Negative — T-C2)**: [`docs/evidence/T-C2-stok-tidak-cukup-rollback.md`](docs/evidence/T-C2-stok-tidak-cukup-rollback.md) — salah satu item habis → `409 INSUFFICIENT_STOCK`, stok item lain tidak berubah, status tetap `DIAJUKAN`, dan `AuditLog` kosong.
3. **Permintaan Berulang / Idempotensi (Negative — T-C3)**: [`docs/evidence/T-C3-approve-ganda-idempotensi.md`](docs/evidence/T-C3-approve-ganda-idempotensi.md) — approve ganda berurutan & paralel menghasilkan `200` lalu `409 INVALID_STATUS_TRANSITION`, stok hanya berkurang 1 kali.
4. **Skenario Tambahan & Konsistensi Dashboard (T-C4 s.d. T-C16)**: [`docs/evidence/T-C4-T-C16-skenario-tambahan.md`](docs/evidence/T-C4-T-C16-skenario-tambahan.md) — validasi tolak/kembalikan, filter/pagination/sort, validasi Modul B (T-C14/T-C15), dan kesesuaian angka `GET /api/dashboard/ringkasan` dengan `count()` DB (T-C16).
5. **Auto-Approve Otomatis & Verifikasi Publik `/verify/:kode` (T-D1)**: [`docs/evidence/T-D1-auto-approve-otomatis.md`](docs/evidence/T-D1-auto-approve-otomatis.md) — `POST /api/peminjaman` otomatis menyetujui (`DISETUJUI`), memotong stok, dan mencatat `PEMINJAMAN_AUTO_DISETUJUI` bila Trust Score & komponen memenuhi syarat, serta menolak auto-approve bila syarat tidak terpenuhi; endpoint publik `GET /api/verify/:kode` mengembalikan status verifikasi tanpa login.

---

## 6. Kontribusi Setiap Anggota (Kelompok 4 Mahasiswa)

| No | Nama | NRP | Peran & Kontribusi |
| -- | ---- | --- | ------------------ |
| 1  | Michiko Artika Satriyo | 5027251105 | **A — Katalog & Inventaris + Tech Lead.** Skema Prisma, migrasi, dan seed (kategori, alat, unit, kit, user). CRUD Kategori & Alat (backend + halaman daftar/detail/formulir), endpoint search/filter/sort/pagination, dropdown, serta ERD. **P1 (3 fitur):** Unit-Level Tracking, Pinout/Datasheet/Starter Code Hub, dan Smart Kit (API + seksi bundling 1-klik ke keranjang di `/alat`). |
| 2  | Aliya Rahmadina | 5027251056 | **B — Pengajuan, Keranjang & Penjadwalan.** Endpoint pengajuan user (`Peminjaman` + `DetailPeminjaman`), validasi stok/tanggal/item duplikat, `CartContext` (`localStorage`), halaman UI user (`/peminjaman/saya`, `/peminjaman/baru`, `/peminjaman/:id`, `/peminjaman/:id/edit`). **P1 (3 fitur):** Booking Calendar cek jadwal bentrok (backend & UI), Smart Voltage Guard, dan BOM Exporter (CSV & Markdown). |
| 3  | Akbar Reyhan Fabian Susanto | 5027251053 | **C — Operasional Admin & Serah Terima.** State machine 4 status, transaksi atomik setujui/tolak/kembalikan (`prisma.$transaction` + `stok.service` + `logAudit` + `recomputeTrustScore`), UI admin daftar/detail, bukti uji T-C1..T-C17 & T-D1, serta penyelarasan UI tema sky-blue IoT & navigasi responsif. **P1 (2 fitur):** Admin Kanban Board (drag-and-drop 4 status) dan Tanda Tangan Digital (Canvas) + Berita Acara cetak/PDF + halaman verifikasi publik `/verify/:kode`. |
| 4  | Muhammad Syadzili Abdul Muhyi | 5027251030 | **D — Keamanan, Otomasi & Dashboard.** Autentikasi JWT + role `ADMIN`/`USER` (`requireAuth`/`requireRole`), `ProtectedRoute`/`AdminRoute`, helper `logAudit` + halaman Audit Trail, Dashboard Monitoring (agregat DB + auto-refresh). **P1 (2 fitur):** Trust Score & Auto-Approve otomatis saat pengajuan (`createPeminjaman`) dan Automated Overdue Reminder (`node-cron` + Discord Webhook / log server). |

---

## 7. Tangkapan Layar Aplikasi

Seluruh tangkapan layar disimpan di [`docs/screenshots/`](docs/screenshots/):

### Halaman Utama & Autentikasi
- **Login (`/login`)**:
  ![Login](docs/screenshots/01-login.png)
- **Beranda User (`/`)** — katalog perangkat dengan foto alat & filter cepat:
  ![Beranda](docs/screenshots/00-beranda.png)
- **Navigasi Responsif / Mobile Sidebar (`< 1024px`)** — tombol hamburger & drawer navigasi pada layar kecil/tablet:
  ![Mobile Sidebar](docs/screenshots/14-mobile-sidebar.png)

### Modul A — Katalog, Inventaris, Smart Kit & Unit Tracking
- **Katalog Alat & Smart Kit (`/alat`)** — seksi Smart Kit (bundling 1-klik ke keranjang), daftar alat, foto thumbnail, search/filter/pagination:
  ![Katalog Alat](docs/screenshots/02-katalog.png)
- **Detail Alat (`/alat/:id`)** — foto alat, stok, panel Unit Fisik, pinout/starter code, dan tombol `+ Keranjang`:
  ![Detail Alat](docs/screenshots/03-alat-detail.png)
- **Daftar Kategori (`/kategori`)**:
  ![Kategori](docs/screenshots/04-kategori.png)

### Modul B — Pengajuan, Keranjang, Voltage Guard, Booking Calendar & BOM Exporter
- **Form Pengajuan & Keranjang (`/peminjaman/baru`)** — Smart Voltage Guard (3.3V vs 5V) + Booking Calendar cek bentrok:
  ![Form Pengajuan](docs/screenshots/05-form-pengajuan.png)
- **Pengajuan Saya (`/peminjaman/saya`)**:
  ![Pengajuan Saya](docs/screenshots/06-pengajuan-saya.png)
- **Detail Pengajuan & BOM Exporter (`/peminjaman/:id`)**:
  ![Detail Pengajuan](docs/screenshots/06b-pengajuan-detail.png)

### Modul C — Operasional Admin, Kanban Board & Berita Acara Digital
- **Daftar Pengajuan Admin — Tabel (`/admin/peminjaman`)**:
  ![Admin Tabel](docs/screenshots/07-admin-tabel.png)
- **Admin Kanban Board (`/admin/peminjaman?view=kanban`)** — drag-and-drop 4 kolom status:
  ![Admin Kanban](docs/screenshots/08-admin-kanban.png)
- **Detail Pengajuan Admin (`/admin/peminjaman/:id`)** — aksi setujui/tolak/kembalikan & riwayat audit:
  ![Admin Detail](docs/screenshots/09-admin-detail.png)
- **Berita Acara Serah Terima & Tanda Tangan Digital (Canvas + Cetak/PDF)**:
  ![Berita Acara TTD](docs/screenshots/15-berita-acara-ttd.png)
- **Halaman Verifikasi Publik (`/verify/:kode`)** — verifikasi keaslian dokumen tanpa login:
  ![Verifikasi Publik](docs/screenshots/16-verify-publik.png)

### Modul D — Dashboard Monitoring, Audit Trail, Trust Score & Reminder
- **Dashboard Monitoring (`/admin`)** — agregat seluruh data & auto-refresh 15 detik:
  ![Dashboard](docs/screenshots/10-dashboard.png)
- **Audit Trail (`/admin/audit`)**:
  ![Audit Trail](docs/screenshots/11-audit-trail.png)
- **Trust Score & Auto-Approve (`/admin/trust`)**:
  ![Trust Score](docs/screenshots/12-trust-score.png)
- **Automated Overdue Reminder (`/admin/reminder`)**:
  ![Overdue Reminder](docs/screenshots/13-reminder.png)

---

## 8. Keamanan, Otomasi & Dashboard (Anggota D)

### 8.1 Autentikasi & Otorisasi

- Login JWT (`POST /api/auth/login`), role `ADMIN` / `USER`, middleware `requireAuth` + `requireRole('ADMIN')` di server.
- Protected route `ProtectedRoute` (login) dan `AdminRoute` (khusus admin) di React Router; menu admin disembunyikan untuk `USER`.

### 8.2 Audit Trail

- Helper `logAudit(tx, { userId?, aksi, entitas, entitasId, dataSebelum?, dataSesudah?, alasan? })`
  dipanggil **di dalam** `prisma.$transaction` modul A/B/C sehingga ikut rollback bila transaksi gagal.
  `userId` opsional (`null`) untuk aksi sistem seperti cron.
- Halaman `/admin/audit` (GET `/api/audit-log`): search, filter entitas, sort, pagination, detail JSON before/after.

### 8.3 Dashboard Monitoring

- GET `/api/dashboard/ringkasan` menghitung **seluruh data** dengan query agregat (`count` per status, `_count` per kategori),
  bukan hanya halaman yang tampil.
- Halaman `/admin` menampilkan total peminjaman/alat/kategori, peminjaman per status, status unit, dan alat per kategori,
  dengan **auto-refresh polling** (`useEffect` + `setInterval`, 15 detik) serta tombol muat ulang.

### 8.4 Trust Score & Auto-Approve (P1)

- Skor dihitung dari seluruh riwayat pengembalian: dasar 100, +5 per pengembalian tepat waktu,
  −15 per peminjaman terlambat, −3 per hari terlambat, −40 per pengajuan ditolak (rentang 0–100).
  Dengan aturan ini user tanpa pelanggaran = 100 (otomatis lolos ambang) dan satu pengajuan
  ditolak = 60, konsisten dengan data seed.
- Auto-approve hanya jika skor ≥ 80, tidak ada pinjaman terlambat, semua item bertanda `bolehAutoApprove`,
  total item ≤ 3, dan stok cukup.
- Fungsi untuk modul lain: `recomputeTrustScore(tx, userId)` (panggil saat pengembalian) dan
  `evaluateAutoApprove(tx, { userId, items })`.
- Halaman `/admin/trust` menampilkan skor, rincian riwayat, dan tombol hitung ulang.

### 8.5 Automated Overdue Reminder (P1)

- Job `node-cron` harian (`REMINDER_CRON`, default `0 8 * * *` WIB) mencari peminjaman `DISETUJUI`
  yang melewati `tanggalKembali`, lalu mengirim ringkasan ke Discord webhook atau log server.
- Setiap eksekusi dicatat sebagai `REMINDER_OVERDUE_DIJALANKAN` di audit log (userId `null`).
- Untuk demo tanpa menunggu jadwal: buka `/admin/reminder` lalu klik **Jalankan Sekarang**
  (atau `POST /api/reminder/jalankan`). Daftar terlambat: `GET /api/reminder/terlambat`.

---

## 9. Operasional Admin & Transaksi Peminjaman (Anggota C)

- **State Machine & Aturan Bisnis**: [`docs/state-machine.md`](docs/state-machine.md) (`DIAJUKAN` → `DISETUJUI` / `DITOLAK`, `DISETUJUI` → `DIKEMBALIKAN`).
- **Transaksi Atomik (`prisma.$transaction`)**:
  - `POST /api/peminjaman/:id/setujui`: klaim status `DIAJUKAN` → kurangi stok semua item via `stok.service.ts` (rollback seluruh perubahan bila 1 item kurang) → tulis `AuditLog`.
  - `POST /api/peminjaman/:id/tolak`: klaim status `DIAJUKAN` → simpan `alasanTolak` → tulis `AuditLog` → hitung ulang `trustScore`.
  - `POST /api/peminjaman/:id/kembalikan`: klaim status `DISETUJUI` → tambah stok via `stok.service.ts` → tulis `AuditLog` → hitung ulang `trustScore`.
- **UI Admin**: `/admin/peminjaman` (search, filter status dari `/api/dropdown/status-peminjaman`, sort, pagination, serta **toggle Kanban Board** lewat `?view=kanban`) dan `/admin/peminjaman/:id` (detail item + stok real-time, aksi persetujuan/penolakan/pengembalian, riwayat audit).
- **Admin Kanban Board (P1)**: `/admin/peminjaman?view=kanban` — 4 kolom sesuai status; setiap geseran kartu memanggil endpoint transisi yang sama (`/setujui`, `/tolak`, `/kembalikan`), bukan jalur baru. Transisi ilegal diblokir di UI, dan penolakan memunculkan modal alasan.
- **Rencana Uji**: [`docs/test-plan.md`](docs/test-plan.md).

---

## 10. Katalog & Inventaris (Anggota A)

- **Model data hibrida**: `Alat.stokTotal` / `Alat.stokTersedia` adalah sumber kebenaran transaksi; `UnitAlat`
  hanya dipakai untuk alat `lacakUnit = true` (mis. ESP32, Arduino). Detail di [`docs/ERD.md`](docs/ERD.md).
- **CRUD Kategori**: `GET/POST/PUT/DELETE /api/kategori` — hapus ditolak `409 HAS_DEPENDENCIES` bila masih punya alat.
- **CRUD Alat**: `GET/POST/PUT/DELETE /api/alat` — daftar mendukung `search`, `kategoriId`, `lacakUnit`, `tersedia`,
  `sortBy` (`nama`, `stokTersedia`, `createdAt`), `sortOrder`, `page`, `limit`. Detail memuat pinout/datasheet/starter code.
- **Dropdown dari backend**: `/api/dropdown/kategori`, `/status-unit`, `/status-peminjaman`, `/alat`.
- **Smart Kit / bundling (P1, API-only)**: `GET/POST/PUT/DELETE /api/kit` dan `GET /api/kit/:id/ketersediaan?jumlah=2`.
  Kit adalah "resep" paket alat; `tersedia` dihitung dari `stokTersedia` tiap komponen. Halaman UI belum dibuat,
  jadi fitur ini didemokan lewat REST client (semua endpoint butuh login; ubah data hanya `ADMIN`).
- **UI**: `/kategori` (daftar + form), `/alat` (daftar dengan filter), `/alat/:id` (detail), `/alat/baru` & `/alat/:id/edit` (formulir).
- **Unit Tracking (P1)**: `GET/POST /api/alat/:id/unit`, `PUT` dan `DELETE /api/unit/:unitId`, serta
  `PATCH /api/unit/:unitId/status`. Khusus alat `lacakUnit = true`: `stokTotal` = jumlah semua unit dan
  `stokTersedia` = jumlah unit `READY`, dan setiap perubahan unit menyinkronkan stok dalam transaksi yang sama.
  Status `DIPINJAM` hanya diatur lewat persetujuan/pengembalian peminjaman. Di UI, daftar unit dan form tambah/ubah
  unit muncul di `/alat/:id` (tombol aksi hanya untuk admin).
- **P1 yang dikerjakan A**: (1) pinout/datasheet/starter code, (2) Smart Kit (API-only), ditambah Unit Tracking
  sebagai fitur ketiga.

---

## 11. Pengajuan & Penjadwalan User (Anggota B)

- **Endpoint user** (`requireAuth`, hanya data milik sendiri):
  - `GET /api/peminjaman/saya` — daftar pengajuan + filter `status`, sort, pagination.
  - `POST /api/peminjaman` — membuat pengajuan multi-item (`items[{ alatId, jumlah }]`), status awal `DIAJUKAN`.
  - `GET/PUT/DELETE /api/peminjaman/:id` — detail, ubah, dan batalkan pengajuan; hanya saat status `DIAJUKAN`.
- **Validasi backend**: jumlah tidak melebihi stok tersedia, `tanggalKembali >= tanggalPinjam`, dan item tidak duplikat
  (dijaga `@@unique([peminjamanId, alatId])`).
- **Booking Calendar (P1)**: `GET /api/peminjaman/ketersediaan?alatIds=..&tanggalPinjam=..&tanggalKembali=..`
  mengembalikan `sisaUntukRentang` dan `jadwalBentrok[]`, sehingga jadwal yang bertabrakan ditolak dari data tersimpan (`409 SCHEDULE_CONFLICT`);
  `GET /api/peminjaman/jadwal` menampilkan jadwal aktif per alat. Pada form pengajuan, pengecekan dilakukan otomatis saat tanggal/item berubah dan menampilkan slot yang sedang terpesan.
- **UI User & Keranjang (`CartContext`)**:
  - `/peminjaman/baru` & `/peminjaman/:id/edit` — keranjang persisten (`localStorage`), pemilih alat dari `/api/dropdown/alat?tersedia=true`, multi-item dengan jumlah berbeda, cegah duplikat, dan tampilkan error validasi per field dari API.
  - `/peminjaman/saya` — daftar pengajuan user dengan search, filter status (dari `/api/dropdown/status-peminjaman`), sort, pagination, serta aksi ubah/batalkan saat status masih `DIAJUKAN`.
  - `/peminjaman/:id` — halaman detail pengajuan beserta daftar alat dan tombol aksi pemilik.
  - Integrasi tombol **+ Keranjang** pada `/alat/:id` dan badge jumlah item keranjang pada `Navbar`.
- **Smart Compatibility & Voltage Guard (P1)**: mendeteksi pencampuran komponen 3.3V dan 5V (serta LED tanpa resistor) di keranjang secara otomatis, dilengkapi tombol 1-klik untuk menambahkan komponen pelengkap (`Logic Level Converter` / `Resistor`) dari katalog.
- **BOM Exporter (P1)**: mengekspor daftar komponen dari halaman `/peminjaman/:id` ke file **CSV** (UTF-8 BOM), **Markdown** (`.md`), atau salin tabel Markdown langsung ke clipboard untuk laporan praktikum/proposal proyek.
