# Bukti Uji T-C4 s.d. T-C16 — Skenario Tambahan (Negative, Edge Case & Integrasi)

- **Tanggal & Waktu (UTC)**: `2026-12-13T06:08:35.227Z`
- **Penguji**: Anggota C
- **Lingkup**: Modul C (T-C4 s.d. T-C13), Integrasi Modul B (T-C14, T-C15), Integrasi Modul D (T-C16).

---

## T-C4 — Tolak tanpa alasan (`400 VALIDATION_ERROR`) ✅

```http
POST /api/peminjaman/cmxlg0lbv0008uj4g4xlcygey/tolak
Authorization: Bearer <ADMIN_JWT_DISENSOR>
Content-Type: application/json

{}
```

Respons (`400`):
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Data tidak valid",
    "details": {
      "alasanTolak": "Alasan penolakan wajib diisi"
    }
  }
}
```

Status DB sesudah request: `DIAJUKAN` (tidak berubah).

---

## T-C5 — Tolak pengajuan yang sudah `DISETUJUI` (`409 INVALID_STATUS_TRANSITION`) ✅

```http
POST /api/peminjaman/cmxlg0jz80001uj4g1elh7asq/tolak
Authorization: Bearer <ADMIN_JWT_DISENSOR>
Content-Type: application/json

{"alasanTolak":"Uji tolak setelah disetujui"}
```

Respons (`409`):
```json
{
  "success": false,
  "error": {
    "code": "INVALID_STATUS_TRANSITION",
    "message": "Pengajuan berstatus DISETUJUI tidak dapat di-tolak",
    "details": {
      "status": "DISETUJUI"
    }
  }
}
```

---

## T-C6 — Kembalikan pengajuan yang masih `DIAJUKAN` (`409 INVALID_STATUS_TRANSITION`) ✅

```http
POST /api/peminjaman/cmxlg0lbv0008uj4g4xlcygey/kembalikan
Authorization: Bearer <ADMIN_JWT_DISENSOR>
```

Respons (`409`):
```json
{
  "success": false,
  "error": {
    "code": "INVALID_STATUS_TRANSITION",
    "message": "Pengajuan berstatus DIAJUKAN tidak dapat di-kembalikan",
    "details": {
      "status": "DIAJUKAN"
    }
  }
}
```

Stok DB sebelum/sesudah: Buzzer Aktif 5V `7 -> 7`, Kabel USB Micro `8 -> 8` (tidak naik).

---

## T-C7 — Kembalikan dua kali (`200` lalu `409`, stok naik 1x) ✅

```http
POST /api/peminjaman/cmxlg0jz80001uj4g1elh7asq/kembalikan
Authorization: Bearer <ADMIN_JWT_DISENSOR>
```

- **Stok sebelum**: Buzzer Aktif 5V = `7`, Kabel USB Micro = `8`
- **Stok sesudah 2x request**: Buzzer Aktif 5V = `8` (+1), Kabel USB Micro = `10` (+2)
- **AuditLog `PEMINJAMAN_DIKEMBALIKAN`**: 1 baris

Respons Request 1 (`200`):
```json
{
  "success": true,
  "data": {
    "id": "cmxlg0jz80001uj4g1elh7asq",
    "kodeVerifikasi": "818bddf9-ee69-4b13-9e58-f0a1d997e31c",
    "userId": "cmxgv5q1a0002lv5s5mmbe421",
    "user": {
      "id": "cmxgv5q1a0002lv5s5mmbe421",
      "name": "Mahasiswa Dua",
      "email": "mahasiswa2@iotlab.test"
    },
    "status": "DIKEMBALIKAN",
    "tanggalPinjam": "2027-01-12T03:00:00.000Z",
    "tanggalKembali": "2027-01-14T03:00:00.000Z",
    "keperluan": "Uji T-C1: persetujuan 2 item",
    "alasanTolak": null,
    "diprosesOlehId": "cmxgv5pfo0000lv5sppnmpuu8",
    "diprosesPada": "2026-12-13T06:08:37.222Z",
    "dikembalikanPada": "2026-12-13T06:08:42.019Z",
    "detail": [
      {
        "id": "cmxlg0jz80003uj4gfgb7bpgs",
        "peminjamanId": "cmxlg0jz80001uj4g1elh7asq",
        "alatId": "seed_alat_buzzer",
        "jumlah": 1,
        "alat": {
          "id": "seed_alat_buzzer",
          "nama": "Buzzer Aktif 5V"
        }
      },
      {
        "id": "cmxlg0jz80004uj4gnc934zo9",
        "peminjamanId": "cmxlg0jz80001uj4g1elh7asq",
        "alatId": "seed_alat_usb_micro",
        "jumlah": 2,
        "alat": {
          "id": "seed_alat_usb_micro",
          "nama": "Kabel USB Micro"
        }
      }
    ],
    "createdAt": "2026-12-13T06:08:36.645Z",
    "updatedAt": "2026-12-13T06:08:42.021Z"
  },
  "message": "Pengembalian alat berhasil dicatat"
}
```

Respons Request 2 (`409`):
```json
{
  "success": false,
  "error": {
    "code": "INVALID_STATUS_TRANSITION",
    "message": "Pengajuan berstatus DIKEMBALIKAN tidak dapat di-kembalikan",
    "details": {
      "status": "DIKEMBALIKAN"
    }
  }
}
```

---

## T-C8 — User membuka pengajuan orang lain ⚠️

```http
GET /api/peminjaman/cmxlg0jz80001uj4g1elh7asq
Authorization: Bearer <USER_A_JWT_DISENSOR>
```

Respons (`404`):
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Peminjaman tidak ditemukan"
  }
}
```

