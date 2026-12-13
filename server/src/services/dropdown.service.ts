import { StatusPeminjaman, StatusUnit } from '@prisma/client';
import { STATUS_PEMINJAMAN_LABEL, type SelectOption } from '@fp-pweb/shared';
import { prisma } from '../lib/prisma.js';
import type { AlatFilter } from '../validators/alat.schema.js';

// Label status unit. Tipe Record<StatusUnit, ...> memastikan semua nilai enum di database terisi.
const STATUS_UNIT_LABEL: Record<StatusUnit, string> = {
  READY: 'Ready',
  DIPINJAM: 'Dipinjam',
  MAINTENANCE: 'Maintenance',
  RUSAK: 'Rusak',
};

export async function getKategoriOptions(): Promise<SelectOption[]> {
  const rows = await prisma.kategori.findMany({
    orderBy: [{ nama: 'asc' }, { id: 'asc' }],
    select: { id: true, nama: true },
  });
  return rows.map((row) => ({ value: row.id, label: row.nama }));
}

export function getStatusUnitOptions(): SelectOption[] {
  return Object.values(StatusUnit).map((status) => ({
    value: status,
    label: STATUS_UNIT_LABEL[status],
  }));
}

export function getStatusPeminjamanOptions(): SelectOption[] {
  return Object.values(StatusPeminjaman).map((status) => ({
    value: status,
    label: STATUS_PEMINJAMAN_LABEL[status],
  }));
}

export async function getAlatOptions(filter: AlatFilter): Promise<SelectOption[]> {
  const rows = await prisma.alat.findMany({
    where: {
      ...(filter.kategoriId ? { kategoriId: filter.kategoriId } : {}),
      ...(filter.lacakUnit !== undefined ? { lacakUnit: filter.lacakUnit } : {}),
      ...(filter.tersedia ? { stokTersedia: { gt: 0 } } : {}),
    },
    orderBy: [{ nama: 'asc' }, { id: 'asc' }],
    select: { id: true, nama: true },
  });
  return rows.map((row) => ({ value: row.id, label: row.nama }));
}