import type { Prisma } from '@prisma/client';
import {
  ErrorCodes,
  type PaginatedResponse,
  type Peminjaman,
  type StatusPeminjaman,
} from '@fp-pweb/shared';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { buildPaginated, type ParsedListQuery } from '../utils/listQuery.js';
import type { PeminjamanAdminFilter } from '../validators/peminjamanAdmin.schema.js';
import { logAudit } from './audit.service.js';
import { kurangiStok, tambahStok } from './stok.service.js';
import { recomputeTrustScore } from './trust.service.js';

export const PEMINJAMAN_ADMIN_SORTABLE = [
  'createdAt',
  'tanggalPinjam',
  'tanggalKembali',
  'status',
] as const;
export type PeminjamanAdminSortField = (typeof PEMINJAMAN_ADMIN_SORTABLE)[number];

const peminjamanInclude = {
  user: { select: { id: true, name: true, email: true } },
  detail: {
    orderBy: { id: 'asc' },
    include: {
      alat: { select: { id: true, nama: true } },
    },
  },
} satisfies Prisma.PeminjamanInclude;

type PeminjamanRow = Prisma.PeminjamanGetPayload<{
  include: typeof peminjamanInclude;
}>;

function toPeminjaman(row: PeminjamanRow): Peminjaman {
  return {
    id: row.id,
    kodeVerifikasi: row.kodeVerifikasi,
    userId: row.userId,
    user: row.user,
    status: row.status as StatusPeminjaman,
    tanggalPinjam: row.tanggalPinjam.toISOString(),
    tanggalKembali: row.tanggalKembali.toISOString(),
    keperluan: row.keperluan,
    alasanTolak: row.alasanTolak,
    diprosesOlehId: row.diprosesOlehId,
    diprosesPada: row.diprosesPada ? row.diprosesPada.toISOString() : null,
    dikembalikanPada: row.dikembalikanPada ? row.dikembalikanPada.toISOString() : null,
    detail: row.detail.map((item) => ({
      id: item.id,
      peminjamanId: item.peminjamanId,
      alatId: item.alatId,
      jumlah: item.jumlah,
      alat: item.alat,
    })),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function buildOrderBy(
  sortBy: PeminjamanAdminSortField,
  sortOrder: 'asc' | 'desc',
): Prisma.PeminjamanOrderByWithRelationInput[] {
  const utama: Prisma.PeminjamanOrderByWithRelationInput =
    sortBy === 'tanggalPinjam'
      ? { tanggalPinjam: sortOrder }
      : sortBy === 'tanggalKembali'
        ? { tanggalKembali: sortOrder }
        : sortBy === 'status'
          ? { status: sortOrder }
          : { createdAt: sortOrder };
  return [utama, { id: 'asc' }];
}

function transisiDitolak(statusSekarang: string, aksi: string): AppError {
  return new AppError(
    409,
    ErrorCodes.INVALID_STATUS_TRANSITION,
    `Pengajuan berstatus ${statusSekarang} tidak dapat di-${aksi}`,
    { status: statusSekarang },
  );
}

async function ambilPeminjamanTx(tx: Prisma.TransactionClient, id: string) {
  const row = await tx.peminjaman.findUnique({
    where: { id },
    include: {
      detail: {
        orderBy: { alatId: 'asc' },
        select: { alatId: true, jumlah: true },
      },
    },
  });
  if (!row) {
    throw new AppError(404, ErrorCodes.NOT_FOUND, 'Peminjaman tidak ditemukan');
  }
  return row;
}

export async function listPeminjamanAdmin(
  query: ParsedListQuery<PeminjamanAdminSortField>,
  filter: PeminjamanAdminFilter,
): Promise<PaginatedResponse<Peminjaman>> {
  const where: Prisma.PeminjamanWhereInput = {
    ...(filter.status ? { status: filter.status } : {}),
    ...(filter.userId ? { userId: filter.userId } : {}),
    ...(query.search
      ? {
          OR: [
            { keperluan: { contains: query.search, mode: 'insensitive' } },
            { kodeVerifikasi: { contains: query.search, mode: 'insensitive' } },
            { user: { name: { contains: query.search, mode: 'insensitive' } } },
            { user: { email: { contains: query.search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const [rows, total] = await prisma.$transaction([
    prisma.peminjaman.findMany({
      where,
      orderBy: buildOrderBy(query.sortBy, query.sortOrder),
      skip: query.skip,
      take: query.limit,
      include: peminjamanInclude,
    }),
    prisma.peminjaman.count({ where }),
  ]);

  return buildPaginated(rows.map(toPeminjaman), total, query.page, query.limit);
}

// Menyetujui pengajuan dalam 1 transaksi atomik:
// 1. Klaim status DIAJUKAN -> DISETUJUI (cegah persetujuan ganda).
// 2. Kurangi stok semua item via stok.service (rollback otomatis bila 1 item kurang).
// 3. Catat AuditLog.
export async function setujuiPeminjaman(id: string, adminUserId: string): Promise<Peminjaman> {
  return prisma.$transaction(async (tx) => {
    const sebelum = await ambilPeminjamanTx(tx, id);

    if (sebelum.status !== 'DIAJUKAN') {
      throw transisiDitolak(sebelum.status, 'setujui');
    }

    const sekarang = new Date();
    const klaim = await tx.peminjaman.updateMany({
      where: { id, status: 'DIAJUKAN' },
      data: {
        status: 'DISETUJUI',
        diprosesOlehId: adminUserId,
        diprosesPada: sekarang,
      },
    });
    if (klaim.count !== 1) {
      throw transisiDitolak(sebelum.status, 'setujui');
    }

    const perubahanStok: Array<{ alatId: string; sebelum: number; sesudah: number }> = [];
    for (const item of sebelum.detail) {
      const hasil = await kurangiStok(tx, item.alatId, item.jumlah);
      perubahanStok.push({
        alatId: hasil.alatId,
        sebelum: hasil.sebelum,
        sesudah: hasil.sesudah,
      });
    }

    await logAudit(tx, {
      userId: adminUserId,
      aksi: 'PEMINJAMAN_DISETUJUI',
      entitas: 'Peminjaman',
      entitasId: id,
      dataSebelum: { status: sebelum.status },
      dataSesudah: {
        status: 'DISETUJUI',
        diprosesOlehId: adminUserId,
        diprosesPada: sekarang.toISOString(),
        stok: perubahanStok,
      },
    });

    const sesudah = await tx.peminjaman.findUniqueOrThrow({
      where: { id },
      include: peminjamanInclude,
    });
    return toPeminjaman(sesudah);
  });
}

// Menolak pengajuan berstatus DIAJUKAN dengan alasan wajib. Tidak menyentuh stok.
export async function tolakPeminjaman(
  id: string,
  adminUserId: string,
  alasanTolak: string,
): Promise<Peminjaman> {
  return prisma.$transaction(async (tx) => {
    const sebelum = await ambilPeminjamanTx(tx, id);

    if (sebelum.status !== 'DIAJUKAN') {
      throw transisiDitolak(sebelum.status, 'tolak');
    }

    const sekarang = new Date();
    const klaim = await tx.peminjaman.updateMany({
      where: { id, status: 'DIAJUKAN' },
      data: {
        status: 'DITOLAK',
        alasanTolak,
        diprosesOlehId: adminUserId,
        diprosesPada: sekarang,
      },
    });
    if (klaim.count !== 1) {
      throw transisiDitolak(sebelum.status, 'tolak');
    }

    await logAudit(tx, {
      userId: adminUserId,
      aksi: 'PEMINJAMAN_DITOLAK',
      entitas: 'Peminjaman',
      entitasId: id,
      dataSebelum: { status: sebelum.status },
      dataSesudah: {
        status: 'DITOLAK',
        alasanTolak,
        diprosesOlehId: adminUserId,
        diprosesPada: sekarang.toISOString(),
      },
      alasan: alasanTolak,
    });

    await recomputeTrustScore(tx, sebelum.userId);

    const sesudah = await tx.peminjaman.findUniqueOrThrow({
      where: { id },
      include: peminjamanInclude,
    });
    return toPeminjaman(sesudah);
  });
}

// Mencatat pengembalian pengajuan berstatus DISETUJUI dalam 1 transaksi:
// 1. Klaim DISETUJUI -> DIKEMBALIKAN (cegah pengembalian ganda).
// 2. Tambah kembali stok tiap item via stok.service.
// 3. Catat AuditLog & hitung ulang trust score peminjam.
export async function kembalikanPeminjaman(id: string, adminUserId: string): Promise<Peminjaman> {
  return prisma.$transaction(async (tx) => {
    const sebelum = await ambilPeminjamanTx(tx, id);

    if (sebelum.status !== 'DISETUJUI') {
      throw transisiDitolak(sebelum.status, 'kembalikan');
    }

    const sekarang = new Date();
    const klaim = await tx.peminjaman.updateMany({
      where: { id, status: 'DISETUJUI' },
      data: {
        status: 'DIKEMBALIKAN',
        dikembalikanPada: sekarang,
      },
    });
    if (klaim.count !== 1) {
      throw transisiDitolak(sebelum.status, 'kembalikan');
    }

    const perubahanStok: Array<{ alatId: string; sebelum: number; sesudah: number }> = [];
    for (const item of sebelum.detail) {
      const hasil = await tambahStok(tx, item.alatId, item.jumlah);
      perubahanStok.push({
        alatId: hasil.alatId,
        sebelum: hasil.sebelum,
        sesudah: hasil.sesudah,
      });
    }

    await logAudit(tx, {
      userId: adminUserId,
      aksi: 'PEMINJAMAN_DIKEMBALIKAN',
      entitas: 'Peminjaman',
      entitasId: id,
      dataSebelum: { status: sebelum.status },
      dataSesudah: {
        status: 'DIKEMBALIKAN',
        dikembalikanPada: sekarang.toISOString(),
        stok: perubahanStok,
      },
    });

    await recomputeTrustScore(tx, sebelum.userId);

    const sesudah = await tx.peminjaman.findUniqueOrThrow({
      where: { id },
      include: peminjamanInclude,
    });
    return toPeminjaman(sesudah);
  });
}
