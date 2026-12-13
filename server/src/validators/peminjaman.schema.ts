import type { Request } from 'express';
import { z } from 'zod';
import type { StatusPeminjaman } from '@fp-pweb/shared';
import { AppError } from '../utils/AppError.js';
import { ERR } from '../utils/errors.js';

const STATUS_LIST: readonly StatusPeminjaman[] = [
  'DIAJUKAN',
  'DISETUJUI',
  'DITOLAK',
  'DIKEMBALIKAN',
];
const STATUS_VALID = new Set<string>(STATUS_LIST);
// Toleransi 5 menit untuk perbedaan jam klien/server saat pengajuan dibuat "sekarang"
const TOLERANSI_MASA_LALU_MS = 5 * 60 * 1000;

function parseIsoDate(nilai: string): Date | null {
  const trimmed = nilai.trim();
  if (!trimmed) return null;
  const tanggal = new Date(trimmed);
  return Number.isNaN(tanggal.getTime()) ? null : tanggal;
}

const tanggalSchema = (label: string) =>
  z
    .string({ error: `${label} wajib diisi` })
    .trim()
    .min(1, `${label} wajib diisi`)
    .refine((nilai) => parseIsoDate(nilai) !== null, {
      error: `${label} harus berupa format tanggal ISO 8601 yang valid`,
    })
    .transform((nilai) => new Date(nilai));

const peminjamanItemSchema = z.object({
  alatId: z
    .string({ error: 'Alat wajib dipilih' })
    .trim()
    .min(1, 'Alat wajib dipilih'),
  jumlah: z
    .number({ error: 'Jumlah harus berupa angka' })
    .int('Jumlah harus berupa bilangan bulat')
    .min(1, 'Jumlah minimal 1')
    .max(100_000, 'Jumlah terlalu besar'),
});

export const peminjamanInputSchema = z
  .object({
    tanggalPinjam: tanggalSchema('Tanggal pinjam'),
    tanggalKembali: tanggalSchema('Tanggal kembali'),
    keperluan: z
      .string({ error: 'Keperluan harus berupa teks' })
      .trim()
      .max(500, 'Keperluan maksimal 500 karakter')
      .nullish()
      .transform((nilai) => (nilai ? nilai : null)),
    items: z
      .array(peminjamanItemSchema, { error: 'Daftar alat wajib berupa array' })
      .min(1, 'Minimal pilih 1 alat untuk diajukan'),
  })
  .superRefine((nilai, ctx) => {
    const batasMinimal = new Date(Date.now() - TOLERANSI_MASA_LALU_MS);
    if (nilai.tanggalPinjam < batasMinimal) {
      ctx.addIssue({
        code: 'custom',
        path: ['tanggalPinjam'],
        message: 'Tanggal pinjam tidak boleh di masa lalu',
      });
    }

    if (nilai.tanggalKembali < nilai.tanggalPinjam) {
      ctx.addIssue({
        code: 'custom',
        path: ['tanggalKembali'],
        message: 'Tanggal kembali tidak boleh sebelum tanggal pinjam',
      });
    }

    // Cegah alatId duplikat dalam satu pengajuan (sesuai kontrak: items.<i>.alatId)
    const sudahAda = new Set<string>();
    nilai.items.forEach((item, index) => {
      if (sudahAda.has(item.alatId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['items', index, 'alatId'],
          message: 'Alat tidak boleh duplikat dalam satu pengajuan',
        });
      } else {
        sudahAda.add(item.alatId);
      }
    });
  });

export type PeminjamanInputParsed = z.output<typeof peminjamanInputSchema>;

export interface PeminjamanSayaFilter {
  status?: StatusPeminjaman;
}

export function parsePeminjamanSayaFilter(query: Request['query']): PeminjamanSayaFilter {
  const mentah = typeof query.status === 'string' ? query.status.trim() : '';
  if (!mentah) return {};

  const upper = mentah.toUpperCase();
  if (!STATUS_VALID.has(upper)) {
    throw new AppError(400, ERR.validasi, 'Parameter query tidak valid', {
      status: `Harus salah satu dari: ${STATUS_LIST.join(', ')}`,
    });
  }

  return { status: upper as StatusPeminjaman };
}

