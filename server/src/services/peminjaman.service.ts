import type { Prisma, StatusPeminjaman } from '@prisma/client';
import {
  ErrorCodes,
  type AuthTokenPayload,
  type PaginatedResponse,
} from '@fp-pweb/shared';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { kurangiStok, tambahStok } from './stok.service.js';

/**
 * Modul C â€” alur persetujuan, penolakan, dan pengembalian.
 * Semua transisi memakai prisma.$transaction dan aturan di docs/state-machine.md.
 */

type Db = Prisma.TransactionClient;

const STATUS_VALUES: StatusPeminjaman[] = [
  'DIAJUKAN',
  'DISETUJUI',
  'DIKEMBALIKAN',
  'DITOLAK',
];

const detailInclude = {
  user: { select: { name: true, email: true } },
  diprosesOleh: { select: { name: true } },
  detail: {
    include: { alat: { select: { id: true, nama: true, stokTersedia: true } } },
  },
} satisfies Prisma.PeminjamanInclude;

const listInclude = {
  user: { select: { name: true, email: true } },
  detail: { select: { jumlah: true } },
} satisfies Prisma.PeminjamanInclude;

type PeminjamanDenganRelasi = Prisma.PeminjamanGetPayload<{ include: typeof detailInclude }>;
type PeminjamanListRow = Prisma.PeminjamanGetPayload<{ include: typeof listInclude }>;

export interface PeminjamanItemDto {
  id: string;
  alatId: string;
  alatNama: string;
  /** Schema `Alat` belum punya kolom kode; dikirim hanya bila tersedia. */
  kodeAlat?: string;
  jumlah: number;
  stokTersedia: number;
}

export interface PeminjamanRiwayatDto {
  id: string;
  at: string;
  oleh: string;
  aksi: string;
  catatan?: string;
}

export interface PeminjamanListItemDto {
  id: string;
  kode: string;
  peminjamNama: string;
  peminjamEmail: string;
  status: StatusPeminjaman;
  tanggalPinjam: string;
  tanggalKembali: string;
  jumlahItem: number;
  totalUnit: number;
  createdAt: string;
}

export interface PeminjamanDetailDto extends PeminjamanListItemDto {
  keperluan?: string;
  alasanTolak?: string;
  diprosesOleh?: string;
  dikembalikanPada?: string;
  items: PeminjamanItemDto[];
  riwayat: PeminjamanRiwayatDto[];
}

export interface PeminjamanListParams {
  search?: string;
  status?: string;
  late?: boolean;
  sortBy?: string;
  sortOrder?: string;
  page?: number;
  limit?: number;
}

/** Kode tampilan; schema hanya punya kodeVerifikasi (UUID). */
function toKode(row: { createdAt: Date; id: string }): string {
  const tanggal = [
    row.createdAt.getUTCFullYear(),
    String(row.createdAt.getUTCMonth() + 1).padStart(2, '0'),
    String(row.createdAt.getUTCDate()).padStart(2, '0'),
  ].join('');
  return `PJM-${tanggal}-${row.id.slice(-4).toUpperCase()}`;
}

function toBase(
  row: {
    id: string;
    createdAt: Date;
    status: StatusPeminjaman;
    tanggalPinjam: Date;
    tanggalKembali: Date;
  },
  peminjam: { name: string; email: string },
  jumlahItem: number,
  totalUnit: number,
): PeminjamanListItemDto {
  return {
    id: row.id,
    kode: toKode(row),
    peminjamNama: peminjam.name,
    peminjamEmail: peminjam.email,
    status: row.status,
    tanggalPinjam: row.tanggalPinjam.toISOString(),
    tanggalKembali: row.tanggalKembali.toISOString(),
    jumlahItem,
    totalUnit,
    createdAt: row.createdAt.toISOString(),
  };
}

function toListItem(row: PeminjamanListRow): PeminjamanListItemDto {
  return toBase(
    row,
    row.user,
    row.detail.length,
    row.detail.reduce((total, item) => total + item.jumlah, 0),
  );
}

