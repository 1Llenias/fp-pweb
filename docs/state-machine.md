# State Machine Peminjaman (Modul C)

Status: **diselaraskan dengan schema ter-merge di `main`** · Pemilik: Anggota C · 10 Desember 2026

Acuan tunggal untuk status, transisi, dan tindakan yang diizinkan. Semua aturan **ditegakkan di backend**; UI hanya menyembunyikan tombol.

## 1. Status

| Status | Disimpan | Arti |
| --- | --- | --- |
| `DIAJUKAN` | ya | Menunggu keputusan admin. Stok belum dipotong. |
| `DISETUJUI` | ya | Stok sudah dipotong, alat dianggap dipinjam. |
| `DIKEMBALIKAN` | ya | Stok sudah dikembalikan. Status akhir. |
| `DITOLAK` | ya | Ditolak admin, alasan wajib. Status akhir. |
| `TERLAMBAT` | **tidak** | Turunan: `DISETUJUI` dan `now > tanggalKembali`. Dihitung saat query/tampil. |

`DIBATALKAN` **tidak dipakai**: enum `StatusPeminjaman` di schema final hanya 4 nilai. User yang berubah pikiran meminta admin menolak pengajuannya. Brief tetap terpenuhi (4 status + percabangan `DISETUJUI`/`DITOLAK`).

## 2. Diagram

```mermaid
stateDiagram-v2
    [*] --> DIAJUKAN: User submit pengajuan
    DIAJUKAN --> DISETUJUI: Admin setujui (stok cukup)
    DIAJUKAN --> DITOLAK: Admin tolak (alasan wajib)
    DISETUJUI --> DIKEMBALIKAN: Admin catat pengembalian
    DISETUJUI --> TERLAMBAT: turunan bila lewat tenggat
    TERLAMBAT --> DIKEMBALIKAN: Admin catat pengembalian
    DITOLAK --> [*]
    DIKEMBALIKAN --> [*]
```

## 3. Matriks transisi

| Aksi | Endpoint | Dari | Ke | Aktor | Prasyarat | Efek database |
| --- | --- | --- | --- | --- | --- | --- |
| Setujui | `POST /api/peminjaman/:id/setujui` | `DIAJUKAN` | `DISETUJUI` | ADMIN | stok cukup | `stokTersedia -= jumlah`, `diprosesOlehId`, `diprosesPada`, `AuditLog` |
| Tolak | `POST /api/peminjaman/:id/tolak` | `DIAJUKAN` | `DITOLAK` | ADMIN | `alasanTolak` ≥ 5 karakter | `alasanTolak`, `diprosesOlehId`, `diprosesPada`, `AuditLog`, `trustScore` |
| Catat kembali | `POST /api/peminjaman/:id/kembalikan` | `DISETUJUI` / `TERLAMBAT` | `DIKEMBALIKAN` | ADMIN | — | `stokTersedia += jumlah`, `dikembalikanPada`, `AuditLog`, `trustScore` |

Transisi lain → `409 INVALID_STATUS_TRANSITION`. Contoh yang harus ditolak: approve dua kali, tolak pengajuan yang sudah disetujui, kembalikan pengajuan yang masih `DIAJUKAN`.

## 4. Tindakan yang diizinkan per status

| Tindakan | Aktor | DIAJUKAN | DISETUJUI | DIKEMBALIKAN | DITOLAK |
| --- | --- | --- | --- | --- | --- |
| Lihat daftar & detail | ADMIN | ✓ | ✓ | ✓ | ✓ |
| Lihat detail milik sendiri | USER | ✓ | ✓ | ✓ | ✓ |
| Buat pengajuan | USER | — (B) | — | — | — |
| Ubah item pengajuan | USER | ✓ (B) | ✗ | ✗ | ✗ |
| Setujui | ADMIN | ✓ | ✗ | ✗ | ✗ |
| Tolak | ADMIN | ✓ | ✗ | ✗ | ✗ |
| Catat pengembalian | ADMIN | ✗ | ✓ | ✗ | ✗ |
| Hapus pengajuan | — | ✗ | ✗ | ✗ | ✗ |

