import type { Prisma } from '@prisma/client';
import type { Kategori, PaginatedResponse } from '@fp-pweb/shared';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { ERR } from '../utils/errors.js';
import { buildPaginated, type ParsedListQuery } from '../utils/listQuery.js';
import type { KategoriInputParsed } from '../validators/kategori.schema.js';

export const KATEGORI_SORTABLE = ['nama', 'createdAt'] as const;
export type KategoriSortField = (typeof KATEGORI_SORTABLE)[number];

// Setiap query menyertakan jumlah alat agar bentuk datanya selalu sama (field jumlahAlat).
const withCount = { _count: { select: { alat: true } } } as const;

interface KategoriRow {
  id: string;
  nama: string;
  deskripsi: string | null;
  createdAt: Date;
  updatedAt: Date;
  _count: { alat: number };
}

function toKategori(row: KategoriRow): Kategori {
  return {
    id: row.id,
    nama: row.nama,
    deskripsi: row.deskripsi,
    jumlahAlat: row._count.alat,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function buildOrderBy(
  sortBy: KategoriSortField,
  sortOrder: 'asc' | 'desc',
): Prisma.KategoriOrderByWithRelationInput[] {
  const utama: Prisma.KategoriOrderByWithRelationInput =
    sortBy === 'nama' ? { nama: sortOrder } : { createdAt: sortOrder };
  // `id` sebagai pembeda kedua agar urutan antar halaman stabil.
  return [utama, { id: 'asc' }];
}

async function pastikanNamaUnik(nama: string, kecualiId?: string): Promise<void> {
  const ada = await prisma.kategori.findFirst({
    where: {
      nama: { equals: nama, mode: 'insensitive' },
      ...(kecualiId ? { id: { not: kecualiId } } : {}),
    },
    select: { id: true },
  });
  if (ada) {
    throw new AppError(409, ERR.konflik, 'Nama kategori sudah digunakan', {
      nama: 'Nama kategori sudah digunakan',
    });
  }
}

async function ambilKategori(id: string): Promise<KategoriRow> {
  const row = await prisma.kategori.findUnique({ where: { id }, include: withCount });
  if (!row) {
    throw new AppError(404, ERR.tidakAda, 'Kategori tidak ditemukan');
  }
  return row;
}

export async function listKategori(
  query: ParsedListQuery<KategoriSortField>,
): Promise<PaginatedResponse<Kategori>> {
  const where: Prisma.KategoriWhereInput = query.search
    ? { nama: { contains: query.search, mode: 'insensitive' } }
    : {};

  // Total dihitung dari filter yang SAMA, bukan hanya halaman yang tampil.
  const [rows, total] = await prisma.$transaction([
    prisma.kategori.findMany({
      where,
      orderBy: buildOrderBy(query.sortBy, query.sortOrder),
      skip: query.skip,
      take: query.limit,
      include: withCount,
    }),
    prisma.kategori.count({ where }),
  ]);

  return buildPaginated(rows.map(toKategori), total, query.page, query.limit);
}

export async function getKategori(id: string): Promise<Kategori> {
  return toKategori(await ambilKategori(id));
}

export async function createKategori(input: KategoriInputParsed): Promise<Kategori> {
  await pastikanNamaUnik(input.nama);
  const row = await prisma.kategori.create({
    data: { nama: input.nama, deskripsi: input.deskripsi },
    include: withCount,
  });
  return toKategori(row);
}

export async function updateKategori(id: string, input: KategoriInputParsed): Promise<Kategori> {
  await ambilKategori(id); // 404 jika tidak ada
  await pastikanNamaUnik(input.nama, id);
  const row = await prisma.kategori.update({
    where: { id },
    data: { nama: input.nama, deskripsi: input.deskripsi },
    include: withCount,
  });
  return toKategori(row);
}

export async function deleteKategori(id: string): Promise<void> {
  await ambilKategori(id); // 404 jika tidak ada

  const jumlahAlat = await prisma.alat.count({ where: { kategoriId: id } });
  if (jumlahAlat > 0) {
    throw new AppError(
      409,
      ERR.punyaRelasi,
      `Kategori tidak dapat dihapus karena masih memiliki ${jumlahAlat} alat`,
      { jumlahAlat },
    );
  }

  await prisma.kategori.delete({ where: { id } });
}