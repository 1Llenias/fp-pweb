# Usulan Schema & Model Stok (Modul C → untuk A)

Status: **usulan, belum masuk `schema.prisma`** · Pemilik: Anggota C · Untuk: Anggota A (pemilik skema)

Dokumen ini berisi keputusan desain yang dibutuhkan sebelum migrasi pertama, plus blok Prisma siap tempel. A tetap yang merge; C hanya mengusulkan karena C pemilik logika transaksi.

---

## 1. Keputusan: model stok

Ada dua pilihan:

| Opsi | Konsekuensi |
| --- | --- |
| A. Stok agregat di `Alat` (`totalStock`, `availableStock`) | Transaksi cepat, rollback jelas, cukup untuk P0. Tidak bisa melacak unit mana yang dipinjam. |
| B. Stok per unit di `UnitAlat` (satu baris = satu alat fisik) | Bisa melacak `ESP32-01` vs `ESP32-02`, mendukung kondisi fisik (P1 A). Transaksi harus memilih unit, lebih rumit. |

**Keputusan C: pakai Opsi A untuk P0, dan jangan mengandalkan `UnitAlat` sebagai sumber kebenaran stok.**

Alasan:

1. Brief C menuntut "kurangi stok seluruh item" di dalam transaksi. Dengan stok agregat, operasinya satu `UPDATE ... WHERE availableStock >= jumlah` per item — atomik dan mudah di-rollback.
2. `UnitAlat` (P1 A) tetap boleh ada, tetapi diperlakukan sebagai **detail opsional** dengan invarian: `availableStock = COUNT(UnitAlat WHERE status = 'READY')`. Kalau A mengaktifkan unit tracking, penyesuaian stok harus lewat service yang sama, bukan dua jalur berbeda.
3. Kalau P0 memakai per-unit, kita butuh alokasi unit + penanganan unit rusak saat pengembalian, dan itu berisiko tidak selesai sebelum checkpoint hari 7.

**Konsekuensi yang harus disepakati:** `availableStock` adalah kolom denormalisasi (cache) dari `totalStock` dikurangi yang dipinjam. Ini disengaja demi atomisitas; jangan dihapus dengan alasan normalisasi.

## 2. Blok Prisma yang diusulkan

### 2.1 Enum status

```prisma
enum StatusPeminjaman {
  DIAJUKAN
  DISETUJUI
  DIKEMBALIKAN
  DITOLAK
  DIBATALKAN
}
```

> **Catatan SQLite:** schema saat ini masih `provider = "sqlite"` untuk development cepat, dan SQLite tidak mendukung `enum`. Untuk dev lokal, ganti tipe kolom menjadi `String @default("DIAJUKAN")` dengan komentar nilai yang valid (pola yang sama dengan `User.role`). **Saat demo di NeonDB/PostgreSQL, enum di atas wajib dipakai** karena brief meminta enum status.

### 2.2 `Alat` (milik A — hanya field yang dibutuhkan C)

```prisma
model Alat {
  id             String   @id @default(cuid())
  kode           String   @unique          // contoh: ESP32-01
  nama           String
  kategoriId     String
  totalStock     Int      @default(0)      // jumlah unit yang dimiliki lab
  availableStock Int      @default(0)      // unit yang bisa dipinjam
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  kategori Kategori           @relation(fields: [kategoriId], references: [id])
  details  DetailPeminjaman[]

  @@index([kategoriId])
}
```

Field P1 A (`kondisi`, `voltage`, `pinout`, dll.) tidak perlu ditulis di sini; C hanya butuh `availableStock`.

### 2.3 `Peminjaman` (induk)

```prisma
model Peminjaman {
  id                    String           @id @default(cuid())
  kode                  String           @unique          // PJM-20261210-0001, dibuat service
  userId                String
  status                StatusPeminjaman @default(DIAJUKAN)
  tanggalPinjam         DateTime
  tanggalKembaliRencana DateTime
  tanggalDikembalikan   DateTime?
  catatan               String?
  alasanPenolakan       String?
  diprosesById          String?                          // admin yang approve/reject
  diprosesAt            DateTime?
  createdAt             DateTime         @default(now())
  updatedAt             DateTime         @updatedAt

  user       User               @relation("PeminjamanPemilik", fields: [userId], references: [id])
  diprosesBy User?              @relation("PeminjamanAdmin", fields: [diprosesById], references: [id])
  details    DetailPeminjaman[]
  auditLogs  AuditLog[]

  @@index([status, createdAt])
  @@index([userId, createdAt])
  @@index([tanggalKembaliRencana])
}
```

### 2.4 `DetailPeminjaman` (relasi induk–detail)

```prisma
model DetailPeminjaman {
  id           String   @id @default(cuid())
  peminjamanId String
  alatId       String
  jumlah       Int
  stokSaatAjuan Int?                       // snapshot availableStock saat submit
  createdAt    DateTime @default(now())

  peminjaman Peminjaman @relation(fields: [peminjamanId], references: [id], onDelete: Cascade)
  alat       Alat       @relation(fields: [alatId], references: [id])

  @@unique([peminjamanId, alatId])         // mencegah item duplikat dalam satu pengajuan
  @@index([alatId])
}
```

`@@unique([peminjamanId, alatId])` adalah penegakan aturan "item tidak boleh duplikat" milik B di level database, bukan hanya validasi aplikasi.

### 2.5 `AuditLog` (dipakai C dan semua modul)

