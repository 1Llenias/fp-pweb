import type { Prisma } from '@prisma/client';
import type { Alat, PaginatedResponse } from '@fp-pweb/shared';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { ERR } from '../utils/errors.js';
import { buildPaginated, type ParsedListQuery } from '../utils/listQuery.js';
import type { AlatFilter, AlatInputParsed } from '../validators/alat.schema.js';
import { ubahStokTotal } from './stok.service.js';

export const ALAT_SORTABLE = ['nama', 'stokTersedia', 'createdAt'] as const;
export type AlatSortField = (typeof ALAT_SORTABLE)[number];

const PESAN_STOK_UNIT = 'Stok alat berunit dihitung otomatis dari daftar unit';

const withKategori = { kategori: { select: { id: true, nama: true } } } as const;

interface AlatRow {
  id: string;
  nama: string;
  deskripsi: string | null;
  kategoriId: string;
  stokTotal: number;
  stokTersedia: number;
  lacakUnit: boolean;
  lokasi: string | null;
  voltage: number | null;
  hargaGanti: number | null;
  bolehAutoApprove: boolean;
  imageUrl: string | null;
  pinoutUrl: string | null;
  datasheetUrl: string | null;
  starterCodeArduino: string | null;
  starterCodePlatformio: string | null;
  createdAt: Date;
  updatedAt: Date;
  kategori: { id: string; nama: string };
}

