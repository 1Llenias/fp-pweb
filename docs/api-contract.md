# API Contract: Manajemen Peminjaman Alat IoT

**Status: DRAFT v3.** Disusun A mengikuti fondasi D (`AppError`, `sendSuccess`, `error.middleware`, `api.types.ts`).
Bagian yang sudah disepakati tidak diubah tanpa memberi tahu grup; perubahan lewat PR ke file ini.

**Perubahan dari v2**
- Path peminjaman **disatukan di `/peminjaman`** (sebelumnya `/pengajuan` untuk B dan `/admin/peminjaman` untuk C),
  dengan pembagian kepemilikan rute yang tidak saling tumpang tindih (bagian 7).
- Bagian Alat dilengkapi tabel field, aturan stok, dan filter `tersedia`.
- Ditambahkan tabel tindakan yang diizinkan per status, serta tanda tangan `logAudit()`.

Tipe TypeScript kontrak ini ada di `@fp-pweb/shared`.

## 1. Konvensi umum

| Hal | Aturan |
|---|---|
| Base URL | `http://localhost:5000/api` |
| Format | JSON, nama field `camelCase` (sama dengan skema Prisma) |
| ID | String (`cuid`), mengikuti `User.id` |
| Tanggal | String ISO 8601 UTC, contoh `2026-12-09T03:00:00.000Z` |
| Auth | Header `Authorization: Bearer <token>` dari `POST /auth/login` |
| Kolom "Akses" | `USER` = semua user yang sudah login, `ADMIN` = hanya admin, `-` = publik |

## 2. Format response

Sukses (dibuat oleh `sendSuccess`, status `201` untuk pembuatan data baru):
```json
{ "success": true, "data": { "id": "clx1...", "nama": "ESP32 DevKit" }, "message": "opsional" }
```

Sukses (list): `data` berisi `items` dan `pagination` (tipe `PaginatedResponse<T>`):
```json
{
  "success": true,
  "data": {
    "items": [ { "id": "clx1...", "nama": "ESP32 DevKit" } ],
    "pagination": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 }
  }
}
```

Dropdown: `data` berupa array `SelectOption` (`{ value, label }`).

