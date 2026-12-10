# Schema & Model Stok — Catatan Modul C

Status: **sudah di-merge ke `main`** (`feature/prisma-schema` + `feature/seed-data`) · Pemilik catatan: Anggota C

Dokumen ini bukan lagi usulan. Isinya: apa yang sudah sesuai, apa yang masih perlu ditambah, dan pseudocode transaksi memakai service stok milik A.

## 1. Keputusan stok (final, sesuai usulan C)

Model hibrida:

- `Alat.stokTotal` / `Alat.stokTersedia` adalah **sumber kebenaran transaksi** untuk semua alat.
- `UnitAlat` hanya dipakai alat dengan `Alat.lacakUnit = true`.
- Invarian `0 <= stokTersedia <= stokTotal` dijaga CHECK constraint di migrasi dan oleh `stok.service.ts`.
- `stokTersedia` adalah kolom denormalisasi yang disengaja; jangan "dinormalisasi" menjadi hasil `COUNT(UnitAlat)`.

Semua perubahan stok lewat satu pintu `stok.service.ts` (`kurangiStok`, `tambahStok`, `getStokTersedia`, `sinkronkanStokDariUnit`), semuanya menerima `tx`.

## 2. Yang sudah tersedia di schema

| Kebutuhan C | Status |
| --- | --- |
| `enum StatusPeminjaman` (4 nilai) | ✓ |
| `Peminjaman` (induk) | ✓ |
| `DetailPeminjaman` + `@@unique([peminjamanId, alatId])` | ✓ |
| `AuditLog` | ✓ |
| Dua relasi `User` (`Pemohon`/`Pemroses`) | ✓ |
| Index `status`, `userId`, `tanggalPinjam/tanggalKembali` | ✓ |
| Seed admin/user/alat/peminjaman | ✓ |
| `stok.service.ts` | ✗ belum di-merge |
| Kolom `kode` ramah-baca | ✗ (hanya `kodeVerifikasi` UUID) |
| `logAudit()` helper | ✗ tugas D |

## 3. Field final yang dipakai C

| Konsep | Field |
| --- | --- |
| Tanggal rencana kembali | `Peminjaman.tanggalKembali` |
| Alasan penolakan | `Peminjaman.alasanTolak` |
| Catatan pemohon | `Peminjaman.keperluan` |
| Admin pemroses | `Peminjaman.diprosesOlehId`, `diprosesPada` |
| Tanggal aktual kembali | `Peminjaman.dikembalikanPada` |
| Stok | `Alat.stokTotal`, `Alat.stokTersedia`, `Alat.lacakUnit` |
| Audit | `AuditLog.userId`, `aksi`, `entitas`, `entitasId`, `dataSebelum`, `dataSesudah`, `alasan` |

## 4. Pseudocode transaksi (memakai service A)

Persetujuan:

```ts
await prisma.$transaction(async (tx) => {
  // 1. Claim status: cegah approve ganda
  const claimed = await tx.peminjaman.updateMany({
    where: { id, status: 'DIAJUKAN' },
    data: { status: 'DISETUJUI', diprosesOlehId: actor.userId, diprosesPada: new Date() },
  });
  if (claimed.count !== 1) {
    throw new AppError(409, 'INVALID_STATUS_TRANSITION', 'Pengajuan sudah diproses');
  }

  // 2. Kurangi stok lewat satu pintu, urut alatId agar tidak deadlock
  const detail = await tx.detailPeminjaman.findMany({
    where: { peminjamanId: id },
    orderBy: { alatId: 'asc' },
  });
  for (const row of detail) {
    await kurangiStok(tx, row.alatId, row.jumlah); // 409 INSUFFICIENT_STOCK
  }

  // 3. Audit di transaksi yang sama
  await logAudit(tx, {
    userId: actor.userId,
    aksi: 'PEMINJAMAN_DISETUJUI',
    entitas: 'Peminjaman',
    entitasId: id,
    dataSesudah: { status: 'DISETUJUI', items: detail.map((d) => ({ alatId: d.alatId, jumlah: d.jumlah })) },
  });
});
```

Pengembalian: `claim` `DISETUJUI` → `tambahStok(tx, alatId, jumlah)` → `dikembalikanPada` → `logAudit` (`PEMINJAMAN_DIKEMBALIKAN`).

Penolakan: `claim` `DIAJUKAN` → `alasanTolak` → `logAudit` (`PEMINJAMAN_DITOLAK`), tanpa menyentuh stok.

## 5. Catatan lingkungan

- `datasource` sekarang **postgresql**, bukan SQLite. Dev lokal butuh `DATABASE_URL` Neon; `DIRECT_URL` belum ada di schema padahal dibutuhkan untuk `prisma migrate`.
- Komentar di atas `model User` masih menyebut SQLite dan enum `role` — sudah tidak relevan, minta A merapikan agar tidak menyesatkan saat demo.

## 6. Permintaan ke A

1. Merge `stok.service.ts` (guard `jumlah > 0`, `tambahStok` menolak overflow dengan kode error eksplisit).
2. Tambah `Peminjaman.kode String @unique` untuk kode tampilan.
3. Rapikan komentar provider/enum di `schema.prisma`.
4. Pastikan seed idempoten (aman dijalankan dua kali) dan `stokTersedia` konsisten dengan `Peminjaman` seed berstatus `DISETUJUI`.