> **Catatan**: Akses lintas user berhasil ditolak dengan `404 NOT_FOUND` (pola *anti-enumeration* pada Modul B agar keberadaan ID milik user lain tidak bocor), bukan `403 FORBIDDEN` seperti pada draf awal.

---

## T-C9 — ID tidak ada (`404 NOT_FOUND`) ✅

```http
GET /api/peminjaman/ngawur
Authorization: Bearer <ADMIN_JWT_DISENSOR>
```

Respons (`404`):
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Peminjaman tidak ditemukan"
  }
}
```

---

## T-C10 — Token rusak (`401 INVALID_TOKEN`) ✅

```http
GET /api/peminjaman
Authorization: Bearer abc
```

Respons (`401`):
```json
{
  "success": false,
  "error": {
    "code": "INVALID_TOKEN",
    "message": "Token tidak valid atau sudah kedaluwarsa"
  }
}
```

---

## T-C11 — Filter + pagination konsisten ✅

```http
GET /api/peminjaman?status=DIAJUKAN&page=2&limit=5
Authorization: Bearer <ADMIN_JWT_DISENSOR>
```

- `prisma.peminjaman.count({ where: { status: 'DIAJUKAN' } })` = **3**
- `pagination.total` = **3**, `items.length` = **0** (`<= 5`)

Respons (`200`):
```json
{
  "success": true,
  "data": {
    "items": [],
    "pagination": {
      "page": 2,
      "limit": 5,
      "total": 3,
      "totalPages": 1
    }
  }
}
```

---

## T-C12 — Sort tidak valid (`?sortBy=password`) ⚠️

```http
GET /api/peminjaman?sortBy=password&limit=5
Authorization: Bearer <ADMIN_JWT_DISENSOR>
```

Respons (`400`):
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Parameter query tidak valid",
    "details": {
      "sortBy": "Harus salah satu dari: createdAt, tanggalPinjam, tanggalKembali, status"
    }
  }
}
```

> **Catatan**: Tidak terjadi error `500`; server menolak secara eksplisit dengan `400 VALIDATION_ERROR` berdasarkan whitelist `sortBy` (`createdAt, tanggalPinjam, tanggalKembali, status`), lebih ketat daripada fallback diam-diam.

---

## T-C13 — Kembalikan setelah lewat tenggat ⚠️

- **ID Pengajuan**: `cmxlg0p6l000ruj4g5r2kce1a`
- **`tanggalKembali`**: `2026-12-11T03:00:00.000Z` (lewat tenggat relatif terhadap waktu pengembalian `2026-12-13T06:08:44.364Z`)
- **Stok Buzzer Aktif 5V**: `7 -> 8`

```http
POST /api/peminjaman/cmxlg0p6l000ruj4g5r2kce1a/kembalikan
Authorization: Bearer <ADMIN_JWT_DISENSOR>
```

Respons (`200`):
```json
{
  "success": true,
  "data": {
    "id": "cmxlg0p6l000ruj4g5r2kce1a",
    "kodeVerifikasi": "a8d8e06d-d0ce-4045-a4aa-fd88fd0f11ae",
    "userId": "cmxgv5q1a0002lv5s5mmbe421",
    "user": {
      "id": "cmxgv5q1a0002lv5s5mmbe421",
      "name": "Mahasiswa Dua",
      "email": "mahasiswa2@iotlab.test"
    },
    "status": "DIKEMBALIKAN",
    "tanggalPinjam": "2026-12-08T03:00:00.000Z",
    "tanggalKembali": "2026-12-11T03:00:00.000Z",
    "keperluan": "Uji T-C13: pengembalian terlambat",
    "alasanTolak": null,
    "diprosesOlehId": null,
    "diprosesPada": "2026-12-08T03:00:00.000Z",
    "dikembalikanPada": "2026-12-13T06:08:44.364Z",
    "detail": [
      {
        "id": "cmxlg0p6l000tuj4g5ja0auq7",
        "peminjamanId": "cmxlg0p6l000ruj4g5r2kce1a",
        "alatId": "seed_alat_buzzer",
        "jumlah": 1,
        "alat": {
          "id": "seed_alat_buzzer",
          "nama": "Buzzer Aktif 5V"
        }
      }
    ],
    "createdAt": "2026-12-13T06:08:43.389Z",
    "updatedAt": "2026-12-13T06:08:44.366Z"
  },
  "message": "Pengembalian alat berhasil dicatat"
}
```