Error (dibuat oleh `errorHandler`):
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Data tidak valid",
    "details": { "stokTotal": "Harus berupa angka >= 0" }
  }
}
```
Untuk `VALIDATION_ERROR`, `details` adalah peta `namaField -> pesan` yang bisa langsung ditampilkan di bawah
input formulir. Untuk field di dalam array dipakai kunci bertitik, contoh `items.0.jumlah`.

## 3. Status HTTP dan kode error

| HTTP | `error.code` | Dipakai untuk |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Input tidak lolos validasi, atau parameter query tidak valid (misal `sortBy` di luar whitelist) |
| 401 | `UNAUTHENTICATED` | Belum login / token tidak valid |
| 403 | `FORBIDDEN` | Role tidak berhak |
| 404 | `NOT_FOUND`, `ROUTE_NOT_FOUND` | Data atau route tidak ada. Data milik user lain juga dijawab 404 (bukan 403) agar keberadaannya tidak bocor |
| 409 | `CONFLICT` | Nilai unik sudah ada (nama kategori, nama alat, kode unit), atau data diubah proses lain |
| 409 | `HAS_DEPENDENCIES` | Data masih dipakai sehingga tidak bisa dihapus |
| 409 | `INSUFFICIENT_STOCK` | Stok tidak cukup saat persetujuan |
| 409 | `INVALID_STATUS_TRANSITION` | Perpindahan status tidak valid, termasuk aksi ganda (misal menyetujui pengajuan yang sudah disetujui) |
| 409 | `SCHEDULE_CONFLICT` | Jadwal peminjaman bentrok |
| 500 | `INTERNAL_SERVER_ERROR` | Kesalahan tak terduga |
| 503 | `DATABASE_UNAVAILABLE` | Database tidak terjangkau |

Kode error auth buatan D (`EMAIL_REQUIRED`, `WEAK_PASSWORD`, `INVALID_CREDENTIALS`, `EMAIL_TAKEN`, dst.)
tetap berlaku apa adanya. Pesan (`message`) berbahasa Indonesia, kode berbahasa Inggris.
Daftar konstanta ada di `ErrorCodes` (`@fp-pweb/shared`).

## 4. Query standar untuk endpoint list

| Parameter | Default | Keterangan |
|---|---|---|
| `page` | `1` | Mulai dari 1 |
| `limit` | `10` | Maksimal `100` |
| `search` | kosong | Pencarian teks; kolom yang dicari ditentukan per endpoint |
| `sortBy` | per endpoint | Hanya kolom whitelist; nilai lain -> `400 VALIDATION_ERROR` |
| `sortOrder` | per endpoint | `asc` atau `desc` |

Filter memakai **nama parameter sendiri** per endpoint (`kategoriId`, `status`, ...). Field `filter`
pada `ListQueryParams` dicadangkan dan tidak dipakai. Nilai boolean di query string ditulis `true` atau `false`.
Helper server: `parseListQuery()` dan `buildPaginated()` di `server/src/utils/listQuery.ts`.

## 5. Enum, status, dan alur

| Enum | Nilai |
|---|---|
| `Role` | `ADMIN`, `USER` |
| `StatusPeminjaman` | `DIAJUKAN`, `DISETUJUI`, `DITOLAK`, `DIKEMBALIKAN` |
| `StatusUnit` | `READY`, `DIPINJAM`, `MAINTENANCE`, `RUSAK` |

**Overdue tidak disimpan.** Peminjaman dianggap overdue jika `status = DISETUJUI` dan
`tanggalKembali < sekarang`. Gunakan `isOverdue()` dari `@fp-pweb/shared` di server maupun client.

**Alur status** (pemilik: C): `DIAJUKAN -> DISETUJUI -> DIKEMBALIKAN` dan `DIAJUKAN -> DITOLAK`.
Perpindahan lain ditolak dengan `409 INVALID_STATUS_TRANSITION`.

**Tindakan yang diizinkan per status** (usulan A, C sebagai pemilik alur silakan mengoreksi):

| Status | Pemilik pengajuan (USER) | ADMIN |
|---|---|---|
| `DIAJUKAN` | lihat, ubah, batalkan | lihat, setujui, tolak |
| `DISETUJUI` | lihat | lihat, kembalikan |
| `DITOLAK` | lihat | lihat |
| `DIKEMBALIKAN` | lihat | lihat |

## 6. Endpoint

### 6.1 Sistem dan auth (D, sudah ada)
| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/health` | - | Status server dan database |
| POST | `/auth/register` | - | Body `RegisterRequest` -> `AuthResponse` |
| POST | `/auth/login` | - | Body `LoginRequest` -> `AuthResponse` |
| GET | `/auth/me` | USER | User yang sedang login |

### 6.2 Katalog dan stok (A)

**Kategori**

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/kategori` | USER | List. `search` (nama), `sortBy` (`nama`, `createdAt`), `sortOrder`, `page`, `limit`. Tiap item memuat `jumlahAlat` |
| GET | `/kategori/:id` | USER | Detail |
| POST | `/kategori` | ADMIN | `409 CONFLICT` jika nama sudah ada (tidak peka huruf besar/kecil) |
| PUT | `/kategori/:id` | ADMIN | |
| DELETE | `/kategori/:id` | ADMIN | `409 HAS_DEPENDENCIES` jika masih punya alat |

**Alat**

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/alat` | USER | List. `search` (nama), `kategoriId`, `lacakUnit`, `tersedia`, `sortBy` (`nama`, `stokTersedia`, `createdAt`), `sortOrder`, `page`, `limit` |
| GET | `/alat/:id` | USER | Detail termasuk `kategori` dan kolom pinout/datasheet/starter code |
| POST | `/alat` | ADMIN | Body `AlatInput` (tabel di bawah). `201` |
| PUT | `/alat/:id` | ADMIN | Penggantian penuh, body `AlatInput` |
| DELETE | `/alat/:id` | ADMIN | `409 HAS_DEPENDENCIES` jika pernah dipinjam atau dipakai di kit |