async function ambilRiwayat(db: Db, row: PeminjamanDenganRelasi): Promise<PeminjamanRiwayatDto[]> {
  const logs = await db.auditLog.findMany({
    where: { entitas: 'Peminjaman', entitasId: row.id },
    orderBy: { createdAt: 'asc' },
    include: { user: { select: { name: true } } },
  });

  if (logs.length > 0) {
    return logs.map((log) => ({
      id: log.id,
      at: log.createdAt.toISOString(),
      oleh: log.user?.name ?? 'Sistem',
      aksi: log.aksi,
      catatan: log.alasan ?? undefined,
    }));
  }

  // Seed belum menulis AuditLog; tampilkan minimal satu entri awal.
  return [
    {
      id: `${row.id}-awal`,
      at: row.createdAt.toISOString(),
      oleh: row.user.name,
      aksi: 'DIAJUKAN',
    },
  ];
}

async function toDetail(db: Db, row: PeminjamanDenganRelasi): Promise<PeminjamanDetailDto> {
  return {
    ...toBase(
      row,
      row.user,
      row.detail.length,
      row.detail.reduce((total, item) => total + item.jumlah, 0),
    ),
    keperluan: row.keperluan ?? undefined,
    alasanTolak: row.alasanTolak ?? undefined,
    diprosesOleh: row.diprosesOleh?.name ?? undefined,
    dikembalikanPada: row.dikembalikanPada?.toISOString() ?? undefined,
    items: row.detail.map((item) => ({
      id: item.id,
      alatId: item.alatId,
      alatNama: item.alat.nama,
      jumlah: item.jumlah,
      stokTersedia: item.alat.stokTersedia,
    })),
    riwayat: await ambilRiwayat(db, row),
  };
}

function orderBy(sortBy?: string, sortOrder?: string): Prisma.PeminjamanOrderByWithRelationInput {
  const arah: Prisma.SortOrder = sortOrder === 'asc' ? 'asc' : 'desc';

  switch (sortBy) {
    case 'tanggalPinjam':
      return { tanggalPinjam: arah };
    case 'tanggalKembali':
      return { tanggalKembali: arah };
    case 'peminjamNama':
      return { user: { name: arah } };
    default:
      return { createdAt: arah };
  }
}

export async function listPeminjaman(
  params: PeminjamanListParams,
): Promise<PaginatedResponse<PeminjamanListItemDto>> {
  const status = STATUS_VALUES.includes(params.status as StatusPeminjaman)
    ? (params.status as StatusPeminjaman)
    : undefined;

  const where: Prisma.PeminjamanWhereInput = {};

  if (status) {
    where.status = status;
  }

  if (params.late) {
    where.status = 'DISETUJUI';
    where.tanggalKembali = { lt: new Date() };
  }

  const search = params.search?.trim();
  if (search) {
    where.OR = [
      { user: { name: { contains: search, mode: 'insensitive' } } },
      { user: { email: { contains: search, mode: 'insensitive' } } },
      { kodeVerifikasi: { contains: search, mode: 'insensitive' } },
    ];
  }

  const limit = Math.min(50, Math.max(1, params.limit ?? 10));
  const page = Math.max(1, params.page ?? 1);

  const [rows, total] = await prisma.$transaction([
    prisma.peminjaman.findMany({
      where,
      include: listInclude,
      orderBy: orderBy(params.sortBy, params.sortOrder),
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.peminjaman.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items: rows.map(toListItem),
    pagination: { page, limit, total, totalPages },
  };
}

export async function getPeminjaman(
  id: string,
  actor: AuthTokenPayload,
): Promise<PeminjamanDetailDto> {
  const row = await prisma.peminjaman.findUnique({ where: { id }, include: detailInclude });

  if (!row) {
    throw new AppError(404, ErrorCodes.NOT_FOUND, 'Pengajuan tidak ditemukan');
  }

  if (actor.role !== 'ADMIN' && row.userId !== actor.userId) {
    throw new AppError(403, ErrorCodes.FORBIDDEN, 'Anda tidak memiliki akses ke pengajuan ini');
  }

  return toDetail(prisma, row);
}

function invalidTransition(): AppError {
  return new AppError(
    409,
    ErrorCodes.INVALID_STATUS_TRANSITION,
    'Pengajuan sudah diproses. Muat ulang data.',
  );
}

export async function approvePeminjaman(
  id: string,
  actor: AuthTokenPayload,
): Promise<PeminjamanDetailDto> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.peminjaman.findUnique({
      where: { id },
      select: { id: true, status: true, detail: { select: { alatId: true, jumlah: true } } },
    });

    if (!existing) {
      throw new AppError(404, ErrorCodes.NOT_FOUND, 'Pengajuan tidak ditemukan');
    }

    // 1. Claim status: mencegah persetujuan ganda.
    const claimed = await tx.peminjaman.updateMany({
      where: { id, status: 'DIAJUKAN' },
      data: { status: 'DISETUJUI', diprosesOlehId: actor.userId, diprosesPada: new Date() },
    });

    if (claimed.count !== 1) {
      throw invalidTransition();
    }

    // 2. Kurangi stok, urut alatId agar tidak deadlock.
    const items = [...existing.detail].sort((a, b) => a.alatId.localeCompare(b.alatId));
    const stokSesudah: Array<{ alatId: string; jumlah: number; stokSesudah: number }> = [];

    for (const item of items) {
      const hasil = await kurangiStok(tx, item.alatId, item.jumlah);
      stokSesudah.push({
        alatId: item.alatId,
        jumlah: item.jumlah,
        stokSesudah: hasil.sesudah,
      });
    }

    // 3. Audit log di transaksi yang sama.
    await tx.auditLog.create({
      data: {
        userId: actor.userId,
        aksi: 'PEMINJAMAN_DISETUJUI',
        entitas: 'Peminjaman',
        entitasId: id,
        dataSebelum: { status: existing.status },
        dataSesudah: { status: 'DISETUJUI', stok: stokSesudah },
      },
    });

    const updated = await tx.peminjaman.findUniqueOrThrow({ where: { id }, include: detailInclude });
    return toDetail(tx, updated);
  });
}