export interface KetersediaanQueryParsed {
  alatIds: string[];
  tanggalPinjam: Date;
  tanggalKembali: Date;
  excludePeminjamanId?: string;
}

// Query untuk GET /peminjaman/ketersediaan (Booking Calendar)
export function parseKetersediaanQuery(query: Request['query']): KetersediaanQueryParsed {
  const details: Record<string, string> = {};

  const alatIdsRaw =
    typeof query.alatIds === 'string'
      ? query.alatIds
      : typeof query.alatId === 'string'
        ? query.alatId
        : '';

  const alatIds = [
    ...new Set(
      alatIdsRaw
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  ];

  if (alatIds.length === 0) {
    details.alatId = 'Parameter alatId atau alatIds wajib diisi';
  }

  const tanggalPinjamRaw = typeof query.tanggalPinjam === 'string' ? query.tanggalPinjam : '';
  const tanggalKembaliRaw = typeof query.tanggalKembali === 'string' ? query.tanggalKembali : '';

  const tanggalPinjam = parseIsoDate(tanggalPinjamRaw);
  const tanggalKembali = parseIsoDate(tanggalKembaliRaw);

  if (!tanggalPinjam) {
    details.tanggalPinjam = 'Tanggal pinjam wajib diisi dengan format ISO 8601 yang valid';
  }
  if (!tanggalKembali) {
    details.tanggalKembali = 'Tanggal kembali wajib diisi dengan format ISO 8601 yang valid';
  }
  if (tanggalPinjam && tanggalKembali && tanggalKembali < tanggalPinjam) {
    details.tanggalKembali = 'Tanggal kembali tidak boleh sebelum tanggal pinjam';
  }

  const excludePeminjamanId =
    typeof query.excludePeminjamanId === 'string' && query.excludePeminjamanId.trim() !== ''
      ? query.excludePeminjamanId.trim()
      : undefined;

  if (Object.keys(details).length > 0 || !tanggalPinjam || !tanggalKembali) {
    throw new AppError(400, ERR.validasi, 'Parameter query tidak valid', details);
  }

  return {
    alatIds,
    tanggalPinjam,
    tanggalKembali,
    ...(excludePeminjamanId ? { excludePeminjamanId } : {}),
  };
}

export interface JadwalAlatQueryParsed {
  alatId: string;
  dari?: Date;
  sampai?: Date;
}

// Query untuk GET /peminjaman/jadwal (menampilkan tanggal-tanggal terpakai pada kalender)
export function parseJadwalAlatQuery(query: Request['query']): JadwalAlatQueryParsed {
  const details: Record<string, string> = {};

  const alatId = typeof query.alatId === 'string' ? query.alatId.trim() : '';
  if (!alatId) {
    details.alatId = 'Parameter alatId wajib diisi';
  }

  let dari: Date | undefined;
  if (typeof query.dari === 'string' && query.dari.trim() !== '') {
    const parsed = parseIsoDate(query.dari);
    if (!parsed) details.dari = 'Format tanggal dari tidak valid';
    else dari = parsed;
  }

  let sampai: Date | undefined;
  if (typeof query.sampai === 'string' && query.sampai.trim() !== '') {
    const parsed = parseIsoDate(query.sampai);
    if (!parsed) details.sampai = 'Format tanggal sampai tidak valid';
    else sampai = parsed;
  }

  if (dari && sampai && sampai < dari) {
    details.sampai = 'Tanggal sampai tidak boleh sebelum tanggal dari';
  }

  if (Object.keys(details).length > 0) {
    throw new AppError(400, ERR.validasi, 'Parameter query tidak valid', details);
  }

  return {
    alatId,
    ...(dari ? { dari } : {}),
    ...(sampai ? { sampai } : {}),
  };
}