Filter `tersedia=true` hanya menampilkan alat dengan `stokTersedia > 0` (untuk pemilih alat di keranjang).

Field `AlatInput` (body POST dan PUT):

| Field | Tipe | Wajib | Aturan |
|---|---|---|---|
| `nama` | string | ya | 1-150 karakter, unik (tidak peka huruf besar/kecil), `409 CONFLICT` jika kembar |
| `kategoriId` | string | ya | Harus ada, jika tidak `400` dengan `details.kategoriId` |
| `deskripsi` | string atau null | tidak | Maks 1000 karakter |
| `stokTotal` | integer | tidak (default 0) | 0 sampai 1.000.000 |
| `stokTersedia` | integer | tidak | **Hanya dipakai di POST**, default = `stokTotal`, tidak boleh melebihi `stokTotal`. Diabaikan di PUT |
| `lacakUnit` | boolean | tidak (default false) | **Tidak dapat diubah setelah alat dibuat** |
| `lokasi` | string atau null | tidak | Maks 100 karakter (rak/laci) |
| `voltage` | number atau null | tidak | Lebih dari 0, dalam Volt |
| `hargaGanti` | integer atau null | tidak | >= 0, dalam Rupiah |
| `bolehAutoApprove` | boolean | tidak (default false) | Untuk fitur Auto-Approve (D) |
| `pinoutUrl`, `datasheetUrl` | string atau null | tidak | Harus diawali `http://` atau `https://`, maks 500 karakter |
| `starterCodeArduino`, `starterCodePlatformio` | string atau null | tidak | Maks 20.000 karakter |

Respons memuat semua field di atas ditambah `id`, `kategori { id, nama }`, `createdAt`, `updatedAt`.

**Aturan stok alat**
- **Alat bulk** (`lacakUnit = false`): PUT dengan `stokTotal` baru menghitung ulang `stokTersedia` dengan
  mempertahankan jumlah yang sedang tidak tersedia (`stokTotal - stokTersedia`). `stokTotal` baru yang lebih kecil dari
  jumlah itu -> `409 CONFLICT` dengan `details.stokTotal`. Perubahan stok dan data lain terjadi dalam satu transaksi.
- **Alat berunit** (`lacakUnit = true`): stok dihitung dari daftar unit. `stokTotal` dan `stokTersedia` tidak boleh diisi
  manual (`400` dengan `details.stokTotal`).
- **Aturan untuk semua modul:** jangan menulis `Alat.stokTersedia` langsung. Gunakan fungsi di
  `server/src/services/stok.service.ts` (`kurangiStok`, `tambahStok`, `cariKekuranganStok`, `ubahStokTotal`).

**Unit** (Unit Tracking, P1)

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/alat/:id/unit` | USER | Daftar unit milik alat |
| POST | `/alat/:id/unit` | ADMIN | Tambah unit; `409 CONFLICT` jika `kode` sudah ada |
| PUT | `/unit/:unitId` | ADMIN | Ubah kode / catatan kondisi |
| PATCH | `/unit/:unitId/status` | ADMIN | Ubah `StatusUnit`; stok tersedia ikut disinkronkan |
| DELETE | `/unit/:unitId` | ADMIN | Hapus unit; `409 INVALID_STATUS_TRANSITION` jika sedang `DIPINJAM` atau pernah dipinjam |

Status `DIPINJAM` tidak dapat diset manual lewat `PATCH`; status itu hanya diatur oleh persetujuan dan
pengembalian peminjaman agar `stokTersedia` dan jumlah unit `READY` tetap sama.

**Kit** (Smart Kit, P1)

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/kit` | USER | List. `search` (nama), `sortBy` (`nama`, `createdAt`), `sortOrder`, `page`, `limit` |
| GET | `/kit/:id` | USER | Detail kit beserta item dan `tersedia` |
| GET | `/kit/:id/ketersediaan` | USER | `KitKetersediaan`; opsional `jumlah` (jumlah paket, default 1) |
| POST / PUT / DELETE | `/kit`, `/kit/:id` | ADMIN | CRUD kit; `POST` mengembalikan `201` |

