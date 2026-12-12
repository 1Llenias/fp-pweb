import type { Prisma } from '@prisma/client';
import type { ErrorCode } from '@fp-pweb/shared';
import { AppError } from '../utils/AppError.js';

// Satu-satunya pintu untuk mengubah stok alat (Alat.stokTersedia / Alat.stokTotal).
// Semua fungsi menerima `db`, yaitu client transaksi dari prisma.$transaction(async (tx) => ...),
// sehingga perubahan stok ikut di-rollback bersama perubahan lain jika transaksi gagal.
// `prisma` biasa juga bisa dipakai sebagai `db`, tetapi atomisitas lintas-tabel hanya terjamin
// di dalam transaksi.

export type DbClient = Prisma.TransactionClient;

export interface ItemStok {
  alatId: string;
  jumlah: number;
}

export interface PerubahanStok {
  alatId: string;
  sebelum: number;
  sesudah: number;
}

export interface PerubahanStokTotal {
  alatId: string;
  stokTotal: { sebelum: number; sesudah: number };
  stokTersedia: { sebelum: number; sesudah: number };
}

export interface KekuranganStok {
  alatId: string;
  nama: string;
  diminta: number;
  tersedia: number;
}

const ERR = {
  validasi: 'VALIDATION_ERROR',
  tidakAda: 'NOT_FOUND',
  stokKurang: 'INSUFFICIENT_STOCK',
  konflik: 'CONFLICT',
} satisfies Record<string, ErrorCode>;

function pastikanJumlahValid(jumlah: number): void {
  if (!Number.isInteger(jumlah) || jumlah <= 0) {
    throw new AppError(400, ERR.validasi, 'Jumlah harus berupa bilangan bulat positif', {
      jumlah: 'Harus berupa bilangan bulat lebih dari 0',
    });
  }
}

async function ambilAlat(db: DbClient, alatId: string) {
  const alat = await db.alat.findUnique({
    where: { id: alatId },
    select: { id: true, nama: true, stokTotal: true, stokTersedia: true },
  });
  if (!alat) {
    throw new AppError(404, ERR.tidakAda, 'Alat tidak ditemukan');
  }
  return alat;
}

// Membaca stok tersedia saat ini. 404 jika alat tidak ada.
export async function getStokTersedia(db: DbClient, alatId: string): Promise<number> {
  const alat = await ambilAlat(db, alatId);
  return alat.stokTersedia;
}

// Mengurangi stok (dipakai saat PERSETUJUAN). Pengecekan dan pengurangan dilakukan
// dalam SATU query (UPDATE ... WHERE stokTersedia >= jumlah), jadi dua persetujuan yang
// berjalan bersamaan tidak mungkin sama-sama lolos. 409 INSUFFICIENT_STOCK jika tidak cukup.
export async function kurangiStok(
  db: DbClient,
  alatId: string,
  jumlah: number,
): Promise<PerubahanStok> {
  pastikanJumlahValid(jumlah);

  const hasil = await db.alat.updateMany({
    where: { id: alatId, stokTersedia: { gte: jumlah } },
    data: { stokTersedia: { decrement: jumlah } },
  });

  // Dibaca SETELAH update: untuk pesan error yang akurat dan nilai "sesudah".
  const alat = await ambilAlat(db, alatId); // 404 jika alat memang tidak ada

  if (hasil.count === 0) {
    throw new AppError(
      409,
      ERR.stokKurang,
      `Stok ${alat.nama} tidak mencukupi (tersedia ${alat.stokTersedia}, diminta ${jumlah})`,
      { alatId, nama: alat.nama, diminta: jumlah, tersedia: alat.stokTersedia },
    );
  }

  return { alatId, sebelum: alat.stokTersedia + jumlah, sesudah: alat.stokTersedia };
}

// Menambah stok (dipakai saat PENGEMBALIAN). Stok tersedia tidak boleh melebihi stokTotal.
export async function tambahStok(
  db: DbClient,
  alatId: string,
  jumlah: number,
): Promise<PerubahanStok> {
  pastikanJumlahValid(jumlah);

  const alat = await ambilAlat(db, alatId);
  if (alat.stokTersedia + jumlah > alat.stokTotal) {
    throw new AppError(
      409,
      ERR.konflik,
      `Stok ${alat.nama} akan melebihi stok total (tersedia ${alat.stokTersedia}, total ${alat.stokTotal}, tambah ${jumlah})`,
      { alatId, nama: alat.nama, tersedia: alat.stokTersedia, total: alat.stokTotal, tambah: jumlah },
    );
  }

  // `stokTersedia: alat.stokTersedia` memastikan nilainya belum diubah proses lain sejak dibaca.
  const hasil = await db.alat.updateMany({
    where: { id: alatId, stokTersedia: alat.stokTersedia },
    data: { stokTersedia: { increment: jumlah } },
  });
  if (hasil.count === 0) {
    throw new AppError(409, ERR.konflik, `Stok ${alat.nama} baru saja diubah proses lain, silakan coba lagi`);
  }

  return { alatId, sebelum: alat.stokTersedia, sesudah: alat.stokTersedia + jumlah };
}

