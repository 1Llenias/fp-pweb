import type { Prisma } from '@prisma/client';
import type {
  AuthTokenPayload,
  ErrorCode,
  JadwalSlotPeminjaman,
  KetersediaanAlat,
  PaginatedResponse,
  Peminjaman,
  StatusPeminjaman,
} from '@fp-pweb/shared';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { buildPaginated, type ParsedListQuery } from '../utils/listQuery.js';
import type {
  JadwalAlatQueryParsed,
  KetersediaanQueryParsed,
  PeminjamanInputParsed,
  PeminjamanSayaFilter,
} from '../validators/peminjaman.schema.js';
import { logAudit } from './audit.service.js';
import { cariKekuranganStok, kurangiStok, type DbClient } from './stok.service.js';
import { evaluateAutoApprove } from './trust.service.js';

export const PEMINJAMAN_SAYA_SORTABLE = [
  'createdAt',
  'tanggalPinjam',
  'tanggalKembali',
] as const;
export type PeminjamanSayaSortField = (typeof PEMINJAMAN_SAYA_SORTABLE)[number];

const PEMINJAMAN_ERR = {
  validasi: 'VALIDATION_ERROR',
  tidakAda: 'NOT_FOUND',
  transisiTidakValid: 'INVALID_STATUS_TRANSITION',
  jadwalBentrok: 'SCHEDULE_CONFLICT',
} satisfies Record<string, ErrorCode>;

const STATUS_AKTIF_JADWAL: StatusPeminjaman[] = ['DIAJUKAN', 'DISETUJUI'];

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
    detail: row.detail.map((d) => ({
      id: d.id,
      peminjamanId: d.peminjamanId,
      alatId: d.alatId,
      jumlah: d.jumlah,
      alat: d.alat,
    })),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function buildOrderBy(
  sortBy: PeminjamanSayaSortField,
  sortOrder: 'asc' | 'desc',
): Prisma.PeminjamanOrderByWithRelationInput[] {
  const utama: Prisma.PeminjamanOrderByWithRelationInput =
    sortBy === 'tanggalPinjam'
      ? { tanggalPinjam: sortOrder }
      : sortBy === 'tanggalKembali'
        ? { tanggalKembali: sortOrder }
        : { createdAt: sortOrder };
  return [utama, { id: 'asc' }];
}

