# State Machine Peminjaman (Modul C)

Status: **draft untuk direview A, B, dan D** · Pemilik: Anggota C · Terakhir diubah: 10 Desember 2026

Dokumen ini adalah acuan tunggal untuk:

- status yang dipakai di `schema.prisma` (enum atau `String`),
- perpindahan status yang valid dan siapa yang boleh melakukannya,
- tindakan yang diizinkan per status (deliverable C di brief),
- aturan transaksi database yang wajib dipakai endpoint C.

Semua aturan di sini **harus ditegakkan di backend**. Tombol di UI hanya menyembunyikan aksi; keamanan tetap di server.

---

## 1. Daftar status

| Status | Disimpan di DB | Arti |
| --- | --- | --- |
| `DIAJUKAN` | ya | User sudah submit pengajuan, menunggu keputusan admin. Stok **belum** dipotong. |
| `DISETUJUI` | ya | Admin menyetujui, stok sudah dipotong. Alat dianggap sedang dipinjam. |
| `DIKEMBALIKAN` | ya | Alat sudah kembali, stok sudah ditambahkan lagi. Status akhir. |
| `DITOLAK` | ya | Admin menolak pengajuan (alasan wajib). Stok tidak pernah berubah. Status akhir. |
| `DIBATALKAN` | ya | User membatalkan pengajuannya sendiri sebelum diproses. Status akhir. |
| `TERLAMBAT` | **tidak** | Turunan: `status = DISETUJUI` dan `now > tanggalKembaliRencana`. Dihitung saat query, bukan kolom. |

Alasan `TERLAMBAT` tidak disimpan: kalau dijadikan status, kita butuh cron untuk mengubahnya dan riwayat status jadi ambigu. Cukup hitung di backend (`where: { status: 'DISETUJUI', tanggalKembaliRencana: { lt: new Date() } }`).

**Minimal 4 status + 1 percabangan** yang diminta brief terpenuhi: `DIAJUKAN` bercabang ke `DISETUJUI` / `DITOLAK` (dan `DIBATALKAN`), lalu `DISETUJUI → DIKEMBALIKAN`.

## 2. Diagram

```mermaid
stateDiagram-v2
    [*] --> DIAJUKAN: User submit pengajuan
    DIAJUKAN --> DISETUJUI: Admin setujui (stok cukup)
    DIAJUKAN --> DITOLAK: Admin tolak (alasan wajib)
    DIAJUKAN --> DIBATALKAN: User batalkan sendiri
    DISETUJUI --> DIKEMBALIKAN: Admin catat pengembalian
    DISETUJUI --> TERLAMBAT: turunan bila lewat tenggat
    TERLAMBAT --> DIKEMBALIKAN: Admin catat pengembalian
    DITOLAK --> [*]
    DIKEMBALIKAN --> [*]
    DIBATALKAN --> [*]
```

## 3. Matriks transisi (kontrak backend)

| Aksi | Endpoint | Dari | Ke | Aktor | Prasyarat | Efek database |
| --- | --- | --- | --- | --- | --- | --- |
| Setujui | `POST /api/peminjaman/:id/approve` | `DIAJUKAN` | `DISETUJUI` | `ADMIN` | semua item stok cukup; status masih `DIAJUKAN` | `availableStock -= jumlah` tiap item, `diprosesById/At`, `AuditLog` |
| Tolak | `POST /api/peminjaman/:id/reject` | `DIAJUKAN` | `DITOLAK` | `ADMIN` | `alasan` wajib, tidak kosong (min. 5 karakter) | `alasanPenolakan`, `diprosesById/At`, `AuditLog` |
| Catat kembali | `POST /api/peminjaman/:id/return` | `DISETUJUI` atau `TERLAMBAT` | `DIKEMBALIKAN` | `ADMIN` | status bukan status akhir | `availableStock += jumlah`, `tanggalDikembalikan`, `AuditLog` |
| Batalkan | `POST /api/peminjaman/:id/cancel` | `DIAJUKAN` | `DIBATALKAN` | `USER` (pemilik) | `userId` = pemilik pengajuan | `AuditLog` |

Transisi di luar tabel ini **ditolak** dengan `409 INVALID_STATUS_TRANSITION`. Contoh yang harus ditolak: setujui dua kali, tolak pengajuan yang sudah disetujui, kembalikan pengajuan yang masih `DIAJUKAN`.

## 4. Tabel tindakan yang diizinkan per status

Deliverable brief untuk C. `✓` = boleh, `✗` = ditolak backend (bukan sekadar tombol disembunyikan).