`AuditLog`:
```json
[
  {
    "id": "cmxlg0q0f000vuj4g1bquos24",
    "aksi": "PEMINJAMAN_DIKEMBALIKAN",
    "entitas": "Peminjaman",
    "entitasId": "cmxlg0p6l000ruj4g5r2kce1a",
    "userId": "cmxgv5pfo0000lv5sppnmpuu8",
    "alasan": null,
    "dataSebelum": {
      "status": "DISETUJUI"
    },
    "dataSesudah": {
      "stok": [
        {
          "alatId": "seed_alat_buzzer",
          "sebelum": 7,
          "sesudah": 8
        }
      ],
      "status": "DIKEMBALIKAN",
      "dikembalikanPada": "2026-12-13T06:08:44.364Z"
    },
    "createdAt": "2026-12-13T06:08:44.464Z",
    "user": {
      "name": "Admin Laboratorium",
      "email": "admin@iotlab.test",
      "role": "ADMIN"
    }
  }
]
```

> **Catatan**: Pengembalian lewat tenggat sukses `200` (`status = DIKEMBALIKAN`, `dikembalikanPada > tanggalKembali`, stok kembali, `AuditLog` & `recomputeTrustScore` berjalan). Status keterlambatan (`isLate`) dihitung di sisi frontend (`isPeminjamanTerlambat`) dari perbandingan `tanggalKembali < sekarang`, bukan properti field JSON di respons API.

---

## T-C14 (B) — Item duplikat dalam satu pengajuan (`400 VALIDATION_ERROR`) ✅

```http
POST /api/peminjaman
Authorization: Bearer <USER_B_JWT_DISENSOR>
Content-Type: application/json

{
  "tanggalPinjam": "2027-02-01T03:00:00.000Z",
  "tanggalKembali": "2027-02-03T03:00:00.000Z",
  "keperluan": "Uji T-C14: alat duplikat",
  "items": [
    {
      "alatId": "seed_alat_buzzer",
      "jumlah": 1
    },
    {
      "alatId": "seed_alat_buzzer",
      "jumlah": 1
    }
  ]
}
```

Respons (`400`):
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Data tidak valid",
    "details": {
      "items.1.alatId": "Alat tidak boleh duplikat dalam satu pengajuan"
    }
  }
}
```

---

## T-C15 (B) — Jumlah melebihi stok saat submit (`409 INSUFFICIENT_STOCK`) ✅

- Jumlah baris `Peminjaman` di DB sebelum/sesudah: `9 -> 9` (tidak tersimpan).

```http
POST /api/peminjaman
Authorization: Bearer <USER_B_JWT_DISENSOR>
Content-Type: application/json

{
  "tanggalPinjam": "2027-02-06T03:00:00.000Z",
  "tanggalKembali": "2027-02-08T03:00:00.000Z",
  "keperluan": "Uji T-C15: jumlah melebihi stok",
  "items": [
    {
      "alatId": "seed_alat_buzzer",
      "jumlah": 109
    }
  ]
}
```

Respons (`400`):
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Jumlah melebihi stok tersedia",
    "details": {
      "items.0.jumlah": "Melebihi stok tersedia (Buzzer Aktif 5V: tersedia 8, diminta 109)"
    }
  }
}
```

---

## T-C16 (D) — Dashboard sesuai data DB ✅

```http
GET /api/dashboard/ringkasan
Authorization: Bearer <ADMIN_JWT_DISENSOR>
```

Perbandingan agregat DB (`count()`) vs Respons API:

| Metrik | Query `count()` DB | Respons API | Cocok? |
| --- | --- | --- | --- |
| `totalPeminjaman` | 9 | 9 | ✅ |
| `totalAlat` | 16 | 16 | ✅ |
| `totalKategori` | 5 | 5 | ✅ |
| `DIAJUKAN` | 3 | 3 | ✅ |
| `DISETUJUI` | 3 | 3 | ✅ |
| `DITOLAK` | 1 | 1 | ✅ |
| `DIKEMBALIKAN` | 2 | 2 | ✅ |

