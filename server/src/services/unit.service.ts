import type { StatusUnit } from '@prisma/client';
import type { UnitAlat } from '@fp-pweb/shared';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { ERR } from '../utils/errors.js';
import type {
  UnitCreateParsed,
  UnitStatusParsed,
  UnitUpdateParsed,
} from '../validators/unit.schema.js';
import { sesuaikanStok } from './stok.service.js';

// ATURAN STOK ALAT BERUNIT (konsisten dengan seed):
//   stokTotal    = jumlah SEMUA unit
//   stokTersedia = jumlah unit berstatus READY
// Setiap perubahan unit memperbarui stok dalam transaksi yang sama lewat sesuaikanStok().

const withPeminjam = { peminjamTerakhir: { select: { id: true, name: true } } } as const;

interface UnitRow {
  id: string;
  kode: string;
  alatId: string;
  status: StatusUnit;
  catatanKondisi: string | null;
  peminjamTerakhirId: string | null;
  createdAt: Date;
  updatedAt: Date;
  peminjamTerakhir: { id: string; name: string } | null;
}

function toUnit(row: UnitRow): UnitAlat {
  return {
    id: row.id,
    kode: row.kode,
    alatId: row.alatId,
    status: row.status,
    catatanKondisi: row.catatanKondisi,
    peminjamTerakhirId: row.peminjamTerakhirId,
    peminjamTerakhir: row.peminjamTerakhir,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

// Kontribusi sebuah unit terhadap stokTersedia.
function kontribusi(status: StatusUnit): number {
  return status === 'READY' ? 1 : 0;
}

async function ambilAlat(alatId: string) {
  const alat = await prisma.alat.findUnique({
    where: { id: alatId },
    select: { id: true, nama: true, lacakUnit: true },
  });
  if (!alat) {
    throw new AppError(404, ERR.tidakAda, 'Alat tidak ditemukan');
  }
  return alat;
}

async function ambilUnit(unitId: string): Promise<UnitRow> {
  const row = await prisma.unitAlat.findUnique({ where: { id: unitId }, include: withPeminjam });
  if (!row) {
    throw new AppError(404, ERR.tidakAda, 'Unit tidak ditemukan');
  }
  return row;
}

async function pastikanKodeUnik(kode: string, kecualiId?: string): Promise<void> {
  const ada = await prisma.unitAlat.findFirst({
    where: { kode, ...(kecualiId ? { id: { not: kecualiId } } : {}) },
    select: { id: true },
  });
  if (ada) {
    throw new AppError(409, ERR.konflik, 'Kode unit sudah digunakan', {
      kode: 'Kode unit sudah digunakan',
    });
  }
}

export async function listUnit(alatId: string): Promise<UnitAlat[]> {
  await ambilAlat(alatId); // 404 jika alat tidak ada
  const rows = await prisma.unitAlat.findMany({
    where: { alatId },
    orderBy: { kode: 'asc' },
    include: withPeminjam,
  });
  return rows.map(toUnit);
}

export async function createUnit(alatId: string, input: UnitCreateParsed): Promise<UnitAlat> {
  const alat = await ambilAlat(alatId);
  if (!alat.lacakUnit) {
    throw new AppError(409, ERR.konflik, 'Alat ini tidak melacak unit', {
      alatId: 'Aktifkan "lacak unit" saat membuat alat untuk memakai fitur ini',
    });
  }
  await pastikanKodeUnik(input.kode);

  // Unit baru dan penyesuaian stok dalam satu transaksi.
  const row = await prisma.$transaction(async (tx) => {
    const unit = await tx.unitAlat.create({
      data: {
        kode: input.kode,
        alatId,
        status: input.status,
        catatanKondisi: input.catatanKondisi,
      },
      include: withPeminjam,
    });
    await sesuaikanStok(tx, alatId, 1, kontribusi(input.status));
    return unit;
  });
  return toUnit(row);
}

export async function updateUnit(unitId: string, input: UnitUpdateParsed): Promise<UnitAlat> {
  const lama = await ambilUnit(unitId);
  if (input.kode !== lama.kode) {
    await pastikanKodeUnik(input.kode, unitId);
  }
  const row = await prisma.unitAlat.update({
    where: { id: unitId },
    data: { kode: input.kode, catatanKondisi: input.catatanKondisi },
    include: withPeminjam,
  });
  return toUnit(row);
}

export async function setStatusUnit(unitId: string, input: UnitStatusParsed): Promise<UnitAlat> {
  const unit = await ambilUnit(unitId);

  if (input.status === 'DIPINJAM') {
    throw new AppError(400, ERR.validasi, 'Data tidak valid', {
      status: 'Status Dipinjam hanya diatur lewat proses peminjaman',
    });
  }
  if (unit.status === 'DIPINJAM') {
    throw new AppError(
      409,
      ERR.transisiStatus,
      'Unit sedang dipinjam. Kembalikan lewat proses pengembalian terlebih dahulu.',
    );
  }

  const delta = kontribusi(input.status) - kontribusi(unit.status);

  // Perubahan status tidak memengaruhi stok (misal MAINTENANCE -> RUSAK): cukup perbarui unit.
  if (unit.status === input.status && input.catatanKondisi === undefined) {
    return toUnit(unit);
  }

  const row = await prisma.$transaction(async (tx) => {
    if (delta !== 0) {
      await sesuaikanStok(tx, unit.alatId, 0, delta);
    }
    return tx.unitAlat.update({
      where: { id: unitId },
      data: {
        status: input.status,
        ...(input.catatanKondisi !== undefined ? { catatanKondisi: input.catatanKondisi } : {}),
      },
      include: withPeminjam,
    });
  });
  return toUnit(row);
}

export async function deleteUnit(unitId: string): Promise<void> {
  const unit = await ambilUnit(unitId);

  if (unit.status === 'DIPINJAM') {
    throw new AppError(409, ERR.transisiStatus, 'Unit sedang dipinjam dan tidak dapat dihapus');
  }
  if (unit.peminjamTerakhirId !== null) {
    throw new AppError(
      409,
      ERR.punyaRelasi,
      'Unit tidak dapat dihapus karena pernah dipinjam. Ubah statusnya menjadi RUSAK jika sudah tidak dipakai.',
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.unitAlat.delete({ where: { id: unitId } });
    await sesuaikanStok(tx, unit.alatId, -1, -kontribusi(unit.status));
  });
}