## 5. Tampilan status

| Kondisi DB | Label | Tone |
| --- | --- | --- |
| `DIAJUKAN` | Diajukan | warning |
| `DISETUJUI`, belum tenggat | Disetujui | success |
| `DISETUJUI`, lewat tenggat | Terlambat | danger |
| `DIKEMBALIKAN` | Dikembalikan | neutral |
| `DITOLAK` | Ditolak | danger |

## 6. Invarian

1. `0 <= Alat.stokTersedia <= Alat.stokTotal` (juga dijaga CHECK constraint di migrasi).
2. `DetailPeminjaman.jumlah > 0` dan unik per `(peminjamanId, alatId)`.
3. `tanggalKembali > tanggalPinjam`.
4. Setiap transisi menulis tepat satu `AuditLog` di transaksi yang sama.
5. `DITOLAK` tidak pernah mengubah stok.
6. Setelah `DIKEMBALIKAN`, stok kembali seperti sebelum persetujuan.

## 7. Transaksi

Gunakan `stok.service.ts` milik A (semua fungsi menerima `tx`), jangan menulis `tx.alat.update` langsung.

Persetujuan, urutan wajib:

1. *Claim* status: `tx.peminjaman.updateMany({ where: { id, status: 'DIAJUKAN' }, data: { status: 'DISETUJUI', diprosesOlehId, diprosesPada } })` → `count !== 1` berarti `409`.
2. Untuk tiap detail (urut `alatId` agar tidak deadlock): `kurangiStok(tx, alatId, jumlah)` → melempar `409 INSUFFICIENT_STOCK`.
3. `logAudit(tx, { userId, aksi: 'PEMINJAMAN_DISETUJUI', entitas: 'Peminjaman', entitasId, dataSebelum, dataSesudah })`.
4. Commit; kegagalan di langkah mana pun me-rollback semuanya.

Pengembalian: *claim* `DISETUJUI` → `tambahStok(tx, alatId, jumlah)` → `dikembalikanPada` → `logAudit`. Penolakan: *claim* `DIAJUKAN` → simpan `alasanTolak` → `logAudit`, tanpa menyentuh stok.

## 8. Kode error

| Kode | HTTP | Kapan |
| --- | --- | --- |
| `INVALID_STATUS_TRANSITION` | 409 | Aksi tidak valid untuk status saat ini (termasuk klik ganda) |
| `INSUFFICIENT_STOCK` | 409 | Stok salah satu item kurang (`details`) |
| `REJECTION_REASON_REQUIRED` | 400 | Tolak tanpa alasan / < 5 karakter |
| `NOT_FOUND` | 404 | ID pengajuan tidak ada |
| `FORBIDDEN` | 403 | USER membuka pengajuan orang lain atau endpoint admin |
| `UNAUTHENTICATED` | 401 | Token tidak ada / kedaluwarsa |

## 9. Pemetaan nama field (dokumen lama → schema final)

| Dokumen/UI lama | Schema ter-merge |
| --- | --- |
| `tanggalKembaliRencana` | `tanggalKembali` |
| `alasanPenolakan` | `alasanTolak` |
| `catatan` | `keperluan` |
| `diprosesById` / `diprosesAt` | `diprosesOlehId` / `diprosesPada` |
| `tanggalDikembalikan` | `dikembalikanPada` |
| `availableStock` / `totalStock` | `stokTersedia` / `stokTotal` |
| `actorId` / `action` / `entity` | `userId` / `aksi` / `entitas` |

## 10. Yang masih terbuka

1. **Kode pengajuan:** schema hanya punya `kodeVerifikasi` (UUID). UI butuh `kode` ramah-baca (mis. `PJM-20261210-0014`). Minta A menambah kolom `kode String @unique`, atau backend menurunkannya saat mapping.
2. **`logAudit()`** belum ada (tugas D). Signature yang dipakai: `logAudit(tx, { userId, aksi, entitas, entitasId, dataSebelum?, dataSesudah?, alasan? })`.
3. **`stok.service.ts`** belum di-merge; endpoint C menunggu file ini.