**Dropdown** (semua mengembalikan `SelectOption[]`, urut berdasarkan label)

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/dropdown/kategori` | USER | `value` = id kategori |
| GET | `/dropdown/status-unit` | USER | `value` = `READY`, `DIPINJAM`, `MAINTENANCE`, `RUSAK` |
| GET | `/dropdown/status-peminjaman` | USER | `value` = `DIAJUKAN`, `DISETUJUI`, `DITOLAK`, `DIKEMBALIKAN` |
| GET | `/dropdown/alat` | USER | Opsional `kategoriId`, `lacakUnit`, `tersedia=true` |

### 6.3 Peminjaman (B dan C)

Satu sumber daya `/peminjaman`. Respons detail dan list memakai tipe `Peminjaman` (memuat `user` dan
`detail[]` dengan `alat { id, nama }`).

| Method | Path | Akses | Pemilik | Keterangan |
|---|---|---|---|---|
| GET | `/peminjaman/saya` | USER | B | Pengajuan milik user yang login. Filter `status`; `sortBy` (`createdAt`, `tanggalPinjam`, `tanggalKembali`), default `createdAt` `desc` |
| POST | `/peminjaman` | USER | B | Body `PeminjamanInput`. `201`, status awal `DIAJUKAN` |
| GET | `/peminjaman/:id` | USER | B | Detail. USER hanya miliknya (milik orang lain -> `404`), ADMIN boleh semua |
| PUT | `/peminjaman/:id` | USER | B | Ubah pengajuan sendiri, hanya saat `DIAJUKAN` |
| DELETE | `/peminjaman/:id` | USER | B | Batalkan pengajuan sendiri, hanya saat `DIAJUKAN` |
| GET | `/peminjaman` | ADMIN | C | Semua pengajuan. `search` (nama atau email peminjam, keperluan), `status`, `userId`, `sortBy` (`createdAt`, `tanggalPinjam`, `tanggalKembali`, `status`), `sortOrder`, `page`, `limit` |
| POST | `/peminjaman/:id/setujui` | ADMIN | C | Transaksi: cek status, cek stok, kurangi stok, ubah status, tulis audit log |
| POST | `/peminjaman/:id/tolak` | ADMIN | C | Body `TolakPeminjamanInput` (`{ alasanTolak }`, wajib) |
| POST | `/peminjaman/:id/kembalikan` | ADMIN | C | Transaksi: stok bertambah sesuai jumlah dipinjam, tulis audit log |

Body `POST /peminjaman` (`PeminjamanInput`):
```json
{
  "tanggalPinjam": "2026-12-15T08:00:00.000Z",
  "tanggalKembali": "2026-12-22T08:00:00.000Z",
  "keperluan": "Proyek monitoring suhu",
  "items": [ { "alatId": "clx...", "jumlah": 2 } ]
}
```

Aturan validasi pembuatan dan perubahan pengajuan (B). Semuanya `400 VALIDATION_ERROR` dengan `details`:
- `items` minimal 1; `jumlah` bilangan bulat >= 1; `alatId` tidak boleh duplikat (`items.<i>.alatId`).
- `tanggalKembali` tidak boleh sebelum `tanggalPinjam`; `tanggalPinjam` tidak boleh di masa lalu.
- `alatId` harus ada (`items.<i>.alatId`); `jumlah` tidak boleh melebihi stok tersedia saat diajukan
  (`items.<i>.jumlah`). Gunakan `cariKekuranganStok()`. Stok **tidak dikunci** saat pengajuan.

Aturan persetujuan (C):
- Stok dicek ulang dan dikurangi di dalam transaksi dengan `kurangiStok()`. Stok tidak cukup ->
  `409 INSUFFICIENT_STOCK`, status tetap `DIAJUKAN`, stok semua alat tidak berubah (rollback).
- Status bukan `DIAJUKAN` -> `409 INVALID_STATUS_TRANSITION`, tanpa mengubah data (cegah persetujuan ganda).
- Pengembalian hanya untuk `DISETUJUI`; stok bertambah dengan `tambahStok()` sesuai `DetailPeminjaman.jumlah`.

### 6.4 Audit dan dashboard (D)

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/audit-log` | ADMIN | List. `search`, `entitas`, `aksi`, `page`, `limit` |
| GET | `/dashboard/ringkasan` | ADMIN | Jumlah per status dan per kategori, dihitung dari seluruh data (agregat DB) |
| GET | `/trust` | ADMIN | Daftar user + trust score dan rincian riwayat |
| GET | `/trust/saya` | USER | Trust score milik user yang login |
| POST | `/trust/:userId/hitung-ulang` | ADMIN | Hitung ulang trust score dari seluruh riwayat |
| POST | `/trust/evaluasi` | ADMIN | Body `{ userId, items: [{ alatId, jumlah }] }` -> `AutoApproveDecision` |
| GET | `/reminder/terlambat` | ADMIN | Peminjaman `DISETUJUI` yang melewati `tanggalKembali` |
| POST | `/reminder/jalankan` | ADMIN | Jalankan overdue reminder sekarang (Discord webhook / log) |