// Mengecek ketersediaan alat pada rentang tanggal [tanggalPinjam, tanggalKembali].
// Dipakai baik oleh endpoint Booking Calendar maupun validasi saat POST / PUT pengajuan.
async function hitungKetersediaanRentang(
  db: DbClient,
  alatIds: string[],
  tanggalPinjam: Date,
  tanggalKembali: Date,
  excludePeminjamanId?: string,
): Promise<{
  ketersediaan: KetersediaanAlat[];
  alatTidakAda: string[];
}> {
  const daftarAlat = await db.alat.findMany({
    where: { id: { in: alatIds } },
    select: { id: true, nama: true, stokTotal: true, stokTersedia: true },
  });

  const alatById = new Map(daftarAlat.map((a) => [a.id, a]));
  const alatTidakAda = alatIds.filter((id) => !alatById.has(id));

  if (alatTidakAda.length > 0) {
    return { ketersediaan: [], alatTidakAda };
  }

  // Ambil semua detail peminjaman aktif (DIAJUKAN / DISETUJUI) yang rentang tanggalnya bertumpuk.
  const detailBentrok = await db.detailPeminjaman.findMany({
    where: {
      alatId: { in: alatIds },
      peminjaman: {
        status: { in: STATUS_AKTIF_JADWAL },
        tanggalPinjam: { lte: tanggalKembali },
        tanggalKembali: { gte: tanggalPinjam },
        ...(excludePeminjamanId ? { id: { not: excludePeminjamanId } } : {}),
      },
    },
    select: {
      alatId: true,
      jumlah: true,
      peminjaman: {
        select: {
          id: true,
          tanggalPinjam: true,
          tanggalKembali: true,
          status: true,
        },
      },
    },
    orderBy: {
      peminjaman: { tanggalPinjam: 'asc' },
    },
  });

  const slotPerAlat = new Map<string, JadwalSlotPeminjaman[]>();
  const terpesanPerAlat = new Map<string, number>();

  for (const row of detailBentrok) {
    const slot: JadwalSlotPeminjaman = {
      peminjamanId: row.peminjaman.id,
      tanggalPinjam: row.peminjaman.tanggalPinjam.toISOString(),
      tanggalKembali: row.peminjaman.tanggalKembali.toISOString(),
      jumlah: row.jumlah,
      status: row.peminjaman.status as StatusPeminjaman,
    };
    const list = slotPerAlat.get(row.alatId) ?? [];
    list.push(slot);
    slotPerAlat.set(row.alatId, list);
    terpesanPerAlat.set(row.alatId, (terpesanPerAlat.get(row.alatId) ?? 0) + row.jumlah);
  }

  const ketersediaan: KetersediaanAlat[] = alatIds.map((alatId) => {
    const alat = alatById.get(alatId)!;
    const terpesanDiRentang = terpesanPerAlat.get(alatId) ?? 0;
    const sisaUntukRentang = Math.max(0, alat.stokTotal - terpesanDiRentang);

    return {
      alatId: alat.id,
      nama: alat.nama,
      stokTotal: alat.stokTotal,
      stokTersedia: alat.stokTersedia,
      terpesanDiRentang,
      sisaUntukRentang,
      jadwalBentrok: slotPerAlat.get(alatId) ?? [],
    };
  });

  return { ketersediaan, alatTidakAda: [] };
}

// Validasi bisnis bersama untuk POST /peminjaman dan PUT /peminjaman/:id:
// 1. Pastikan seluruh alatId ada -> 400 VALIDATION_ERROR (items.<i>.alatId)
// 2. Pastikan jumlah tidak melebihi stok tersedia lewat cariKekuranganStok() -> 400 VALIDATION_ERROR (items.<i>.jumlah)
// 3. Booking Calendar: pastikan tidak bentrok jadwal dengan pengajuan aktif lain -> 409 SCHEDULE_CONFLICT
async function validasiAlatStokDanJadwal(
  db: DbClient,
  input: PeminjamanInputParsed,
  excludePeminjamanId?: string,
): Promise<void> {
  const indexByAlatId = new Map<string, number>();
  input.items.forEach((item, index) => {
    indexByAlatId.set(item.alatId, index);
  });

  const alatIds = input.items.map((item) => item.alatId);
  const { ketersediaan, alatTidakAda } = await hitungKetersediaanRentang(
    db,
    alatIds,
    input.tanggalPinjam,
    input.tanggalKembali,
    excludePeminjamanId,
  );

  // 1. Cek alat ada di database
  if (alatTidakAda.length > 0) {
    const details: Record<string, string> = {};
    for (const alatId of alatTidakAda) {
      const idx = indexByAlatId.get(alatId);
      if (idx !== undefined) {
        details[`items.${idx}.alatId`] = 'Alat tidak ditemukan';
      }
    }
    throw new AppError(400, PEMINJAMAN_ERR.validasi, 'Data tidak valid', details);
  }

  // 2. Cek stok tersedia saat ini via stok.service (stok tidak dikunci saat pengajuan)
  const kekurangan = await cariKekuranganStok(db, input.items);
  if (kekurangan.length > 0) {
    const details: Record<string, string> = {};
    for (const k of kekurangan) {
      const idx = indexByAlatId.get(k.alatId);
      if (idx !== undefined) {
        details[`items.${idx}.jumlah`] =
          `Melebihi stok tersedia (${k.nama}: tersedia ${k.tersedia}, diminta ${k.diminta})`;
      }
    }
    throw new AppError(400, PEMINJAMAN_ERR.validasi, 'Jumlah melebihi stok tersedia', details);
  }

  // 3. Cek jadwal bentrok (Booking Calendar) terhadap kapasitas stokTotal pada rentang tanggal
  const ketersediaanById = new Map(ketersediaan.map((k) => [k.alatId, k]));
  const bentrok: Array<{
    field: string;
    alatId: string;
    nama: string;
    diminta: number;
    terpesanDiRentang: number;
    stokTotal: number;
    sisaUntukRentang: number;
  }> = [];

  input.items.forEach((item, idx) => {
    const info = ketersediaanById.get(item.alatId);
    if (info && info.terpesanDiRentang + item.jumlah > info.stokTotal) {
      bentrok.push({
        field: `items.${idx}.jumlah`,
        alatId: info.alatId,
        nama: info.nama,
        diminta: item.jumlah,
        terpesanDiRentang: info.terpesanDiRentang,
        stokTotal: info.stokTotal,
        sisaUntukRentang: info.sisaUntukRentang,
      });
    }
  });

  if (bentrok.length > 0) {
    const ringkasan = bentrok
      .map(
        (b) =>
          `${b.nama} (diminta ${b.diminta}, sisa jadwal ${b.sisaUntukRentang} dari total ${b.stokTotal})`,
      )
      .join('; ');
    throw new AppError(
      409,
      PEMINJAMAN_ERR.jadwalBentrok,
      `Jadwal peminjaman bentrok dengan pengajuan aktif lain: ${ringkasan}`,
      { konflikJadwal: bentrok },
    );
  }
}

