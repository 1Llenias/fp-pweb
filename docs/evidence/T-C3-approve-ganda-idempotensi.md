# Bukti Uji T-C3 — Permintaan Berulang / Approve Ganda (Idempotensi Status)

- **Tanggal & Waktu (UTC)**: `2026-12-13T06:08:35.227Z`
- **Penguji**: Anggota C
- **ID Pengajuan (Berurutan)**: `cmxlg0m5j000duj4gnxsonz3x`
- **ID Pengajuan (Paralel / Race Condition)**: `cmxlg0mz9000juj4gyvh0kwda`
- **Hasil**: ✅ **LULUS**

## 1. Pengujian Berurutan (Sequential Double Approve)

| Parameter | Sebelum | Sesudah 2x Request |
| --- | --- | --- |
| `seed_alat_buzzer` (Buzzer Aktif 5V) `stokTersedia` | **9** | **8** (turun tepat 1x ✅) |
| Respons Request 1 | — | `200` (`status = DISETUJUI`) |
| Respons Request 2 | — | `409` (`INVALID_STATUS_TRANSITION`) |
| Baris `AuditLog` `PEMINJAMAN_DISETUJUI` | `0` | **1** ✅ |

### Request 1 & 2

```http
POST /api/peminjaman/cmxlg0m5j000duj4gnxsonz3x/setujui
Authorization: Bearer <ADMIN_JWT_DISENSOR>
```

Respons Request 1 (`200`):
```json
{
  "success": true,
  "data": {
    "id": "cmxlg0m5j000duj4gnxsonz3x",
    "kodeVerifikasi": "ecc6f643-b674-4bf3-9aba-e7f58ef01c76",
    "userId": "cmxgv5q1a0002lv5s5mmbe421",
    "user": {
      "id": "cmxgv5q1a0002lv5s5mmbe421",
      "name": "Mahasiswa Dua",
      "email": "mahasiswa2@iotlab.test"
    },
    "status": "DISETUJUI",
    "tanggalPinjam": "2027-01-22T03:00:00.000Z",
    "tanggalKembali": "2027-01-24T03:00:00.000Z",
    "keperluan": "Uji T-C3: double approve sequential",
    "alasanTolak": null,
    "diprosesOlehId": "cmxgv5pfo0000lv5sppnmpuu8",
    "diprosesPada": "2026-12-13T06:08:39.881Z",
    "dikembalikanPada": null,
    "detail": [
      {
        "id": "cmxlg0m5j000fuj4g6dxo08bu",
        "peminjamanId": "cmxlg0m5j000duj4gnxsonz3x",
        "alatId": "seed_alat_buzzer",
        "jumlah": 1,
        "alat": {
          "id": "seed_alat_buzzer",
          "nama": "Buzzer Aktif 5V"
        }
      }
    ],
    "createdAt": "2026-12-13T06:08:39.464Z",
    "updatedAt": "2026-12-13T06:08:39.882Z"
  },
  "message": "Pengajuan peminjaman disetujui"
}
```

Respons Request 2 (`409`):
```json
{
  "success": false,
  "error": {
    "code": "INVALID_STATUS_TRANSITION",
    "message": "Pengajuan berstatus DISETUJUI tidak dapat di-setujui",
    "details": {
      "status": "DISETUJUI"
    }
  }
}
```

`AuditLog` (1 baris):
```json
[
  {
    "id": "cmxlg0mjy000huj4gturubwga",
    "aksi": "PEMINJAMAN_DISETUJUI",
    "entitas": "Peminjaman",
    "entitasId": "cmxlg0m5j000duj4gnxsonz3x",
    "userId": "cmxgv5pfo0000lv5sppnmpuu8",
    "alasan": null,
    "dataSebelum": {
      "status": "DIAJUKAN"
    },
    "dataSesudah": {
      "stok": [
        {
          "alatId": "seed_alat_buzzer",
          "sebelum": 9,
          "sesudah": 8
        }
      ],
      "status": "DISETUJUI",
      "diprosesPada": "2026-12-13T06:08:39.881Z",
      "diprosesOlehId": "cmxgv5pfo0000lv5sppnmpuu8"
    },
    "createdAt": "2026-12-13T06:08:39.983Z",
    "user": {
      "name": "Admin Laboratorium",
      "email": "admin@iotlab.test",
      "role": "ADMIN"
    }
  }
]
```

