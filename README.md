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
│       ├── pages/           # Halaman route (HomePage, NotFoundPage, dll.)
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
│       ├── middlewares/     # Penanganan error terpusat & 404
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

1. **Alur Berhasil**: _(Isi bukti jalannya proses utama melalui antarmuka hingga data tersimpan di NeonDB)_
2. **Positive Case & Negative Case**: _(Isi skenario valid dan skenario penolakan aturan bisnis / transaksi rollback)_
3. **Konsistensi Dashboard**: _(Isi bukti bahwa ringkasan dashboard sesuai dengan seluruh data yang memenuhi filter)_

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

## 8. Dokumentasi Teknis Modul

- [`docs/state-machine.md`](docs/state-machine.md) — status, matriks transisi, dan tabel tindakan yang diizinkan per status (modul C).
- [`docs/schema-proposal-c.md`](docs/schema-proposal-c.md) — usulan model stok dan blok Prisma untuk `Peminjaman`, `DetailPeminjaman`, `AuditLog` (modul C → A).
- [`docs/api-contract-peminjaman.md`](docs/api-contract-peminjaman.md) — endpoint, query param, format respons, dan kode error modul peminjaman (modul C → A).
- [`docs/test-plan.md`](docs/test-plan.md) — skenario uji positive/negative dan format bukti.

