# Skenario Uji — Modul Peminjaman (C)

Status: **draft** · Pemilik: Anggota C (pengumpul skenario) · Kontributor: semua anggota

Brief meminta **positive case dan negative case**, dengan tiga skenario inti untuk modul transaksi:

1. persetujuan berhasil,
2. stok tidak cukup (transaksi rollback),
3. permintaan berulang / approve dua kali.

Setiap skenario harus punya bukti yang bisa ditunjukkan saat demo. Format bukti ada di bagian 4.

---

## 1. Prasyarat

- Seed berisi minimal 1 akun `ADMIN`, 1 akun `USER`, dan alat dengan `stokTersedia` yang diketahui pasti.
- Dua browser/profil berbeda: satu login admin, satu login user.
- Alat bantu: `curl`/Postman, Prisma Studio (`npm run db:studio`), dan tab Network browser.
- Semua langkah dicatat dengan **waktu** dan **ID pengajuan** agar bukti bisa dicocokkan.

## 2. Skenario inti (wajib)

### T-C1 — Persetujuan berhasil (positive)

| | |
| --- | --- |
| **Tujuan** | Membuktikan approve mengubah stok + status + audit log dalam satu transaksi |
| **Prasyarat** | Pengajuan `PJM-...` berstatus `DIAJUKAN` dengan 2 item; `stokTersedia` awal dicatat |
| **Langkah** | 1) Catat stok awal tiap alat. 2) Login admin. 3) `POST /api/peminjaman/:id/setujui`. 4) Baca respons. 5) Cek DB + `AuditLog`. |
| **Hasil yang diharapkan** | `200`; `status` = `DISETUJUI`; `stokTersedia` tiap alat turun tepat sebesar `jumlah`; `diprosesOlehId` & `diprosesPada` terisi; muncul 1 baris `AuditLog` dengan `aksi = PEMINJAMAN_DISETUJUI`; pengajuan hilang dari filter `DIAJUKAN`. |
| **Negative yang dicek sekaligus** | Request yang sama tanpa token → `401`. Login sebagai `USER` → `403`. |

### T-C2 — Stok tidak cukup (rollback)

| | |
| --- | --- |
| **Tujuan** | Membuktikan transaksi **tidak setengah jalan** ketika satu item gagal |
| **Prasyarat** | Pengajuan `DIAJUKAN` berisi item X (stok cukup) dan item Y (stok sengaja diturunkan jadi 0 lewat Prisma Studio sebelum uji) |
| **Langkah** | 1) Catat stok X dan Y. 2) `POST .../setujui`. 3) Baca error. 4) Cek stok X, status, dan `AuditLog`. |
| **Hasil yang diharapkan** | `409 INSUFFICIENT_STOCK` dengan `details.alatId` = Y; **stok X tidak berubah**; status tetap `DIAJUKAN`; **tidak ada** `AuditLog` baru. Ini bukti rollback. |
| **Bukti kunci** | Screenshot stok X sebelum/sesudah + respons 409. Kalau stok X ikut turun, transaksi salah. |

### T-C3 — Permintaan berulang (idempotensi status)

| | |
| --- | --- |
| **Tujuan** | Membuktikan approve ganda tidak memotong stok dua kali |
| **Prasyarat** | Pengajuan `DIAJUKAN` dengan stok cukup |
| **Langkah** | 1) Catat stok. 2) Kirim `POST .../setujui` dua kali berurutan. 3) (Opsional) Kirim dua request paralel dengan `curl` + `&`. 4) Cek stok & `AuditLog`. |
| **Hasil yang diharapkan** | Request 1 → `200`. Request 2 → `409 INVALID_STATUS_TRANSITION`. Stok turun **sekali**. `AuditLog` hanya 1 baris. |
| **Catatan** | Uji ini juga relevan untuk tombol UI: klik "Setujui" dua kali cepat (double click) harus menghasilkan satu aksi saja. |

## 3. Skenario tambahan (negative & edge case)