Fungsi trust score (dipakai B/C):
```ts
recomputeTrustScore(tx, userId)                  // panggil setelah pengembalian, di dalam transaksi
evaluateAutoApprove(tx, { userId, items })       // -> { allowed, skor, rincian, alasan[] }
```

Fungsi pencatat audit (dipakai A, B, C di dalam transaksi masing-masing):
```ts
logAudit(tx: Prisma.TransactionClient, input: {
  userId?: string | null;
  aksi: string;          // KONVENSI: ENTITAS_KEJADIAN, contoh PEMINJAMAN_DISETUJUI, STOK_DIUBAH, ALAT_DIBUAT
  entitas: string;       // nama model, contoh 'Peminjaman', 'Alat'
  entitasId: string;
  dataSebelum?: unknown; // objek JSON
  dataSesudah?: unknown;
  alasan?: string | null;
}): Promise<void>
```

## 7. Aturan lintas modul

1. **Kepemilikan rute `/peminjaman` tidak tumpang tindih.** B memiliki `GET /saya`, `POST /`, `GET /:id`,
   `PUT /:id`, `DELETE /:id`. C memiliki `GET /` (admin), `POST /:id/setujui`, `/tolak`, `/kembalikan`.
   C **tidak** membuat `GET /:id`; pakai punya B (ADMIN boleh melihat semua).
2. **Urutan rute.** Di router B, `GET /saya` didaftarkan **sebelum** `GET /:id`. Router B dan router C boleh
   dipasang di prefix yang sama (`apiRouter.use('/peminjaman', ...)`) karena kombinasi method dan path-nya tidak bentrok.
3. **Stok hanya lewat `stok.service`.** Tidak ada modul yang menulis `Alat.stokTersedia` langsung.
4. **Audit.** Setiap aksi yang mengubah stok atau status memanggil `logAudit(tx, ...)` di dalam
   `prisma.$transaction` yang sama.
5. **Admin saja.** Rute admin memakai `requireAuth` lalu `requireRole('ADMIN')` di server, dan `AdminRoute` di klien.