// Mengubah stokTotal lewat form alat (CRUD). Jumlah yang sedang tidak tersedia
// (dipinjam / maintenance / rusak) = stokTotal - stokTersedia dan dipertahankan,
// sehingga stokTersedia ikut dihitung ulang. stokTotal baru tidak boleh lebih kecil darinya.
export async function ubahStokTotal(
  db: DbClient,
  alatId: string,
  stokTotalBaru: number,
): Promise<PerubahanStokTotal> {
  if (!Number.isInteger(stokTotalBaru) || stokTotalBaru < 0) {
    throw new AppError(400, ERR.validasi, 'Stok total harus berupa bilangan bulat >= 0', {
      stokTotal: 'Harus berupa bilangan bulat >= 0',
    });
  }

  const alat = await ambilAlat(db, alatId);
  const tidakTersedia = alat.stokTotal - alat.stokTersedia;

  if (stokTotalBaru < tidakTersedia) {
    throw new AppError(
      409,
      ERR.konflik,
      `Stok total tidak boleh kurang dari ${tidakTersedia} (jumlah yang sedang dipinjam atau tidak tersedia)`,
      { stokTotal: `Minimal ${tidakTersedia}` },
    );
  }

  const tersediaBaru = stokTotalBaru - tidakTersedia;
  const hasil = await db.alat.updateMany({
    where: { id: alatId, stokTotal: alat.stokTotal, stokTersedia: alat.stokTersedia },
    data: { stokTotal: stokTotalBaru, stokTersedia: tersediaBaru },
  });
  if (hasil.count === 0) {
    throw new AppError(409, ERR.konflik, `Stok ${alat.nama} baru saja diubah proses lain, silakan coba lagi`);
  }

  return {
    alatId,
    stokTotal: { sebelum: alat.stokTotal, sesudah: stokTotalBaru },
    stokTersedia: { sebelum: alat.stokTersedia, sesudah: tersediaBaru },
  };
}

// Mengecek banyak item sekaligus TANPA mengubah apa pun. Mengembalikan daftar alat yang
// stoknya kurang (kosong = semua cukup). Untuk validasi awal pengajuan dan cek ketersediaan kit.
// BUKAN pengganti kurangiStok: pengurangan stok yang sebenarnya tetap lewat kurangiStok.
export async function cariKekuranganStok(
  db: DbClient,
  items: ItemStok[],
): Promise<KekuranganStok[]> {
  const diminta = new Map<string, number>();
  for (const item of items) {
    pastikanJumlahValid(item.jumlah);
    diminta.set(item.alatId, (diminta.get(item.alatId) ?? 0) + item.jumlah);
  }

  const ids = [...diminta.keys()];
  const daftarAlat = await db.alat.findMany({
    where: { id: { in: ids } },
    select: { id: true, nama: true, stokTersedia: true },
  });

  if (daftarAlat.length !== ids.length) {
    const ada = new Set(daftarAlat.map((a) => a.id));
    const hilang = ids.filter((id) => !ada.has(id));
    throw new AppError(404, ERR.tidakAda, 'Sebagian alat tidak ditemukan', {
      alatId: hilang.join(', '),
    });
  }

  return daftarAlat
    .filter((a) => (diminta.get(a.id) ?? 0) > a.stokTersedia)
    .map((a) => ({
      alatId: a.id,
      nama: a.nama,
      diminta: diminta.get(a.id) ?? 0,
      tersedia: a.stokTersedia,
    }));
}

// Mengubah stokTotal dan stokTersedia SEKALIGUS dengan selisih (delta), dalam satu update atomik.
// Dipakai Unit Tracking: menambah/menghapus unit (stokTotal berubah) dan mengubah status unit
// (stokTersedia berubah). Hasil akhir harus memenuhi 0 <= stokTersedia <= stokTotal.
export async function sesuaikanStok(
  db: DbClient,
  alatId: string,
  deltaTotal: number,
  deltaTersedia: number,
): Promise<PerubahanStokTotal> {
  if (!Number.isInteger(deltaTotal) || !Number.isInteger(deltaTersedia)) {
    throw new AppError(400, ERR.validasi, 'Selisih stok harus berupa bilangan bulat');
  }

  const alat = await ambilAlat(db, alatId);
  const totalBaru = alat.stokTotal + deltaTotal;
  const tersediaBaru = alat.stokTersedia + deltaTersedia;

  if (tersediaBaru < 0) {
    throw new AppError(
      409,
      ERR.stokKurang,
      `Stok ${alat.nama} tidak cukup untuk perubahan ini (tersedia ${alat.stokTersedia}). Periksa peminjaman yang sedang berjalan.`,
      { alatId, nama: alat.nama, tersedia: alat.stokTersedia, perubahan: deltaTersedia },
    );
  }
  if (totalBaru < 0 || tersediaBaru > totalBaru) {
    throw new AppError(
      409,
      ERR.konflik,
      `Perubahan stok ${alat.nama} tidak valid (total ${alat.stokTotal} -> ${totalBaru}, tersedia ${alat.stokTersedia} -> ${tersediaBaru})`,
      { alatId, nama: alat.nama, total: totalBaru, tersedia: tersediaBaru },
    );
  }

  // Syarat `where` memastikan nilainya belum diubah proses lain sejak dibaca.
  const hasil = await db.alat.updateMany({
    where: { id: alatId, stokTotal: alat.stokTotal, stokTersedia: alat.stokTersedia },
    data: { stokTotal: totalBaru, stokTersedia: tersediaBaru },
  });
  if (hasil.count === 0) {
    throw new AppError(409, ERR.konflik, `Stok ${alat.nama} baru saja diubah proses lain, silakan coba lagi`);
  }

  return {
    alatId,
    stokTotal: { sebelum: alat.stokTotal, sesudah: totalBaru },
    stokTersedia: { sebelum: alat.stokTersedia, sesudah: tersediaBaru },
  };
}