---

## 2. Pengujian Paralel (Concurrent Double Click / `Promise.all`)

Dua request `POST /api/peminjaman/cmxlg0mz9000juj4gyvh0kwda/setujui` dikirim bersamaan secara paralel:

| Parameter | Sebelum | Sesudah 2x Request Paralel |
| --- | --- | --- |
| `seed_alat_buzzer` (Buzzer Aktif 5V) `stokTersedia` | **8** | **7** (turun tepat 1x ✅) |
| Status HTTP Request A & B | — | `200` & `409` |
| Baris `AuditLog` `PEMINJAMAN_DISETUJUI` | `0` | **1** ✅ |

Respons Request A (`200`):
```json
{
  "success": true,
  "data": {
    "id": "cmxlg0mz9000juj4gyvh0kwda",
    "kodeVerifikasi": "5fbc0e9b-e055-4ae8-876d-e646f604d1f8",
    "userId": "cmxgv5q1a0002lv5s5mmbe421",
    "user": {
      "id": "cmxgv5q1a0002lv5s5mmbe421",
      "name": "Mahasiswa Dua",
      "email": "mahasiswa2@iotlab.test"
    },
    "status": "DISETUJUI",
    "tanggalPinjam": "2027-01-27T03:00:00.000Z",
    "tanggalKembali": "2027-01-29T03:00:00.000Z",
    "keperluan": "Uji T-C3b: double approve parallel",
    "alasanTolak": null,
    "diprosesOlehId": "cmxgv5pfo0000lv5sppnmpuu8",
    "diprosesPada": "2026-12-13T06:08:40.883Z",
    "dikembalikanPada": null,
    "detail": [
      {
        "id": "cmxlg0mz9000luj4g3zzzqttk",
        "peminjamanId": "cmxlg0mz9000juj4gyvh0kwda",
        "alatId": "seed_alat_buzzer",
        "jumlah": 1,
        "alat": {
          "id": "seed_alat_buzzer",
          "nama": "Buzzer Aktif 5V"
        }
      }
    ],
    "createdAt": "2026-12-13T06:08:40.533Z",
    "updatedAt": "2026-12-13T06:08:40.884Z"
  },
  "message": "Pengajuan peminjaman disetujui"
}
```

Respons Request B (`409`):
```json
{
  "success": false,
  "error": {
    "code": "INVALID_STATUS_TRANSITION",
    "message": "Pengajuan berstatus DIAJUKAN tidak dapat di-setujui",
    "details": {
      "status": "DIAJUKAN"
    }
  }
}
```

`AuditLog` (1 baris):
```json
[
  {
    "id": "cmxlg0nbz000nuj4gythe2uxa",
    "aksi": "PEMINJAMAN_DISETUJUI",
    "entitas": "Peminjaman",
    "entitasId": "cmxlg0mz9000juj4gyvh0kwda",
    "userId": "cmxgv5pfo0000lv5sppnmpuu8",
    "alasan": null,
    "dataSebelum": {
      "status": "DIAJUKAN"
    },
    "dataSesudah": {
      "stok": [
        {
          "alatId": "seed_alat_buzzer",
          "sebelum": 8,
          "sesudah": 7
        }
      ],
      "status": "DISETUJUI",
      "diprosesPada": "2026-12-13T06:08:40.883Z",
      "diprosesOlehId": "cmxgv5pfo0000lv5sppnmpuu8"
    },
    "createdAt": "2026-12-13T06:08:40.991Z",
    "user": {
      "name": "Admin Laboratorium",
      "email": "admin@iotlab.test",
      "role": "ADMIN"
    }
  }
]
```