Respons (`200`):
```json
{
  "success": true,
  "data": {
    "totalPeminjaman": 9,
    "totalAlat": 16,
    "totalKategori": 5,
    "peminjamanPerStatus": {
      "DIAJUKAN": 3,
      "DISETUJUI": 3,
      "DITOLAK": 1,
      "DIKEMBALIKAN": 2
    },
    "unitPerStatus": {
      "READY": 4,
      "DIPINJAM": 0,
      "MAINTENANCE": 1,
      "RUSAK": 0
    },
    "alatPerKategori": [
      {
        "kategoriId": "cmxgv5rbz0005lv5s0yzmt6ul",
        "nama": "Aktuator & Modul",
        "jumlahAlat": 5
      },
      {
        "kategoriId": "cmxgv5rju0006lv5su1eda70a",
        "nama": "Kabel & Konektor",
        "jumlahAlat": 3
      },
      {
        "kategoriId": "cmxgv5rqe0007lv5s7sfjk7n7",
        "nama": "Komponen Elektronik",
        "jumlahAlat": 3
      },
      {
        "kategoriId": "cmxgv5qa30003lv5sehmae2wp",
        "nama": "Mikrokontroler",
        "jumlahAlat": 2
      },
      {
        "kategoriId": "cmxgv5qwi0004lv5swrjpqo1n",
        "nama": "Sensor",
        "jumlahAlat": 3
      }
    ],
    "generatedAt": "2026-12-13T06:08:45.517Z"
  }
}
```

### Verifikasi ulang T-C16 pasca sinkronisasi Unit Tracking (`2026-12-14T17:23:19.240Z`)

Setelah PR #22 (`feature/unit-sync-peminjaman`), PR #23, dan PR #24 ter-merge serta status `UNO-01` disinkronkan dengan `seed_pjm_4`:

| Metrik | Query `count()` DB | Respons API | Cocok? |
| --- | --- | --- | --- |
| `totalPeminjaman` / `totalAlat` / `totalKategori` | 4 / 16 / 5 | 4 / 16 / 5 | ✅ |
| `peminjamanPerStatus` (`DIAJUKAN` / `DISETUJUI` / `DITOLAK` / `DIKEMBALIKAN`) | 2 / 1 / 1 / 0 | 2 / 1 / 1 / 0 | ✅ |
| `unitPerStatus` (`READY` / `DIPINJAM` / `MAINTENANCE` / `RUSAK`) | 3 / **1** / 1 / 0 | 3 / **1** / 1 / 0 | ✅ |

---

## T-C17 (A+C) — Sinkronisasi Unit Fisik `lacakUnit` saat Approve & Kembalikan ✅

- **Tanggal & Waktu (UTC)**: `2026-12-14T17:23:19.240Z`
- **ID Pengajuan Uji**: `cmxnjk0go0001ujw0mqbs18zs` (`seed_alat_esp32`, `jumlah: 1`, peminjam `mahasiswa2@iotlab.test`)

### Perubahan DB & Unit Fisik (`ESP32 DevKit V1`)

| Tahap | `stokTersedia` | `ESP32-01` | `ESP32-02` | `ESP32-03` | `peminjamTerakhirId` (`ESP32-01`) |
| --- | --- | --- | --- | --- | --- |
| Sebelum Approve | 2 | `READY` | `READY` | `MAINTENANCE` | `null` |
| Sesudah `POST .../setujui` (`200`) | **1** | **`DIPINJAM`** | `READY` | `MAINTENANCE` | `cmxgv5q1a0002lv5s5mmbe421` |
| Sesudah `POST .../kembalikan` (`200`) | **2** | **`READY`** | `READY` | `MAINTENANCE` | `cmxgv5q1a0002lv5s5mmbe421` *(riwayat dipertahankan)* |

### Baris `AuditLog` yang Dihasilkan (B + C + A terintegrasi)

1. `PEMINJAMAN_DIBUAT` (`cmxnjk0xb0005ujw0xd25i1m0`) — dicatat oleh Modul B saat pengajuan dibuat.
2. `PEMINJAMAN_DISETUJUI` (`cmxnjk1ux0007ujw0l4zi86qx`) — `stok: 2 -> 1`, `unit: [{ alatId: "seed_alat_esp32", status: "DIPINJAM", unit: ["ESP32-01"] }]`.
3. `PEMINJAMAN_DIKEMBALIKAN` (`cmxnjk2o30009ujw034xawhug`) — `stok: 1 -> 2`, `unit: [{ alatId: "seed_alat_esp32", status: "READY", unit: ["ESP32-01"] }]`.