function toAlat(row: AlatRow): Alat {
  return {
    id: row.id,
    nama: row.nama,
    deskripsi: row.deskripsi,
    kategoriId: row.kategoriId,
    kategori: row.kategori,
    stokTotal: row.stokTotal,
    stokTersedia: row.stokTersedia,
    lacakUnit: row.lacakUnit,
    lokasi: row.lokasi,
    voltage: row.voltage,
    hargaGanti: row.hargaGanti,
    bolehAutoApprove: row.bolehAutoApprove,
    imageUrl: row.imageUrl,
    pinoutUrl: row.pinoutUrl,
    datasheetUrl: row.datasheetUrl,
    starterCodeArduino: row.starterCodeArduino,
    starterCodePlatformio: row.starterCodePlatformio,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function buildOrderBy(
  sortBy: AlatSortField,
  sortOrder: 'asc' | 'desc',
): Prisma.AlatOrderByWithRelationInput[] {
  const utama: Prisma.AlatOrderByWithRelationInput =
    sortBy === 'nama'
      ? { nama: sortOrder }
      : sortBy === 'stokTersedia'
        ? { stokTersedia: sortOrder }
        : { createdAt: sortOrder };
  // `id` sebagai pembeda kedua agar urutan antar halaman stabil.
  return [utama, { id: 'asc' }];
}

// Kolom yang boleh diubah lewat form (stok ditangani terpisah lewat stok.service).
function dataDasar(input: AlatInputParsed) {
  return {
    nama: input.nama,
    deskripsi: input.deskripsi,
    kategoriId: input.kategoriId,
    lokasi: input.lokasi,
    voltage: input.voltage,
    hargaGanti: input.hargaGanti,
    bolehAutoApprove: input.bolehAutoApprove,
    imageUrl: input.imageUrl,
    pinoutUrl: input.pinoutUrl,
    datasheetUrl: input.datasheetUrl,
    starterCodeArduino: input.starterCodeArduino,
    starterCodePlatformio: input.starterCodePlatformio,
  };
}

async function pastikanKategoriAda(kategoriId: string): Promise<void> {
  const kategori = await prisma.kategori.findUnique({
    where: { id: kategoriId },
    select: { id: true },
  });
  if (!kategori) {
    throw new AppError(400, ERR.validasi, 'Data tidak valid', {
      kategoriId: 'Kategori tidak ditemukan',
    });
  }
}

async function pastikanNamaUnik(nama: string, kecualiId?: string): Promise<void> {
  const ada = await prisma.alat.findFirst({
    where: {
      nama: { equals: nama, mode: 'insensitive' },
      ...(kecualiId ? { id: { not: kecualiId } } : {}),
    },
    select: { id: true },
  });
  if (ada) {
    throw new AppError(409, ERR.konflik, 'Nama alat sudah digunakan', {
      nama: 'Nama alat sudah digunakan',
    });
  }
}

async function ambilAlat(id: string): Promise<AlatRow> {
  const row = await prisma.alat.findUnique({ where: { id }, include: withKategori });
  if (!row) {
    throw new AppError(404, ERR.tidakAda, 'Alat tidak ditemukan');
  }
  return row;
}

export async function listAlat(
  query: ParsedListQuery<AlatSortField>,
  filter: AlatFilter,
): Promise<PaginatedResponse<Alat>> {
  const where: Prisma.AlatWhereInput = {
    ...(query.search ? { nama: { contains: query.search, mode: 'insensitive' } } : {}),
    ...(filter.kategoriId ? { kategoriId: filter.kategoriId } : {}),
    ...(filter.lacakUnit !== undefined ? { lacakUnit: filter.lacakUnit } : {}),
    ...(filter.tersedia ? { stokTersedia: { gt: 0 } } : {}),
  };

  // Total dihitung dari filter yang SAMA, bukan hanya halaman yang tampil.
  const [rows, total] = await prisma.$transaction([
    prisma.alat.findMany({
      where,
      orderBy: buildOrderBy(query.sortBy, query.sortOrder),
      skip: query.skip,
      take: query.limit,
      include: withKategori,
    }),
    prisma.alat.count({ where }),
  ]);

  return buildPaginated(rows.map(toAlat), total, query.page, query.limit);
}

export async function getAlat(id: string): Promise<Alat> {
  return toAlat(await ambilAlat(id));
}

export async function createAlat(input: AlatInputParsed): Promise<Alat> {
  await pastikanKategoriAda(input.kategoriId);
  await pastikanNamaUnik(input.nama);

  let stokTotal = input.stokTotal;
  let stokTersedia = input.stokTersedia ?? input.stokTotal;

  if (input.lacakUnit) {
    // Alat berunit: stok dihitung dari unit yang didaftarkan kemudian, bukan diisi manual.
    if (input.stokTotal > 0 || (input.stokTersedia ?? 0) > 0) {
      throw new AppError(400, ERR.validasi, 'Data tidak valid', { stokTotal: PESAN_STOK_UNIT });
    }
    stokTotal = 0;
    stokTersedia = 0;
  }

  const row = await prisma.alat.create({
    data: { ...dataDasar(input), lacakUnit: input.lacakUnit, stokTotal, stokTersedia },
    include: withKategori,
  });
  return toAlat(row);
}

export async function updateAlat(id: string, input: AlatInputParsed): Promise<Alat> {
  const lama = await ambilAlat(id); // 404 jika tidak ada
  await pastikanKategoriAda(input.kategoriId);
  await pastikanNamaUnik(input.nama, id);

  if (input.lacakUnit !== lama.lacakUnit) {
    throw new AppError(400, ERR.validasi, 'Data tidak valid', {
      lacakUnit: 'Tidak dapat diubah setelah alat dibuat',
    });
  }

  const stokBerubah = input.stokTotal !== lama.stokTotal;
  if (lama.lacakUnit && stokBerubah) {
    throw new AppError(400, ERR.validasi, 'Data tidak valid', { stokTotal: PESAN_STOK_UNIT });
  }

  // Perubahan stok dan data lain dalam satu transaksi: jika salah satu gagal, keduanya dibatalkan.
  const row = await prisma.$transaction(async (tx) => {
    if (stokBerubah) {
      await ubahStokTotal(tx, id, input.stokTotal);
    }
    return tx.alat.update({ where: { id }, data: dataDasar(input), include: withKategori });
  });
  return toAlat(row);
}

export async function deleteAlat(id: string): Promise<void> {
  await ambilAlat(id); // 404 jika tidak ada

  const [jumlahPeminjaman, jumlahKit] = await Promise.all([
    prisma.detailPeminjaman.count({ where: { alatId: id } }),
    prisma.kitItem.count({ where: { alatId: id } }),
  ]);

  const alasan: string[] = [];
  if (jumlahPeminjaman > 0) alasan.push(`pernah dipinjam (${jumlahPeminjaman} pengajuan)`);
  if (jumlahKit > 0) alasan.push(`dipakai di ${jumlahKit} kit`);
  if (alasan.length > 0) {
    throw new AppError(
      409,
      ERR.punyaRelasi,
      `Alat tidak dapat dihapus karena ${alasan.join(' dan ')}`,
      { jumlahPeminjaman, jumlahKit },
    );
  }

  await prisma.alat.delete({ where: { id } });
}