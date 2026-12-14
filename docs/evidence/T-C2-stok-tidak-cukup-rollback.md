# Bukti Uji T-C2 — Stok Tidak Cukup (Bukti Rollback Transaksi)

- **Tanggal & Waktu (UTC)**: `2026-12-13T06:08:35.227Z`
- **Penguji**: Anggota C
- **ID Pengajuan**: `cmxlg0lbv0008uj4g4xlcygey`
- **Hasil**: ✅ **LULUS**

## 1. Tujuan & Skenario

Membuktikan bahwa `prisma.$transaction` melakukan **rollback atomik** ketika salah satu item gagal (item X stok cukup, item Y stok `0`): stok item X **tidak ikut berkurang**, status pengajuan tetap `DIAJUKAN`, dan **tidak ada** baris `AuditLog` baru.

## 2. Before / After Database

| Entitas / Field | Sebelum Approve | Sesudah Approve Gagal | Ekspektasi Rollback |
| --- | --- | --- | --- |
| `seed_alat_buzzer` (Buzzer Aktif 5V) `stokTersedia` | **9** | **9** | Tidak berubah ✅ |
| `seed_alat_usb_micro` (Kabel USB Micro) `stokTersedia` | **0** | **0** | Tetap 0 ✅ |
| `Peminjaman.status` | `DIAJUKAN` | `DIAJUKAN` | Tetap `DIAJUKAN` ✅ |
| `Peminjaman.diprosesOlehId` / `diprosesPada` | `null` / `null` | `null` / `null` | Tetap `null` ✅ |
| Jumlah baris `AuditLog` untuk ID ini | `0` | `0` | Tetap `0` ✅ |

## 3. Request & Respons (`409 INSUFFICIENT_STOCK`)

```http
POST /api/peminjaman/cmxlg0lbv0008uj4g4xlcygey/setujui
Authorization: Bearer <ADMIN_JWT_DISENSOR>
```

Respons (`409`):
```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Stok Kabel USB Micro tidak mencukupi (tersedia 0, diminta 1)",
    "details": {
      "alatId": "seed_alat_usb_micro",
      "nama": "Kabel USB Micro",
      "diminta": 1,
      "tersedia": 0
    }
  }
}
```

## 4. Bukti `AuditLog` Kosong

```json
[]
```