| ID | Kasus | Langkah | Ekspektasi |
| --- | --- | --- | --- |
| T-C4 | Tolak tanpa alasan | `POST .../tolak` body `{}` | `400 VALIDATION_ERROR` (`details.alasanTolak`), status tidak berubah |
| T-C5 | Tolak pengajuan yang sudah disetujui | `POST .../tolak` pada status `DISETUJUI` | `409 INVALID_STATUS_TRANSITION` |
| T-C6 | Kembalikan pengajuan yang belum disetujui | `POST .../kembalikan` pada status `DIAJUKAN` | `409 INVALID_STATUS_TRANSITION`, stok tidak naik |
| T-C7 | Kembalikan dua kali | `POST .../kembalikan` dua kali | `200` lalu `409 INVALID_STATUS_TRANSITION`; stok naik **sekali** |
| T-C8 | User membuka pengajuan orang lain | Login user B, `GET /api/peminjaman/:id` milik user A | `403 FORBIDDEN` |
| T-C9 | ID tidak ada | `GET /api/peminjaman/ngawur` | `404 NOT_FOUND` |
| T-C10 | Token kedaluwarsa/rusak | Header `Bearer abc` | `401 INVALID_TOKEN`, UI redirect ke `/login` |
| T-C11 | Filter + pagination konsisten | `?status=DIAJUKAN&page=2&limit=5` | `items.length <= 5`, `pagination.total` = jumlah seluruh data `DIAJUKAN` |
| T-C12 | Sort tidak valid | `?sortBy=password` | Diabaikan, fallback `createdAt` (tidak error 500) |
| T-C13 | Kembalikan setelah lewat tenggat | `tanggalKembali` di masa lalu, `return` | `200`, status `DIKEMBALIKAN`, `isLate` sebelumnya `true` |
| T-C14 (B) | Item duplikat dalam satu pengajuan | Buat pengajuan dengan alat sama 2 baris | `400` atau digabung; DB menolak lewat `@@unique([peminjamanId, alatId])` |
| T-C15 (B) | Jumlah melebihi stok saat submit | Buat pengajuan `jumlah > stokTersedia` | `400`/`409`, tidak tersimpan |
| T-C16 (D) | Dashboard sesuai data | Bandingkan angka dashboard dengan `count()` DB | Sama persis, bukan hanya halaman yang tampil |

## 4. Format bukti yang dikumpulkan

Untuk setiap skenario simpan di `docs/evidence/` (atau lampirkan di README):

1. **Request**: method, URL lengkap, header auth (token disensor), body.
2. **Respons**: status code + body JSON utuh (bukan hanya "berhasil").
3. **Before/after DB**: screenshot Prisma Studio atau hasil query untuk `Alat.stokTersedia` dan `Peminjaman.status`.
4. **AuditLog**: baris yang dihasilkan (id, action, actorRole, createdAt).
5. **Screenshot UI** untuk alur yang sama (opsional tapi menambah nilai demo).

Nama file yang disarankan: `T-C1-approve-berhasil.md` berisi tabel langkah + blok JSON + gambar.

## 5. Ringkasan hasil (diisi saat pengujian)

| ID | Tanggal | Penguji | Hasil | Catatan |
| --- | --- | --- | --- | --- |
| T-C1 | | | ⬜ | |
| T-C2 | | | ⬜ | |
| T-C3 | | | ⬜ | |
| T-C4 | | | ⬜ | |
| T-C5 | | | ⬜ | |
| T-C6 | | | ⬜ | |
| T-C7 | | | ⬜ | |
| T-C8 | | | ⬜ | |
| T-C9 | | | ⬜ | |
| T-C10 | | | ⬜ | |
| T-C11 | | | ⬜ | |
| T-C12 | | | ⬜ | |
| T-C13 | | | ⬜ | |
| T-C14 (B) | | | ⬜ | |
| T-C15 (B) | | | ⬜ | |
| T-C16 (D) | | | ⬜ | |

`✅` lulus · `❌` gagal · `⚠️` lulus dengan catatan
