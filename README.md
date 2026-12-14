# Proyek Akhir Pemrograman Web (ET234305)

Arsitektur dasar aplikasi web full-stack menggunakan **React TSX (Atomic Design) + React Router + Tailwind CSS**, **Express.js**, dan **Prisma ORM + PostgreSQL (NeonDB)**.

---

## 1. Analisis Singkat

- **Topik Aplikasi**: _(Isi setelah topik kelompok ditentukan)_
- **Pengguna Aplikasi**: _(Jelaskan siapa pengguna/aktor utama)_
- **Masalah yang Diselesaikan**: _(Jelaskan masalah utama)_
- **Hasil yang Ingin Dicapai**: _(Jelaskan outcome proses bisnis dari awal hingga akhir)_
- **Alur Status & Percabangan Keputusan** _(minimal 4 status & 1 percabangan)_:
  - `STATUS_1` → `STATUS_2` / `STATUS_ALTERNATIF` → `STATUS_AKHIR`
  - Tindakan yang diizinkan per status: _(lengkapi sesuai topik)_

---

## 2. Entity Relationship Diagram (ERD)

> Minimal 4 tabel: mencakup relasi **induk–detail**, minimal satu **many-to-many melalui tabel penghubung**, dan **tabel log aktivitas** untuk pencatatan transaksi.

```mermaid
erDiagram
    %% TODO: Lengkapi ERD sesuai schema.prisma setelah topik ditentukan
```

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

Rencana uji lengkap dan status verifikasi seluruh 16 skenario (T-C1 s.d. T-C16) ada di [`docs/test-plan.md`](docs/test-plan.md):

1. **Persetujuan Berhasil (Positive + Auth Negative — T-C1)**: [`docs/evidence/T-C1-approve-berhasil.md`](docs/evidence/T-C1-approve-berhasil.md) — `POST /api/peminjaman/:id/setujui` memperbarui status `DISETUJUI`, mengurangi `Alat.stokTersedia`, dan menulis `AuditLog` dalam satu `prisma.$transaction` (serta menolak `401` tanpa token & `403` untuk `USER`).
2. **Stok Tidak Cukup / Rollback (Negative — T-C2)**: [`docs/evidence/T-C2-stok-tidak-cukup-rollback.md`](docs/evidence/T-C2-stok-tidak-cukup-rollback.md) — salah satu item habis → `409 INSUFFICIENT_STOCK`, stok item lain tidak berubah, status tetap `DIAJUKAN`, dan `AuditLog` kosong.
3. **Permintaan Berulang / Idempotensi (Negative — T-C3)**: [`docs/evidence/T-C3-approve-ganda-idempotensi.md`](docs/evidence/T-C3-approve-ganda-idempotensi.md) — approve ganda berurutan & paralel menghasilkan `200` lalu `409 INVALID_STATUS_TRANSITION`, stok hanya berkurang 1 kali.
4. **Skenario Tambahan & Konsistensi Dashboard (T-C4 s.d. T-C16)**: [`docs/evidence/T-C4-T-C16-skenario-tambahan.md`](docs/evidence/T-C4-T-C16-skenario-tambahan.md) — validasi tolak/kembalikan, filter/pagination/sort, validasi Modul B (T-C14/T-C15), dan kesesuaian angka `GET /api/dashboard/ringkasan` dengan `count()` DB (T-C16).

---

## 6. Kontribusi Setiap Anggota (Kelompok 4 Mahasiswa)

| No | Nama | NRP | Peran & Kontribusi |
| -- | ---- | --- | ------------------ |
| 1  |      |     |                    |
| 2  |      |     |                    |
| 3  |      |     |                    |
| 4  |      |     |                    |

---

## 7. Tangkapan Layar Aplikasi

_(Tambahkan screenshot halaman daftar, detail, formulir, dan dashboard monitoring di sini)_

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
- **UI Admin**: `/admin/peminjaman` (search, filter status dari `/api/dropdown/status-peminjaman`, sort, pagination) dan `/admin/peminjaman/:id` (detail item + stok real-time, aksi persetujuan/penolakan/pengembalian, riwayat audit).
- **Rencana Uji**: [`docs/test-plan.md`](docs/test-plan.md).