export async function listPeminjamanSaya(
  userId: string,
  query: ParsedListQuery<PeminjamanSayaSortField>,
  filter: PeminjamanSayaFilter,
): Promise<PaginatedResponse<Peminjaman>> {
  const where: Prisma.PeminjamanWhereInput = {
    userId,
    ...(filter.status ? { status: filter.status } : {}),
    ...(query.search
      ? {
          OR: [
            { keperluan: { contains: query.search, mode: 'insensitive' } },
            {
              detail: {
                some: {
                  alat: { nama: { contains: query.search, mode: 'insensitive' } },
                },
              },
            },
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

// USER hanya boleh melihat miliknya (milik orang lain -> 404 agar keberadaan data tidak bocor).
// ADMIN boleh melihat semua pengajuan.
export async function getPeminjaman(id: string, auth: AuthTokenPayload): Promise<Peminjaman> {
  const row = await prisma.peminjaman.findUnique({
    where: { id },
    include: peminjamanInclude,
  });

  if (!row || (auth.role !== 'ADMIN' && row.userId !== auth.userId)) {
    throw new AppError(404, PEMINJAMAN_ERR.tidakAda, 'Peminjaman tidak ditemukan');
  }

  return toPeminjaman(row);
}

function serializePeminjamanAudit(row: {
  status: string;
  tanggalPinjam: Date;
  tanggalKembali: Date;
  keperluan: string | null;
  detail: Array<{ alatId: string; jumlah: number }>;
}) {
  return {
    status: row.status,
    tanggalPinjam: row.tanggalPinjam.toISOString(),
    tanggalKembali: row.tanggalKembali.toISOString(),
    keperluan: row.keperluan,
    items: row.detail.map((d) => ({ alatId: d.alatId, jumlah: d.jumlah })),
  };
}

export async function createPeminjaman(
  userId: string,
  input: PeminjamanInputParsed,
): Promise<Peminjaman> {
  const row = await prisma.$transaction(async (tx) => {
    await validasiAlatStokDanJadwal(tx, input);

    const autoApprove = await evaluateAutoApprove(tx, {
      userId,
      items: input.items,
    });

    const isAutoApproved = autoApprove.allowed;
    const sekarang = new Date();

    const created = await tx.peminjaman.create({
      data: {
        userId,
        status: isAutoApproved ? 'DISETUJUI' : 'DIAJUKAN',
        ...(isAutoApproved ? { diprosesPada: sekarang, diprosesOlehId: null } : {}),
        tanggalPinjam: input.tanggalPinjam,
        tanggalKembali: input.tanggalKembali,
        keperluan: input.keperluan,
        detail: {
          create: input.items.map((item) => ({
            alatId: item.alatId,
            jumlah: item.jumlah,
          })),
        },
      },
      include: peminjamanInclude,
    });

    if (isAutoApproved) {
      const perubahanStok = [];
      const alatMeta = await tx.alat.findMany({
        where: { id: { in: input.items.map((item) => item.alatId) } },
        select: { id: true, nama: true, lacakUnit: true },
      });
      const alatById = new Map(alatMeta.map((a) => [a.id, a]));
      const unitDipinjam: Record<string, string[]> = {};

      for (const item of input.items) {
        perubahanStok.push(await kurangiStok(tx, item.alatId, item.jumlah));
        if (alatById.get(item.alatId)?.lacakUnit) {
          const units = await tx.unitAlat.findMany({
            where: { alatId: item.alatId, status: 'READY' },
            orderBy: { kode: 'asc' },
            take: item.jumlah,
            select: { id: true, kode: true },
          });
          if (units.length === item.jumlah) {
            await tx.unitAlat.updateMany({
              where: { id: { in: units.map((u) => u.id) } },
              data: { status: 'DIPINJAM', peminjamTerakhirId: userId },
            });
            unitDipinjam[item.alatId] = units.map((u) => u.kode);
          }
        }
      }

      await logAudit(tx, {
        userId,
        aksi: 'PEMINJAMAN_AUTO_DISETUJUI',
        entitas: 'Peminjaman',
        entitasId: created.id,
        dataSesudah: {
          ...serializePeminjamanAudit(created),
          autoApproved: true,
          trustScore: autoApprove.skor,
          perubahanStok: perubahanStok.map((p) => ({
            alatId: p.alatId,
            sebelum: p.sebelum,
            sesudah: p.sesudah,
          })),
          ...(Object.keys(unitDipinjam).length > 0 ? { unitDipinjam } : {}),
        },
        alasan: `Auto-approve otomatis (Trust Score ${autoApprove.skor})`,
      });
    } else {
      await logAudit(tx, {
        userId,
        aksi: 'PEMINJAMAN_DIBUAT',
        entitas: 'Peminjaman',
        entitasId: created.id,
        dataSesudah: serializePeminjamanAudit(created),
      });
    }

    return created;
  });

  return toPeminjaman(row);
}

export async function updatePeminjaman(
  id: string,
  userId: string,
  input: PeminjamanInputParsed,
): Promise<Peminjaman> {
  const row = await prisma.$transaction(async (tx) => {
    const lama = await tx.peminjaman.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        status: true,
        tanggalPinjam: true,
        tanggalKembali: true,
        keperluan: true,
        detail: { select: { alatId: true, jumlah: true }, orderBy: { id: 'asc' } },
      },
    });

    if (!lama || lama.userId !== userId) {
      throw new AppError(404, PEMINJAMAN_ERR.tidakAda, 'Peminjaman tidak ditemukan');
    }

    if (lama.status !== 'DIAJUKAN') {
      throw new AppError(
        409,
        PEMINJAMAN_ERR.transisiTidakValid,
        `Pengajuan berstatus ${lama.status} tidak dapat diubah`,
      );
    }

    await validasiAlatStokDanJadwal(tx, input, id);

    await tx.detailPeminjaman.deleteMany({ where: { peminjamanId: id } });

    const updated = await tx.peminjaman.update({
      where: { id },
      data: {
        tanggalPinjam: input.tanggalPinjam,
        tanggalKembali: input.tanggalKembali,
        keperluan: input.keperluan,
        detail: {
          create: input.items.map((item) => ({
            alatId: item.alatId,
            jumlah: item.jumlah,
          })),
        },
      },
      include: peminjamanInclude,
    });

    await logAudit(tx, {
      userId,
      aksi: 'PEMINJAMAN_DIUBAH',
      entitas: 'Peminjaman',
      entitasId: id,
      dataSebelum: serializePeminjamanAudit(lama),
      dataSesudah: serializePeminjamanAudit(updated),
    });

    return updated;
  });

  return toPeminjaman(row);
}

export async function deletePeminjaman(id: string, userId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const lama = await tx.peminjaman.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        status: true,
        tanggalPinjam: true,
        tanggalKembali: true,
        keperluan: true,
        detail: { select: { alatId: true, jumlah: true }, orderBy: { id: 'asc' } },
      },
    });

    if (!lama || lama.userId !== userId) {
      throw new AppError(404, PEMINJAMAN_ERR.tidakAda, 'Peminjaman tidak ditemukan');
    }

    if (lama.status !== 'DIAJUKAN') {
      throw new AppError(
        409,
        PEMINJAMAN_ERR.transisiTidakValid,
        `Pengajuan berstatus ${lama.status} tidak dapat dibatalkan`,
      );
    }

    await tx.peminjaman.delete({ where: { id } });

    await logAudit(tx, {
      userId,
      aksi: 'PEMINJAMAN_DIBATALKAN',
      entitas: 'Peminjaman',
      entitasId: id,
      dataSebelum: serializePeminjamanAudit(lama),
    });
  });
}