| Tindakan | Aktor | DIAJUKAN | DISETUJUI | DIKEMBALIKAN | DITOLAK | DIBATALKAN |
| --- | --- | --- | --- | --- | --- | --- |
| Lihat daftar & detail | ADMIN | ✓ | ✓ | ✓ | ✓ | ✓ |
| Lihat detail milik sendiri | USER | ✓ | ✓ | ✓ | ✓ | ✓ |
| Buat pengajuan | USER | — (B) | — | — | — | — |
| Ubah item pengajuan | USER | ✓ (B) | ✗ | ✗ | ✗ | ✗ |
| Batalkan pengajuan | USER | ✓ | ✗ | ✗ | ✗ | ✗ |
| Setujui | ADMIN | ✓ | ✗ | ✗ | ✗ | ✗ |
| Tolak | ADMIN | ✓ | ✗ | ✗ | ✗ | ✗ |
| Catat pengembalian | ADMIN | ✗ | ✓ | ✗ | ✗ | ✗ |
| Hapus pengajuan | — | ✗ | ✗ | ✗ | ✗ | ✗ |
| Filter/sort/pagination admin | ADMIN | ✓ | ✓ | ✓ | ✓ | ✓ |

Catatan: "Ubah item" milik B. C hanya menegakkan bahwa edit **hanya** boleh saat `DIAJUKAN`; kalau B belum membuat endpoint edit, baris ini tetap jadi acuan review.

## 5. Status yang ditampilkan ke user

| Kondisi DB | Label UI | Tone |
| --- | --- | --- |
| `DIAJUKAN` | Diajukan | warning (kuning) |
| `DISETUJUI` + belum lewat tenggat | Disetujui | success (hijau) |
| `DISETUJUI` + lewat tenggat | Terlambat | danger (merah) |
| `DIKEMBALIKAN` | Dikembalikan | neutral |
| `DITOLAK` | Ditolak | danger |
| `DIBATALKAN` | Dibatalkan | neutral |

Label turunan `Terlambat` dihitung di frontend dari `status === 'DISETUJUI' && new Date() > new Date(tanggalKembaliRencana)`.

## 6. Invarian yang harus selalu benar

1. `0 <= Alat.availableStock <= Alat.totalStock`.
2. Tidak ada `DetailPeminjaman` dengan `jumlah <= 0`.
3. Satu `alatId` maksimal muncul sekali per `Peminjaman` (`@@unique([peminjamanId, alatId])`).
4. `tanggalKembaliRencana > tanggalPinjam`.
5. Setiap perubahan status menghasilkan tepat satu baris `AuditLog` **di dalam transaksi yang sama**.
6. Pengajuan berstatus `DITOLAK` / `DIBATALKAN` tidak pernah mengubah stok.
7. Setelah `DIKEMBALIKAN`, stok kembali ke nilai sebelum persetujuan (kecuali ada penyesuaian manual admin, yang juga harus ber-audit log).

## 7. Aturan transaksi (ringkas)

Persetujuan **wajib** memakai `prisma.$transaction` dengan urutan:

1. *Claim* status: `updateMany({ where: { id, status: 'DIAJUKAN' } })`. Kalau `count !== 1` → `409`, transaksi dibatalkan. Ini yang mencegah persetujuan ganda saat tombol diklik dua kali / dua admin bersamaan.
2. Kurangi stok dengan **conditional update** per item (`where: { id, availableStock: { gte: jumlah } }`). Kalau `count !== 1` → `409 INSUFFICIENT_STOCK` dengan `details` berisi alat mana yang kurang. Jangan pakai pola baca-dulu-lalu-tulis tanpa guard.
3. Tulis `AuditLog`.
4. Commit. Jika langkah 1–3 gagal di titik mana pun, seluruh perubahan di-rollback (stok tidak berkurang, status tidak berubah).

Detail implementasi + blok Prisma ada di [`docs/schema-proposal-c.md`](./schema-proposal-c.md).

Pengembalian memakai pola yang sama: *claim* status (`DISETUJUI`), tambah stok, tulis log. Penolakan: *claim* status `DIAJUKAN`, tulis alasan, tulis log, tanpa menyentuh stok.

## 8. Kode error yang dipakai modul ini

| Kode | HTTP | Kapan |
| --- | --- | --- |
| `INVALID_STATUS_TRANSITION` | 409 | Aksi tidak valid untuk status saat ini, termasuk klik ganda |
| `INSUFFICIENT_STOCK` | 409 | Stok salah satu item tidak cukup (sertakan `details`) |
| `REJECTION_REASON_REQUIRED` | 400 | Tolak tanpa alasan / alasan terlalu pendek |
| `NOT_FOUND` | 404 | ID pengajuan tidak ada |
| `FORBIDDEN` | 403 | USER membuka pengajuan milik orang lain, atau USER memanggil endpoint admin |
| `UNAUTHENTICATED` | 401 | Token tidak ada / kedaluwarsa |

## 9. Pertanyaan terbuka (mohon diputuskan A/B/D)

1. Apakah status `DIBATALKAN` dipakai? Kalau tidak, B tidak perlu endpoint cancel dan tabel tindakan cukup 4 status. **Rekomendasi C: dipakai**, karena murah dan mencegah user menumpuk pengajuan salah.
2. Apakah admin boleh menolak pengajuan yang sudah `DISETUJUI` (misal alat ternyata rusak)? **Rekomendasi C: tidak** — gunakan alur pengembalian + Incident Report (P1 C).
3. Apakah `tanggalKembaliRencana` boleh diubah admin saat menyetujui? **Rekomendasi C: tidak untuk P0**, agar logika transaksi tetap sederhana.
