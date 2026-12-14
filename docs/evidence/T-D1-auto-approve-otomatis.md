# Bukti Uji T-D1 — Auto-Approve Otomatis & Verifikasi Publik `/verify/:kode`

**Tanggal uji:** 2026-12-15  
**Target API:** `http://localhost:5000/api` (NeonDB PostgreSQL)  
**Komponen teruji:**
- `createPeminjaman()` di `server/src/services/peminjaman.service.ts` (memanggil `evaluateAutoApprove`, `kurangiStok`, sinkronisasi `UnitAlat` bila `lacakUnit = true`, dan `logAudit` dalam satu `prisma.$transaction`)
- Endpoint publik `GET /api/verify/:kode` (`server/src/services/verify.service.ts`) tanpa header `Authorization`

---

## Skenario 1 — Positive Case (Auto-Approve Otomatis)
**Prasyarat:** Pemohon memiliki Trust Score `100` (`>= 80`), tidak ada pinjaman terlambat, memilih alat `Breadboard 830 Titik` (`bolehAutoApprove = true`, `stokTersedia = 9`), dan `jumlah = 1` (`<= 3`).

### Hasil Nyata API & Database
```json
{
  "autoAlat": {
    "id": "seed_alat_breadboard",
    "nama": "Breadboard 830 Titik",
    "stokSebelum": 9
  },
  "createdAuto": {
    "httpStatus": 201,
    "id": "cmxnmr6qe000hujbw01drayut",
    "kodeVerifikasi": "ecd33302-c9e6-4907-a20a-b6189472c8f6",
    "status": "DISETUJUI",
    "diprosesOlehId": null,
    "diprosesPada": "2026-12-14T18:52:49.237Z"
  },
  "stokSesudahApprove": 8,
  "audit": {
    "id": "cmxnmr776000lujbwas8wl1xf",
    "aksi": "PEMINJAMAN_AUTO_DISETUJUI",
    "alasan": "Auto-approve otomatis (Trust Score 100)"
  },
  "publicVerify": {
    "httpStatus": 200,
    "status": "DISETUJUI",
    "autoApproved": true,
    "pemohonNama": "Admin Laboratorium"
  }
}
```

**Verifikasi:**
- Pengajuan langsung berstatus `DISETUJUI` (`diprosesOlehId: null`, `diprosesPada` terisi otomatis).
- `Alat.stokTersedia` berkurang atomik dari `9` → `8`.
- `AuditLog` mencatat `PEMINJAMAN_AUTO_DISETUJUI` pada transaksi yang sama.
- Endpoint publik `GET /api/verify/ecd33302-c9e6-4907-a20a-b6189472c8f6` (tanpa token JWT) mengembalikan `200 OK` dengan `autoApproved: true`.
- Setelah uji selesai, pengajuan dikembalikan via `POST /api/peminjaman/:id/kembalikan` → status `DIKEMBALIKAN`, stok `Breadboard 830 Titik` kembali ke `9`.

---

## Skenario 2 — Negative Case (Tidak Memenuhi Syarat Auto-Approve)
1. **Trust Score di bawah ambang (`70 < 80` — `mahasiswa1@iotlab.test`)** mengajukan `Breadboard 830 Titik` (`bolehAutoApprove = true`, `jumlah = 1`):
   - Hasil: HTTP `201`, `status: "DIAJUKAN"`, `diprosesPada: null`, stok tetap `9` (menunggu persetujuan admin).
2. **Alat bernilai tinggi (`Arduino Uno R3`, `bolehAutoApprove = false`)** diajukan oleh pemohon ber-Trust Score `100`:
   - Hasil: HTTP `201`, `status: "DIAJUKAN"`, stok tidak langsung terpotong (menunggu persetujuan admin).

**Kesimpulan:** **PASS** — Rule engine `evaluateAutoApprove()` berjalan otomatis di dalam transaksi `createPeminjaman()` dan endpoint publik `/api/verify/:kode` memverifikasi keaslian dokumen tanpa autentikasi.