// Booking Calendar (P1): cek ketersediaan satu atau beberapa alat di rentang tanggal tertentu.
export async function cekKetersediaanJadwal(
  query: KetersediaanQueryParsed,
): Promise<KetersediaanAlat[]> {
  const { ketersediaan, alatTidakAda } = await hitungKetersediaanRentang(
    prisma,
    query.alatIds,
    query.tanggalPinjam,
    query.tanggalKembali,
    query.excludePeminjamanId,
  );

  if (alatTidakAda.length > 0) {
    throw new AppError(404, PEMINJAMAN_ERR.tidakAda, 'Sebagian alat tidak ditemukan', {
      alatId: alatTidakAda.join(', '),
    });
  }

  return ketersediaan;
}

// Booking Calendar (P1): daftar slot jadwal aktif untuk satu alat (tanpa data pribadi user lain).
export async function listJadwalAlat(
  query: JadwalAlatQueryParsed,
): Promise<{ alat: { id: string; nama: string; stokTotal: number; stokTersedia: number }; slots: JadwalSlotPeminjaman[] }> {
  const alat = await prisma.alat.findUnique({
    where: { id: query.alatId },
    select: { id: true, nama: true, stokTotal: true, stokTersedia: true },
  });

  if (!alat) {
    throw new AppError(404, PEMINJAMAN_ERR.tidakAda, 'Alat tidak ditemukan');
  }

  const detailAktif = await prisma.detailPeminjaman.findMany({
    where: {
      alatId: query.alatId,
      peminjaman: {
        status: { in: STATUS_AKTIF_JADWAL },
        ...(query.sampai ? { tanggalPinjam: { lte: query.sampai } } : {}),
        ...(query.dari ? { tanggalKembali: { gte: query.dari } } : {}),
      },
    },
    select: {
      jumlah: true,
      peminjaman: {
        select: {
          id: true,
          tanggalPinjam: true,
          tanggalKembali: true,
          status: true,
        },
      },
    },
    orderBy: {
      peminjaman: { tanggalPinjam: 'asc' },
    },
  });

  return {
    alat,
    slots: detailAktif.map((row) => ({
      peminjamanId: row.peminjaman.id,
      tanggalPinjam: row.peminjaman.tanggalPinjam.toISOString(),
      tanggalKembali: row.peminjaman.tanggalKembali.toISOString(),
      jumlah: row.jumlah,
      status: row.peminjaman.status as StatusPeminjaman,
    })),
  };
}
