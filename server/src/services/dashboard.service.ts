import type { DashboardRingkasan } from '@fp-pweb/shared';
import { StatusPeminjaman, StatusUnit } from '@fp-pweb/shared';
import { prisma } from '../lib/prisma.js';

// Semua angka dihitung dari SELURUH data (query count agregat), bukan halaman yang tampil.
export async function getRingkasan(): Promise<DashboardRingkasan> {
  const [
    peminjamanCounts,
    unitCounts,
    perKategori,
    totalPeminjaman,
    totalAlat,
    totalKategori,
  ] = await Promise.all([
    Promise.all(
      Object.values(StatusPeminjaman).map((status) =>
        prisma.peminjaman.count({ where: { status } }),
      ),
    ),
    Promise.all(
      Object.values(StatusUnit).map((status) => prisma.unitAlat.count({ where: { status } })),
    ),
    prisma.kategori.findMany({
      select: { id: true, nama: true, _count: { select: { alat: true } } },
      orderBy: { nama: 'asc' },
    }),
    prisma.peminjaman.count(),
    prisma.alat.count(),
    prisma.kategori.count(),
  ]);

  const peminjamanPerStatus = Object.fromEntries(
    Object.values(StatusPeminjaman).map((status, index) => [status, peminjamanCounts[index] ?? 0]),
  ) as Record<(typeof StatusPeminjaman)[keyof typeof StatusPeminjaman], number>;

  const unitPerStatus = Object.fromEntries(
    Object.values(StatusUnit).map((status, index) => [status, unitCounts[index] ?? 0]),
  ) as Record<(typeof StatusUnit)[keyof typeof StatusUnit], number>;

  return {
    totalPeminjaman,
    totalAlat,
    totalKategori,
    peminjamanPerStatus,
    unitPerStatus,
    alatPerKategori: perKategori.map((row) => ({
      kategoriId: row.id,
      nama: row.nama,
      jumlahAlat: row._count.alat,
    })),
    generatedAt: new Date().toISOString(),
  };
}