```prisma
model AuditLog {
  id        String   @id @default(cuid())
  actorId   String?                        // null = sistem (cron/otomasi)
  actorRole String                         // "ADMIN" | "USER" | "SYSTEM"
  action    String                         // APPROVE_PEMINJAMAN, REJECT_PEMINJAMAN, RETURN_PEMINJAMAN, ...
  entity    String                         // "Peminjaman"
  entityId  String
  detail    String?                        // JSON ter-serialisasi (SQLite belum ramah Json)
  createdAt DateTime @default(now())

  actor User? @relation(fields: [actorId], references: [id])

  @@index([entity, entityId, createdAt])
  @@index([actorId, createdAt])
  @@index([action, createdAt])
}
```

Keputusan: `detail` bertipe `String` (JSON di-serialize) supaya aman di SQLite **dan** PostgreSQL. Kalau tim memutuskan langsung Postgres, boleh diganti `Json?`.

### 2.6 Tambahan pada `User`

Karena ada dua relasi dari `Peminjaman` ke `User`, `User` harus punya dua field relasi:

```prisma
model User {
  // ... field yang sudah ada
  peminjaman       Peminjaman[] @relation("PeminjamanPemilik")
  peminjamanDiproses Peminjaman[] @relation("PeminjamanAdmin")
  auditLogs        AuditLog[]
}
```

Relasi `User` ↔ `Peminjaman` juga membuat syarat brief "relasi antar tabel" makin kuat.

## 3. Pseudocode transaksi (acuan implementasi endpoint C)

Persetujuan — urutan ini yang benar, jangan diubah:

```ts
// POST /api/peminjaman/:id/approve  (ADMIN)
await prisma.$transaction(async (tx) => {
  // 1. Claim status: mencegah approve ganda (klik dua kali / dua admin)
  const claimed = await tx.peminjaman.updateMany({
    where: { id, status: 'DIAJUKAN' },
    data: { status: 'DISETUJUI', diprosesById: actor.userId, diprosesAt: new Date() },
  });
  if (claimed.count !== 1) {
    throw new AppError(409, 'INVALID_STATUS_TRANSITION', 'Pengajuan sudah diproses');
  }

  // 2. Kurangi stok dengan guard, bukan baca-lalu-tulis
  const details = await tx.detailPeminjaman.findMany({ where: { peminjamanId: id } });
  for (const detail of details) {
    const result = await tx.alat.updateMany({
      where: { id: detail.alatId, availableStock: { gte: detail.jumlah } },
      data: { availableStock: { decrement: detail.jumlah } },
    });
    if (result.count !== 1) {
      const alat = await tx.alat.findUnique({ where: { id: detail.alatId } });
      throw new AppError(409, 'INSUFFICIENT_STOCK', `Stok ${alat?.nama ?? 'alat'} tidak cukup`, {
        alatId: detail.alatId,
        diminta: detail.jumlah,
        tersedia: alat?.availableStock ?? 0,
      });
    }
  }

  // 3. Audit log di transaksi yang sama
  await logAudit(tx, {
    actorId: actor.userId,
    actorRole: actor.role,
    action: 'APPROVE_PEMINJAMAN',
    entity: 'Peminjaman',
    entityId: id,
    detail: { items: details.map((d) => ({ alatId: d.alatId, jumlah: d.jumlah })) },
  });
});
```

Pengembalian:

```ts
await prisma.$transaction(async (tx) => {
  const claimed = await tx.peminjaman.updateMany({
    where: { id, status: 'DISETUJUI' },
    data: { status: 'DIKEMBALIKAN', tanggalDikembalikan: new Date() },
  });
  if (claimed.count !== 1) throw new AppError(409, 'INVALID_STATUS_TRANSITION', '...');

  const details = await tx.detailPeminjaman.findMany({ where: { peminjamanId: id } });
  for (const detail of details) {
    await tx.alat.update({
      where: { id: detail.alatId },
      data: { availableStock: { increment: detail.jumlah } },
    });
  }

  await logAudit(tx, { /* RETURN_PEMINJAMAN */ });
});
```

Penolakan: hanya *claim* status → `DITOLAK` + simpan `alasanPenolakan` + `logAudit`. Tidak menyentuh stok.

> `logAudit` belum ada (tugas D). Sepakati signature `logAudit(tx, payload)` sekarang, supaya C bisa menulis transaksi dan D tinggal mengisi helper-nya.

## 4. Yang diminta dari A

1. Setujui/tolak keputusan stok di bagian 1 (satu kalimat balasan cukup).
2. Tambahkan `StatusPeminjaman`, `Peminjaman`, `DetailPeminjaman`, `AuditLog`, `Alat` minimal, plus dua relasi baru di `User`.
3. Jalankan `npm run db:generate` + migrasi, dan pastikan `npm run typecheck --workspace=server` lulus (saat ini gagal karena Prisma Client belum di-generate dengan model baru).
4. Seed minimal: 1 kategori, 3 alat dengan `availableStock > 0`, 1 akun `ADMIN` dan 1 `USER`, 3 pengajuan contoh (`DIAJUKAN`, `DISETUJUI`, `DIKEMBALIKAN`).
5. Putuskan SQLite vs PostgreSQL sekarang. Kalau tetap SQLite untuk dev, pakai `String` + komentar; enum disiapkan untuk migrasi demo.

Setelah poin 1–4 beres, endpoint C bisa langsung ditulis tanpa menunggu modul lain.
