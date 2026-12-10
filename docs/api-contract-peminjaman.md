# API Contract — Modul Peminjaman (C)

Status: **usulan slice untuk digabung ke kontrak induk** · Pemilik: Anggota C · Pemilik kontrak induk: Anggota A

Dokumen ini hanya mencakup endpoint yang dimiliki C. Endpoint pembuatan pengajuan (keranjang) milik B, endpoint kategori/alat milik A, endpoint audit log milik D.

**Status implementasi:** sudah dibuat di `server/src/{routes,controllers,services}/peminjaman.*` (list, detail, approve, reject, return) memakai `stok.service.ts`. UI admin masih memakai mock sampai integrasi diuji dengan database seed.

---

## 1. Konvensi umum

- Base URL: `/api`
- Auth: header `Authorization: Bearer <jwt>` di semua endpoint di bawah.
- Envelope sukses (sesuai `shared/src/types/api.types.ts`):

```json
{ "success": true, "data": { }, "message": "opsional" }
```

- Envelope error:

```json
{
  "success": false,
  "error": { "code": "INSUFFICIENT_STOCK", "message": "Stok ESP32 tidak cukup", "details": { } }
}
```

- `details` hanya dikirim kalau ada informasi tambahan (mis. alat mana yang kurang).
- Semua tanggal memakai ISO 8601 UTC (`2026-12-10T03:00:00.000Z`).
- Endpoint admin memakai `requireAuth` + `requireRole('ADMIN')`.
- Query param yang tidak dikenal **diabaikan**, bukan error, agar UI tidak pecah.

## 2. `GET /api/peminjaman` — daftar pengajuan (ADMIN)

Query:

| Param | Tipe | Default | Aturan |
| --- | --- | --- | --- |
| `search` | string | – | Cocokkan ke `kode`, nama peminjam, atau email peminjam (case-insensitive) |
| `status` | enum | semua | `DIAJUKAN` \| `DISETUJUI` \| `DIKEMBALIKAN` \| `DITOLAK` |
| `late` | `true` | - | Hanya `DISETUJUI` yang lewat `tanggalKembali` |
| `sortBy` | enum | `createdAt` | Whitelist: `createdAt` \| `tanggalPinjam` \| `tanggalKembali` \| `peminjamNama` |
| `sortOrder` | enum | `desc` | `asc` \| `desc` |
| `page` | int | 1 | ≥ 1 |
| `limit` | int | 10 | 1–50 |

`sortBy` **wajib whitelist**: jangan pernah meneruskan nilai mentah ke `orderBy` Prisma.

Contoh respons:

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "clx...",
        "kode": "PJM-20261210-0001",
        "peminjamNama": "Rani",
        "peminjamEmail": "rani@lab.test",
        "status": "DIAJUKAN",
        "tanggalPinjam": "2026-12-11T00:00:00.000Z",
        "tanggalKembali": "2026-12-14T00:00:00.000Z",
        "jumlahItem": 2,
        "totalUnit": 3,
        "isLate": false,
        "createdAt": "2026-12-10T02:11:00.000Z"
      }
    ],
    "pagination": { "page": 1, "limit": 10, "total": 24, "totalPages": 3 }
  }
}
```

`items` tidak memuat detail alat (hemat payload). Detail diambil lewat endpoint berikut.

## 3. `GET /api/peminjaman/:id` — detail pengajuan

Akses: `ADMIN` boleh semua; `USER` hanya miliknya (selain itu `403 FORBIDDEN`).

```json
{
  "success": true,
  "data": {
    "id": "clx...",
    "kode": "PJM-20261210-0001",
    "peminjamNama": "Rani",
    "peminjamEmail": "rani@lab.test",
    "status": "DIAJUKAN",
    "tanggalPinjam": "2026-12-11T00:00:00.000Z",
    "tanggalKembali": "2026-12-14T00:00:00.000Z",
    "dikembalikanPada": null,
    "keperluan": "Untuk praktikum IoT",
    "alasanTolak": null,
    "diprosesOleh": null,
    "isLate": false,
    "items": [
      {
        "id": "cld...",
        "alatId": "cla...",
        "alatNama": "ESP32 DevKit",
        "kodeAlat": "ESP32-01",
        "jumlah": 2,
        "stokTersedia": 5
      }
    ],
    "riwayat": [
      { "id": "clr...", "at": "2026-12-10T02:11:00.000Z", "oleh": "Rani", "aksi": "DIAJUKAN", "catatan": null }
    ]
  }
}
```

`stokTersedia` adalah stok **saat ini**, dipakai UI untuk menonaktifkan tombol Setujui bila sudah tidak cukup.

`kode` adalah field tampilan, bukan kolom di schema saat ini (`Peminjaman` hanya punya `kodeVerifikasi` UUID). Backend boleh menurunkannya saat mapping (mis. `PJM-<yyyymmdd>-<4 karakter id>`) atau A menambah kolom `kode String @unique`. `search` harus mencocokkan field `kode` hasil turunan ini.

## 4. Aksi transisi status

### 4.1 `POST /api/peminjaman/:id/approve` (ADMIN)

Body: kosong (`{}` atau tanpa body).

- `200` → `data` = detail terbaru dengan `status: "DISETUJUI"`.
- `409 INVALID_STATUS_TRANSITION` → sudah diproses / bukan `DIAJUKAN`.
- `409 INSUFFICIENT_STOCK` → `details`:

```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Stok ESP32 DevKit tidak cukup",
    "details": { "alatId": "cla...", "diminta": 2, "tersedia": 1 }
  }
}
```

### 4.2 `POST /api/peminjaman/:id/reject` (ADMIN)

```json
{ "alasan": "Alat dipakai untuk praktikum lain pada tanggal tersebut" }
```

- `200` → `status: "DITOLAK"`, `alasanTolak` terisi.
- `400 REJECTION_REASON_REQUIRED` → `alasan` kosong atau < 5 karakter.
- `409 INVALID_STATUS_TRANSITION`.

### 4.3 `POST /api/peminjaman/:id/return` (ADMIN)

Body: kosong.

- `200` → `status: "DIKEMBALIKAN"`, `dikembalikanPada` terisi, stok naik.
- `409 INVALID_STATUS_TRANSITION` → bukan `DISETUJUI`.

## 5. Endpoint pendukung (milik pihak lain, tetapi dibutuhkan C)

| Endpoint | Pemilik | Dipakai untuk |
| --- | --- | --- |
| `GET /api/peminjaman/options/status` | C | Isi dropdown filter status |
| `GET /api/audit-logs?entity=Peminjaman&entityId=:id` | D | Tab "Riwayat" di halaman detail |
| `POST /api/peminjaman` (buat pengajuan) | B | Sumber data transaksi |
| `GET /api/alat/:id` | A | Cek stok sebelum menyetujui (opsional, stok sudah ada di detail) |

## 6. Pemetaan error ke UI

| Kondisi | Yang ditampilkan |
| --- | --- |
| `401` | Redirect ke `/login` (clear token) |
| `403` | Banner "Anda tidak memiliki akses" |
| `404` | Halaman detail → `EmptyState` "Pengajuan tidak ditemukan" |
| `409 INVALID_STATUS_TRANSITION` | Banner kuning "Pengajuan sudah diproses. Muat ulang data." + auto-refetch |
| `409 INSUFFICIENT_STOCK` | Banner merah berisi nama alat + sisa stok dari `details` |
| `500` | Banner merah generik + tombol "Coba lagi" |