export async function rejectPeminjaman(
  id: string,
  actor: AuthTokenPayload,
  alasan: string,
): Promise<PeminjamanDetailDto> {
  const alasanBersih = alasan?.trim() ?? '';

  if (alasanBersih.length < 5) {
    throw new AppError(
      400,
      'REJECTION_REASON_REQUIRED',
      'Alasan penolakan minimal 5 karakter',
    );
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.peminjaman.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!existing) {
      throw new AppError(404, ErrorCodes.NOT_FOUND, 'Pengajuan tidak ditemukan');
    }

    const claimed = await tx.peminjaman.updateMany({
      where: { id, status: 'DIAJUKAN' },
      data: {
        status: 'DITOLAK',
        alasanTolak: alasanBersih,
        diprosesOlehId: actor.userId,
        diprosesPada: new Date(),
      },
    });

    if (claimed.count !== 1) {
      throw invalidTransition();
    }

    await tx.auditLog.create({
      data: {
        userId: actor.userId,
        aksi: 'PEMINJAMAN_DITOLAK',
        entitas: 'Peminjaman',
        entitasId: id,
        alasan: alasanBersih,
        dataSebelum: { status: existing.status },
        dataSesudah: { status: 'DITOLAK' },
      },
    });

    const updated = await tx.peminjaman.findUniqueOrThrow({ where: { id }, include: detailInclude });
    return toDetail(tx, updated);
  });
}

export async function returnPeminjaman(
  id: string,
  actor: AuthTokenPayload,
): Promise<PeminjamanDetailDto> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.peminjaman.findUnique({
      where: { id },
      select: { id: true, status: true, detail: { select: { alatId: true, jumlah: true } } },
    });

    if (!existing) {
      throw new AppError(404, ErrorCodes.NOT_FOUND, 'Pengajuan tidak ditemukan');
    }

    const claimed = await tx.peminjaman.updateMany({
      where: { id, status: 'DISETUJUI' },
      data: { status: 'DIKEMBALIKAN', dikembalikanPada: new Date() },
    });

    if (claimed.count !== 1) {
      throw invalidTransition();
    }

    const items = [...existing.detail].sort((a, b) => a.alatId.localeCompare(b.alatId));
    const stokSesudah: Array<{ alatId: string; jumlah: number; stokSesudah: number }> = [];

    for (const item of items) {
      const hasil = await tambahStok(tx, item.alatId, item.jumlah);
      stokSesudah.push({
        alatId: item.alatId,
        jumlah: item.jumlah,
        stokSesudah: hasil.sesudah,
      });
    }

    await tx.auditLog.create({
      data: {
        userId: actor.userId,
        aksi: 'PEMINJAMAN_DIKEMBALIKAN',
        entitas: 'Peminjaman',
        entitasId: id,
        dataSebelum: { status: existing.status },
        dataSesudah: { status: 'DIKEMBALIKAN', stok: stokSesudah },
      },
    });

    const updated = await tx.peminjaman.findUniqueOrThrow({ where: { id }, include: detailInclude });
    return toDetail(tx, updated);
  });
}
