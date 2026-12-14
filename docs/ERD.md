# ERD: Manajemen Peminjaman Alat IoT

Sumber kebenaran skema: `server/prisma/schema.prisma`. Diagram ini dirender langsung oleh GitHub.

```mermaid
erDiagram
    User ||--o{ Peminjaman : mengajukan
    User ||--o{ Peminjaman : memproses
    User ||--o{ UnitAlat : peminjam_terakhir
    User ||--o{ AuditLog : melakukan
    Kategori ||--o{ Alat : mengelompokkan
    Alat ||--o{ UnitAlat : memiliki
    Alat ||--o{ DetailPeminjaman : dipinjam_dalam
    Alat ||--o{ KitItem : tersusun_dalam
    Kit ||--o{ KitItem : berisi
    Peminjaman ||--|{ DetailPeminjaman : memuat

    User {
        string id PK
        string email UK
        string role
        int trustScore
    }
    Kategori {
        string id PK
        string nama UK
    }
    Alat {
        string id PK
        string kategoriId FK
        int stokTotal
        int stokTersedia
        boolean lacakUnit
    }
    UnitAlat {
        string id PK
        string kode UK
        string alatId FK
        StatusUnit status
        string peminjamTerakhirId FK
    }
    Kit {
        string id PK
        string nama UK
    }
    KitItem {
        string kitId PK
        string alatId PK
        int jumlah
    }
    Peminjaman {
        string id PK
        string userId FK
        StatusPeminjaman status
        datetime tanggalPinjam
        datetime tanggalKembali
        string diprosesOlehId FK
    }
    DetailPeminjaman {
        string id PK
        string peminjamanId FK
        string alatId FK
        int jumlah
    }
    AuditLog {
        string id PK
        string userId FK
        string aksi
        string entitas
        string entitasId
        json dataSebelum
        json dataSesudah
    }
```

## Pemenuhan syarat brief

| Syarat | Dipenuhi oleh |
|---|---|
| Minimal 4 tabel | 9 tabel: `User`, `Kategori`, `Alat`, `UnitAlat`, `Kit`, `KitItem`, `Peminjaman`, `DetailPeminjaman`, `AuditLog` |
| Relasi induk-detail | `Peminjaman` 1-N `DetailPeminjaman` |
| Many-to-many lewat tabel penghubung | `Kit` N-M `Alat` lewat `KitItem` (PK komposit `kitId + alatId`) |
| Cegah item duplikat | `@@unique([peminjamanId, alatId])` pada `DetailPeminjaman` |
| Log perubahan | `AuditLog` (data sebelum dan sesudah dalam JSON) |

## Keputusan pemodelan

1. **Stok hibrida.** `Alat.stokTersedia` adalah sumber kebenaran transaksi. `UnitAlat` hanya diisi untuk alat `lacakUnit = true`. Transaksi persetujuan jadi sederhana dan dashboard cukup `groupBy` pada satu tabel.
2. **Overdue diturunkan, tidak disimpan.** Enum hanya memuat 4 status. Overdue = `DISETUJUI` dan `tanggalKembali < sekarang`, sehingga tidak ada data basi dan tidak bergantung pada cron.
3. **`onDelete: Restrict`** pada relasi ke data riwayat (`DetailPeminjaman` -> `Alat`, `Peminjaman` -> `User`, `Alat` -> `Kategori`). Data yang sudah dipakai transaksi tidak bisa terhapus diam-diam.
4. **ID `cuid` bertipe String** di semua tabel, mengikuti `User.id`.
5. **`User` hanya ditambah** kolom `trustScore` dan relasi. Field yang dipakai modul auth tidak berubah, dan `role` tetap `String`.
6. **Status unit disinkronkan dengan transaksi.** Untuk alat `lacakUnit = true`, `stokTersedia` = jumlah unit `READY`. Persetujuan dan pengembalian peminjaman tidak hanya memotong/mengembalikan stok, tetapi juga mengubah `UnitAlat.status` (`READY` <-> `DIPINJAM`) dan mencatat `peminjamTerakhirId`, sehingga angka stok dan daftar unit tidak pernah bertentangan. Stok tetap diubah lewat `stok.service.ts`; unit hanya diubah statusnya supaya tidak terjadi pemotongan ganda.

## Constraint di luar Prisma (migrasi SQL terpisah)

Prisma belum dapat menyatakan `CHECK` constraint di `schema.prisma`, sehingga ditambahkan lewat migrasi SQL
`stok_check`. Ini lapis pengaman kedua setelah validasi di kode:

```sql
ALTER TABLE "Alat" ADD CONSTRAINT "Alat_stok_check"
  CHECK ("stokTotal" >= 0 AND "stokTersedia" >= 0 AND "stokTersedia" <= "stokTotal");

ALTER TABLE "DetailPeminjaman" ADD CONSTRAINT "DetailPeminjaman_jumlah_check"
  CHECK ("jumlah" > 0);

ALTER TABLE "KitItem" ADD CONSTRAINT "KitItem_jumlah_check"
  CHECK ("jumlah" > 0);

ALTER TABLE "Peminjaman" ADD CONSTRAINT "Peminjaman_tanggal_check"
  CHECK ("tanggalKembali" >= "tanggalPinjam");
```

## Tabel tambahan di migrasi berikutnya

Tabel untuk fitur P1 anggota lain (misalnya `Waitlist`, `LaporanKerusakan`, `FotoSerahTerima`) dan tabel
`UnitDipinjam` (unit fisik mana yang dipinjam) **tidak ada di migrasi pertama**. Tabel itu ditambahkan lewat
migrasi baru begitu pemiliknya memastikan fitur tersebut dikerjakan, sehingga tidak ada tabel yang menganggur.

`UnitDipinjam` juga menjadi batas yang diketahui saat ini: karena relasi unit -> peminjaman belum ada,
pengembalian memprioritaskan unit dengan `peminjamTerakhirId` yang sama lalu memakai unit `DIPINJAM` lain bila
kurang. Skenario satu user dengan dua pinjaman aktif pada alat yang sama belum dibedakan per unit.