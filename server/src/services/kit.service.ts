import type { Prisma } from '@prisma/client';
import type { Kit, KitKetersediaan, PaginatedResponse } from '@fp-pweb/shared';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { ERR } from '../utils/errors.js';
import { buildPaginated, type ParsedListQuery } from '../utils/listQuery.js';
import type { KitInputParsed } from '../validators/kit.schema.js';

export const KIT_SORTABLE = ['nama', 'createdAt'] as const;
export type KitSortField = (typeof KIT_SORTABLE)[number];

// Setiap query memuat item beserta nama dan stok alatnya (diurutkan menurut nama alat).
const withItems = {
  items: {
    include: { alat: { select: { id: true, nama: true, stokTersedia: true } } },
    orderBy: { alat: { nama: 'asc' } },
  },
} as const;

interface KitRow {
  id: string;
  nama: string;
  deskripsi: string | null;
  createdAt: Date;
  updatedAt: Date;
  items: Array<{
    alatId: string;
    jumlah: number;
    alat: { id: string; nama: string; stokTersedia: number };
  }>;
}

function toKit(row: KitRow): Kit {
  return {
    id: row.id,
    nama: row.nama,
    deskripsi: row.deskripsi,
    // true jika SEMUA alat penyusun stoknya cukup untuk satu paket
    tersedia: row.items.every((item) => item.alat.stokTersedia >= item.jumlah),
    items: row.items.map((item) => ({
      alatId: item.alatId,
      jumlah: item.jumlah,
      alat: item.alat,
    })),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function buildOrderBy(
  sortBy: KitSortField,
  sortOrder: 'asc' | 'desc',
): Prisma.KitOrderByWithRelationInput[] {
  const utama: Prisma.KitOrderByWithRelationInput =
    sortBy === 'nama' ? { nama: sortOrder } : { createdAt: sortOrder };
  return [utama, { id: 'asc' }];
}

async function ambilKit(id: string): Promise<KitRow> {
  const row = await prisma.kit.findUnique({ where: { id }, include: withItems });
  if (!row) {
    throw new AppError(404, ERR.tidakAda, 'Kit tidak ditemukan');
  }
  return row;
}

async function pastikanNamaUnik(nama: string, kecualiId?: string): Promise<void> {
  const ada = await prisma.kit.findFirst({
    where: {
      nama: { equals: nama, mode: 'insensitive' },
      ...(kecualiId ? { id: { not: kecualiId } } : {}),
    },
    select: { id: true },
  });
  if (ada) {
    throw new AppError(409, ERR.konflik, 'Nama kit sudah digunakan', {
      nama: 'Nama kit sudah digunakan',
    });
  }
}

// Semua alat yang dirujuk harus ada. Kesalahan dilaporkan per baris: items.<i>.alatId
async function pastikanAlatAda(items: KitInputParsed['items']): Promise<void> {
  const ditemukan = await prisma.alat.findMany({
    where: { id: { in: items.map((item) => item.alatId) } },
    select: { id: true },
  });
  const ada = new Set(ditemukan.map((alat) => alat.id));

  const details: Record<string, string> = {};
  items.forEach((item, index) => {
    if (!ada.has(item.alatId)) details[`items.${index}.alatId`] = 'Alat tidak ditemukan';
  });
  if (Object.keys(details).length > 0) {
    throw new AppError(400, ERR.validasi, 'Data tidak valid', details);
  }
}

export async function listKit(query: ParsedListQuery<KitSortField>): Promise<PaginatedResponse<Kit>> {
  const where: Prisma.KitWhereInput = query.search
    ? { nama: { contains: query.search, mode: 'insensitive' } }
    : {};

  // Total dihitung dari filter yang SAMA, bukan hanya halaman yang tampil.
  const [rows, total] = await prisma.$transaction([
    prisma.kit.findMany({
      where,
      orderBy: buildOrderBy(query.sortBy, query.sortOrder),
      skip: query.skip,
      take: query.limit,
      include: withItems,
    }),
    prisma.kit.count({ where }),
  ]);

  return buildPaginated(rows.map(toKit), total, query.page, query.limit);
}

export async function getKit(id: string): Promise<Kit> {
  return toKit(await ambilKit(id));
}

export async function createKit(input: KitInputParsed): Promise<Kit> {
  await pastikanNamaUnik(input.nama);
  await pastikanAlatAda(input.items);

  // Kit dan seluruh itemnya dibuat dalam satu operasi (nested create bersifat atomik).
  const row = await prisma.kit.create({
    data: {
      nama: input.nama,
      deskripsi: input.deskripsi,
      items: { create: input.items.map((item) => ({ alatId: item.alatId, jumlah: item.jumlah })) },
    },
    include: withItems,
  });
  return toKit(row);
}

export async function updateKit(id: string, input: KitInputParsed): Promise<Kit> {
  await ambilKit(id); // 404 jika tidak ada
  await pastikanNamaUnik(input.nama, id);
  await pastikanAlatAda(input.items);

  // Isi kit diganti seluruhnya: hapus item lama lalu buat item baru, dalam satu transaksi.
  const row = await prisma.$transaction(async (tx) => {
    await tx.kit.update({ where: { id }, data: { nama: input.nama, deskripsi: input.deskripsi } });
    await tx.kitItem.deleteMany({ where: { kitId: id } });
    await tx.kitItem.createMany({
      data: input.items.map((item) => ({ kitId: id, alatId: item.alatId, jumlah: item.jumlah })),
    });
    return tx.kit.findUniqueOrThrow({ where: { id }, include: withItems });
  });
  return toKit(row);
}

export async function deleteKit(id: string): Promise<void> {
  await ambilKit(id); // 404 jika tidak ada
  // KitItem ikut terhapus (onDelete: Cascade). Kit hanya "resep": peminjaman tidak merujuk ke kit.
  await prisma.kit.delete({ where: { id } });
}

// Mengecek apakah semua alat penyusun cukup untuk `jumlahPaket` paket.
export async function cekKetersediaan(id: string, jumlahPaket: number): Promise<KitKetersediaan> {
  const kit = await ambilKit(id);

  const items = kit.items.map((item) => {
    const dibutuhkan = item.jumlah * jumlahPaket;
    return {
      alatId: item.alatId,
      nama: item.alat.nama,
      dibutuhkan,
      stokTersedia: item.alat.stokTersedia,
      cukup: item.alat.stokTersedia >= dibutuhkan,
    };
  });

  return { kitId: kit.id, tersedia: items.every((item) => item.cukup), items };
}