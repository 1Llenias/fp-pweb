# Bukti Uji T-C1 — Persetujuan Berhasil (Positive + Auth Negative)

- **Tanggal & Waktu (UTC)**: `2026-12-13T06:08:35.227Z`
- **Penguji**: Anggota C
- **ID Pengajuan**: `cmxlg0jz80001uj4g1elh7asq`
- **Hasil**: ✅ **LULUS**

## 1. Ringkasan Langkah & Hasil

| Langkah | Ekspektasi | Hasil Aktual | Status |
| --- | --- | --- | --- |
| 1. `POST /api/peminjaman/cmxlg0jz80001uj4g1elh7asq/setujui` tanpa token | `401` | `401` (`UNAUTHENTICATED`) | ✅ |
| 2. `POST /api/peminjaman/cmxlg0jz80001uj4g1elh7asq/setujui` sebagai `USER` | `403` | `403` (`FORBIDDEN`) | ✅ |
| 3. `POST /api/peminjaman/cmxlg0jz80001uj4g1elh7asq/setujui` sebagai `ADMIN` | `200`, `status = DISETUJUI` | `200`, `status = DISETUJUI` | ✅ |
| 4. Cek perubahan `Alat.stokTersedia` di DB | Turun sesuai `jumlah` (-1 & -2) | Buzzer Aktif 5V: `10 -> 9`; Kabel USB Micro: `10 -> 8` | ✅ |
| 5. Cek `AuditLog` | 1 baris `PEMINJAMAN_DISETUJUI` | 1 baris (`PEMINJAMAN_DISETUJUI`) | ✅ |
| 6. Cek filter `GET /api/peminjaman?status=DIAJUKAN` | ID hilang dari daftar `DIAJUKAN` | `stillInDiajukanFilter = false` | ✅ |

## 2. Negative Check: Tanpa Token (`401`)

```http
POST /api/peminjaman/cmxlg0jz80001uj4g1elh7asq/setujui
```

Respons (`401`):
```json
{
  "success": false,
  "error": {
    "code": "UNAUTHENTICATED",
    "message": "Token autentikasi tidak ditemukan"
  }
}
```

## 3. Negative Check: Role `USER` (`403`)

```http
POST /api/peminjaman/cmxlg0jz80001uj4g1elh7asq/setujui
Authorization: Bearer <USER_JWT_DISENSOR>
```

Respons (`403`):
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Anda tidak memiliki akses ke resource ini"
  }
}
```

## 4. Positive Check: Approve oleh `ADMIN` (`200`)

```http
POST /api/peminjaman/cmxlg0jz80001uj4g1elh7asq/setujui
Authorization: Bearer <ADMIN_JWT_DISENSOR>
```

Respons (`200`):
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
    "status": "DISETUJUI",
    "tanggalPinjam": "2027-01-12T03:00:00.000Z",
    "tanggalKembali": "2027-01-14T03:00:00.000Z",
    "keperluan": "Uji T-C1: persetujuan 2 item",
    "alasanTolak": null,
    "diprosesOlehId": "cmxgv5pfo0000lv5sppnmpuu8",
    "diprosesPada": "2026-12-13T06:08:37.222Z",
    "dikembalikanPada": null,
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
    "updatedAt": "2026-12-13T06:08:37.223Z"
  },
  "message": "Pengajuan peminjaman disetujui"
}
```

## 5. Before / After Database (`Alat.stokTersedia`)

| Alat ID | Nama Alat | Jumlah Dipinjam | Stok Sebelum | Stok Sesudah | Selisih |
| --- | --- | --- | --- | --- | --- |
| `seed_alat_buzzer` | Buzzer Aktif 5V | 1 | 10 | 9 | -1 |
| `seed_alat_usb_micro` | Kabel USB Micro | 2 | 10 | 8 | -2 |

## 6. Baris `AuditLog` yang Dihasilkan

```json
[
  {
    "id": "cmxlg0kmi0006uj4ght2bd9bx",
    "aksi": "PEMINJAMAN_DISETUJUI",
    "entitas": "Peminjaman",
    "entitasId": "cmxlg0jz80001uj4g1elh7asq",
    "userId": "cmxgv5pfo0000lv5sppnmpuu8",
    "alasan": null,
    "dataSebelum": {
      "status": "DIAJUKAN"
    },
    "dataSesudah": {
      "stok": [
        {
          "alatId": "seed_alat_buzzer",
          "sebelum": 10,
          "sesudah": 9
        },
        {
          "alatId": "seed_alat_usb_micro",
          "sebelum": 10,
          "sesudah": 8
        }
      ],
      "status": "DISETUJUI",
      "diprosesPada": "2026-12-13T06:08:37.222Z",
      "diprosesOlehId": "cmxgv5pfo0000lv5sppnmpuu8"
    },
    "createdAt": "2026-12-13T06:08:37.482Z",
    "user": {
      "name": "Admin Laboratorium",
      "email": "admin@iotlab.test",
      "role": "ADMIN"
    }
  }
]
```
