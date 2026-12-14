import type { StatusPeminjaman, VerifikasiBeritaAcara } from '@fp-pweb/shared';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { ERR } from '../utils/errors.js';

export async function getVerifikasiByKode(kode: string): Promise<VerifikasiBeritaAcara> {
  const trimmed = kode.trim();
  if (!trimmed) {
    throw new AppError(400, ERR.validasi, 'Kode verifikasi wajib diisi');
  }

  const row = await prisma.peminjaman.findUnique({
    where: { kodeVerifikasi: trimmed },
    select: {
      id: true,
      kodeVerifikasi: true,
      status: true,
      tanggalPinjam: true,
      tanggalKembali: true,
      keperluan: true,
      diprosesOlehId: true,
      diprosesPada: true,
      dikembalikanPada: true,
      createdAt: true,
      user: { select: { name: true } },
      diprosesOleh: { select: { name: true } },
      detail: {
        orderBy: { id: 'asc' },
        select: {
          alatId: true,
          jumlah: true,
          alat: { select: { nama: true } },
        },
      },
    },
  });

  if (!row) {
    throw new AppError(404, ERR.tidakAda, 'Kode verifikasi berita acara tidak ditemukan');
  }

  return {
    id: row.id,
    kodeVerifikasi: row.kodeVerifikasi,
    status: row.status as StatusPeminjaman,
    pemohonNama: row.user.name,
    diprosesOlehNama: row.diprosesOleh?.name ?? null,
    autoApproved: Boolean(row.diprosesPada && !row.diprosesOlehId),
    tanggalPinjam: row.tanggalPinjam.toISOString(),
    tanggalKembali: row.tanggalKembali.toISOString(),
    keperluan: row.keperluan,
    diprosesPada: row.diprosesPada ? row.diprosesPada.toISOString() : null,
    dikembalikanPada: row.dikembalikanPada ? row.dikembalikanPada.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    detail: row.detail.map((item) => ({
      alatId: item.alatId,
      namaAlat: item.alat.nama,
      jumlah: item.jumlah,
    })),
  };
}
